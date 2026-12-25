# Blink helper: ONE long-running PowerShell process (ASCII only on purpose).
# Reads one command per line on stdin, writes one JSON line per answer on stdout.
#   play | next | prev | state | vol 0.35 | bri 0.60 | radio wifi on | radio bt off | quit
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$script:dry = ($env:BLINK_DRY -eq '1')

function Log($m) { [Console]::Error.WriteLine([string]$m) }
function Send($o) { [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress -Depth 4)) }

$script:hasMedia = $false
$script:hasRadios = $false
$script:hasAudio = $false
$script:hasDdc = $false
$script:mgr = $null
$script:asTask = $null
$script:artKey = ''
$script:artDone = $true
$script:artTry = 0

function Await($op, $type) {
  $t = $script:asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $null = $t.Wait(5000)
  $t.Result
}

$audioSource = @'
using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  int f(); int g(); int h(); int i();
  int SetMasterVolumeLevelScalar(float fLevel, System.Guid pguidEventContext);
  int j();
  int GetMasterVolumeLevelScalar(out float pfLevel);
  int k(); int l(); int m(); int n();
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, System.Guid pguidEventContext);
  int GetMute(out bool pbMute);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { int Activate(ref System.Guid id, int clsCtx, int activationParams, out IAudioEndpointVolume aev); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { int f(); int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject { }
public class BlinkAudio {
  static IAudioEndpointVolume Vol() {
    var enumerator = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator;
    IMMDevice dev = null;
    Marshal.ThrowExceptionForHR(enumerator.GetDefaultAudioEndpoint(0, 1, out dev));
    IAudioEndpointVolume epv = null;
    var epvid = typeof(IAudioEndpointVolume).GUID;
    Marshal.ThrowExceptionForHR(dev.Activate(ref epvid, 23, 0, out epv));
    return epv;
  }
  public static float GetLevel() { float v = -1; Marshal.ThrowExceptionForHR(Vol().GetMasterVolumeLevelScalar(out v)); return v; }
  public static void SetLevel(float v) {
    var e = Vol();
    Marshal.ThrowExceptionForHR(e.SetMasterVolumeLevelScalar(v, System.Guid.Empty));
    Marshal.ThrowExceptionForHR(e.SetMute(v <= 0.0f, System.Guid.Empty));
  }
}
'@

$monitorSource = @'
using System;
using System.Runtime.InteropServices;
public static class BlinkMon {
  [StructLayout(LayoutKind.Sequential, Pack = 1, CharSet = CharSet.Unicode)]
  struct PM { public IntPtr h; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string d; }
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr w, uint f);
  [DllImport("dxva2.dll")] static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr m, out uint n);
  [DllImport("dxva2.dll")] static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr m, uint n, [Out] PM[] a);
  [DllImport("dxva2.dll")] static extern bool GetMonitorBrightness(IntPtr h, out uint mn, out uint cur, out uint mx);
  [DllImport("dxva2.dll")] static extern bool SetMonitorBrightness(IntPtr h, uint v);
  [DllImport("dxva2.dll")] static extern bool DestroyPhysicalMonitors(uint n, [In] PM[] a);
  static PM[] Open() {
    IntPtr m = MonitorFromWindow(IntPtr.Zero, 1);
    uint n;
    if (!GetNumberOfPhysicalMonitorsFromHMONITOR(m, out n) || n == 0) return null;
    PM[] a = new PM[n];
    if (!GetPhysicalMonitorsFromHMONITOR(m, n, a)) return null;
    return a;
  }
  public static double GetLevel() {
    PM[] a = Open(); if (a == null) return -1;
    try {
      uint mn, cur, mx;
      if (!GetMonitorBrightness(a[0].h, out mn, out cur, out mx) || mx <= mn) return -1;
      return (double)(cur - mn) / (double)(mx - mn);
    } finally { DestroyPhysicalMonitors((uint)a.Length, a); }
  }
  public static bool SetLevel(double f) {
    PM[] a = Open(); if (a == null) return false;
    try {
      uint mn, cur, mx;
      if (!GetMonitorBrightness(a[0].h, out mn, out cur, out mx) || mx <= mn) return false;
      return SetMonitorBrightness(a[0].h, (uint)(mn + Math.Round(f * (mx - mn))));
    } finally { DestroyPhysicalMonitors((uint)a.Length, a); }
  }
}
'@

# ---------- start up: every feature is optional, one failing does not stop the others ----------
if (-not $script:dry) {
  try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  } catch { Log ('winrt init: ' + $_.Exception.Message) }
  try {
    $script:MgrType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
    $script:PropType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
    $script:mgr = Await ($script:MgrType::RequestAsync()) $script:MgrType
    $script:hasMedia = $true
  } catch { Log ('media init: ' + $_.Exception.Message) }
  try {
    $null = [Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]
    $null = [Windows.Devices.Radios.RadioAccessStatus,Windows.System.Devices,ContentType=WindowsRuntime]
    $null = [Windows.Devices.Radios.RadioState,Windows.System.Devices,ContentType=WindowsRuntime]
    $null = Await ([Windows.Devices.Radios.Radio]::RequestAccessAsync()) ([Windows.Devices.Radios.RadioAccessStatus])
    $script:hasRadios = $true
  } catch { Log ('radios init: ' + $_.Exception.Message) }
  try { Add-Type -TypeDefinition $audioSource; $script:hasAudio = $true } catch { Log ('audio init: ' + $_.Exception.Message) }
  try { Add-Type -TypeDefinition $monitorSource; $script:hasDdc = $true } catch { Log ('monitor init: ' + $_.Exception.Message) }
}
Log ('helper ready dry=' + $script:dry + ' media=' + $script:hasMedia + ' radios=' + $script:hasRadios + ' audio=' + $script:hasAudio + ' ddc=' + $script:hasDdc)

# ---------- media ----------
function Poll-Media {
  $o = @{ type = 'media'; title = ''; artist = ''; playing = $false; pos = 0; dur = 0 }
  if ($script:dry) {
    $o.title = 'Dry song'; $o.artist = 'Dry artist'; $o.playing = $true; $o.pos = 12.5; $o.dur = 200
    Send $o
    return
  }
  if ($script:hasMedia) {
    $s = $script:mgr.GetCurrentSession()
    if ($s) {
      $p = Await ($s.TryGetMediaPropertiesAsync()) $script:PropType
      $tl = $s.GetTimelineProperties()
      $o.title = "$($p.Title)"
      $o.artist = "$($p.Artist)"
      $o.playing = ("$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing')
      $o.pos = [math]::Round($tl.Position.TotalSeconds, 1)
      $o.dur = [math]::Round($tl.EndTime.TotalSeconds, 1)
      $key = $o.title + '|' + $o.artist
      if ($key -ne $script:artKey) { $script:artKey = $key; $script:artDone = $false; $script:artTry = 0 }
      if (-not $script:artDone) {
        $script:artTry++
        if ($script:artTry -ge 5) { $script:artDone = $true }
        if ($p.Thumbnail) {
          try {
            $st = Await ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime])
            $ms = New-Object System.IO.MemoryStream
            [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st).CopyTo($ms)
            if ($ms.Length -gt 0 -and $ms.Length -lt 2000000) {
              $o.art = 'data:' + $st.ContentType + ';base64,' + [Convert]::ToBase64String($ms.ToArray())
              $script:artDone = $true
            }
          } catch { Log ('cover: ' + $_.Exception.Message) }
        }
      }
    }
  }
  Send $o
}

function Media-Command($method) {
  if (-not $script:hasMedia) { Log 'media command: no media session support'; return }
  $s = $script:mgr.GetCurrentSession()
  if ($s) { $null = Await ($s.$method()) ([bool]) }
}

# ---------- Wi-Fi and Bluetooth ----------
function Get-Radios {
  Await ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
}
function Radio-State($list, $kind) {
  $r = $list | Where-Object { "$($_.Kind)" -eq $kind } | Select-Object -First 1
  if (-not $r) { return 'none' }
  if ("$($r.State)" -eq 'On') { return 'on' }
  return 'off'
}
function Set-Radio($kind, $on) {
  if (-not $script:hasRadios) { Log 'radio: not supported'; return }
  $list = Get-Radios
  $r = $list | Where-Object { "$($_.Kind)" -eq $kind } | Select-Object -First 1
  if (-not $r) { Log ('radio: no ' + $kind + ' on this PC'); return }
  if ($on) { $state = [Windows.Devices.Radios.RadioState]::On } else { $state = [Windows.Devices.Radios.RadioState]::Off }
  $res = Await ($r.SetStateAsync($state)) ([Windows.Devices.Radios.RadioAccessStatus])
  Log ('radio ' + $kind + ' -> ' + $res)
}

# ---------- brightness ----------
function Wmi-Bright {
  try {
    $b = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness -ErrorAction Stop | Select-Object -First 1
    if ($b) { return ([double]$b.CurrentBrightness / 100) }
  } catch { }
  return -1
}
function Get-Bright {
  if ($script:hasDdc) { try { $v = [BlinkMon]::GetLevel(); if ($v -ge 0) { return $v } } catch { Log ('ddc get: ' + $_.Exception.Message) } }
  return (Wmi-Bright)
}
function Set-Bright($f) {
  if ($script:hasDdc) { try { if ([BlinkMon]::SetLevel($f)) { return } } catch { Log ('ddc set: ' + $_.Exception.Message) } }
  try {
    $m = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods -ErrorAction Stop | Select-Object -First 1
    if ($m) { $null = Invoke-CimMethod -InputObject $m -MethodName WmiSetBrightness -Arguments @{ Timeout = [uint32]1; Brightness = [byte][math]::Round($f * 100) }; return }
  } catch { Log ('wmi set: ' + $_.Exception.Message) }
  Log 'brightness: this screen does not allow it'
}

# ---------- state ----------
function Send-State {
  $o = @{ type = 'state'; wifi = ''; bt = ''; volume = -1; bright = -1 }
  if ($script:dry) { $o.wifi = 'on'; $o.bt = 'none'; $o.volume = 0.4; $o.bright = 0.7; Send $o; return }
  if ($script:hasRadios) {
    try { $list = Get-Radios; $o.wifi = Radio-State $list 'WiFi'; $o.bt = Radio-State $list 'Bluetooth' } catch { Log ('radios: ' + $_.Exception.Message) }
  }
  if ($script:hasAudio) { try { $o.volume = [math]::Round([BlinkAudio]::GetLevel(), 3) } catch { Log ('audio get: ' + $_.Exception.Message) } }
  try { $o.bright = [math]::Round((Get-Bright), 3) } catch { }
  Send $o
}

function Clamp01($v) { if ($v -lt 0) { return 0.0 } elseif ($v -gt 1) { return 1.0 } else { return [double]$v } }

# ---------- main loop ----------
# Console.In answers 'async' reads synchronously, so read the raw stream instead.
$reader = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), (New-Object System.Text.UTF8Encoding($false)))
$pending = $reader.ReadLineAsync()
$nextPoll = [DateTime]::UtcNow
$inv = [Globalization.CultureInfo]::InvariantCulture

while ($true) {
  $cmds = New-Object System.Collections.ArrayList
  $latestVol = $null
  $latestBri = $null
  while ($pending.IsCompleted) {
    $line = $pending.Result
    if ($null -eq $line) { Log 'stdin closed, bye'; exit 0 }
    $pending = $reader.ReadLineAsync()
    $line = $line.Trim()
    if ($line.Length -eq 0) { continue }
    $w = $line -split ' '
    if ($w[0] -eq 'vol' -and $w.Count -gt 1) { $latestVol = [double]::Parse($w[1], $inv) }
    elseif ($w[0] -eq 'bri' -and $w.Count -gt 1) { $latestBri = [double]::Parse($w[1], $inv) }
    else { $null = $cmds.Add($w) }
  }

  foreach ($w in $cmds) {
    try {
      switch ($w[0]) {
        'play'  { if ($script:dry) { Log 'dry: play' } else { Media-Command 'TryTogglePlayPauseAsync' }; $nextPoll = [DateTime]::UtcNow.AddMilliseconds(500) }
        'next'  { if ($script:dry) { Log 'dry: next' } else { Media-Command 'TrySkipNextAsync' }; $nextPoll = [DateTime]::UtcNow.AddMilliseconds(700) }
        'prev'  { if ($script:dry) { Log 'dry: prev' } else { Media-Command 'TrySkipPreviousAsync' }; $nextPoll = [DateTime]::UtcNow.AddMilliseconds(700) }
        'state' { Send-State }
        'radio' {
          $kind = 'WiFi'; if ($w[1] -eq 'bt') { $kind = 'Bluetooth' }
          if ($script:dry) { Log ('dry: radio ' + $kind + ' ' + $w[2]) } else { Set-Radio $kind ($w[2] -eq 'on') }
          Send-State
        }
        'quit'  { exit 0 }
      }
    } catch { Log ('command ' + $w[0] + ': ' + $_.Exception.Message) }
  }

  if ($null -ne $latestVol) {
    $v = Clamp01 $latestVol
    if ($script:dry) { Log ('dry: vol ' + $v) }
    elseif ($script:hasAudio) { try { [BlinkAudio]::SetLevel([float]$v) } catch { Log ('audio set: ' + $_.Exception.Message) } }
    else { Log 'volume: not supported' }
  }
  if ($null -ne $latestBri) {
    $b = Clamp01 $latestBri
    if ($script:dry) { Log ('dry: bri ' + $b) } else { try { Set-Bright $b } catch { Log ('bright set: ' + $_.Exception.Message) } }
  }

  if ([DateTime]::UtcNow -ge $nextPoll) {
    try { Poll-Media } catch { Log ('media: ' + $_.Exception.Message) }
    $nextPoll = [DateTime]::UtcNow.AddSeconds(2)
  }
  Start-Sleep -Milliseconds 70
}
