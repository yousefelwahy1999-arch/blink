const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { getStats } = require('./stats');

const TOP_GAP = 0;   // the island already keeps its own gap from the top

let win = null;
let tray = null;
let watcher = null;
let settingsFull = false;
let uiScale = 1;
let hitAreas = [];
let pointerInside = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// ---------- window: only as big as the island needs, so the PC has little to redraw ----------
function placeWindow() {
  if (!win) return;
  const { workArea } = screen.getPrimaryDisplay();
  const width = Math.round(Math.min(workArea.width, Math.max(700, 640 * uiScale + 40)));
  const height = Math.round(Math.min(workArea.height, Math.max(320, 254 * uiScale + 50)));
  win.setBounds({ x: Math.round(workArea.x + (workArea.width - width) / 2), y: workArea.y + TOP_GAP, width, height });
}

// settings open: cover the screen so the settings window can be dragged anywhere
function applyBounds() {
  if (!win) return;
  win.setResizable(true);
  if (settingsFull) win.setBounds(screen.getPrimaryDisplay().workArea); else placeWindow();
  win.setResizable(false);
}

function createWindow() {
  win = new BrowserWindow({
    width: 700,
    height: 320,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'index.html'));
  applyBounds();
  screen.on('display-metrics-changed', applyBounds);
  screen.on('display-added', applyBounds);
  screen.on('display-removed', applyBounds);
  win.on('closed', () => { win = null; });
}

// The window lets the mouse pass through. Windows tells us where the pointer is,
// so the island never stays stuck open and its buttons always receive clicks.
function watchPointer() {
  if (!win || !win.isVisible()) return;
  const p = screen.getCursorScreenPoint();
  const b = win.getBounds();
  const x = p.x - b.x;
  const y = p.y - b.y;
  const inside = hitAreas.some((r) => x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + 2);
  if (inside === pointerInside) return;
  pointerInside = inside;
  win.setIgnoreMouseEvents(!inside, { forward: true });
  win.webContents.send('island:pointer', inside);
}

ipcMain.on('island:areas', (_e, areas) => { hitAreas = Array.isArray(areas) ? areas : []; });
ipcMain.on('island:full', (_e, on) => { settingsFull = !!on; applyBounds(); });
ipcMain.on('island:scale', (_e, scale) => {
  const v = Number(scale);
  if (v >= 0.5 && v <= 2 && v !== uiScale) { uiScale = v; if (!settingsFull) applyBounds(); }
});

function toggleVisible() {
  if (!win) return;
  if (win.isVisible()) win.hide(); else win.show();
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')));
  tray.setToolTip('Blink 1.4');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'إظهار / إخفاء', click: toggleVisible },
    { type: 'separator' },
    {
      label: 'تشغيل مع الويندوز',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked })
    },
    { type: 'separator' },
    { label: 'خروج', click: () => app.quit() }
  ]));
  tray.on('click', toggleVisible);
}

// ---------- log file (%appdata%\Blink\blink-log.txt) ----------
let logStream = null;
function getLog() {
  if (logStream) return logStream;
  try {
    const dir = app.getPath('userData');
    fs.mkdirSync(dir, { recursive: true });
    logStream = fs.createWriteStream(path.join(dir, 'blink-log.txt'), { flags: 'a' });
    logStream.on('error', () => {});
  } catch (e) {
    logStream = null;
  }
  return logStream;
}
function log(text) {
  const l = getLog();
  if (l) l.write(new Date().toISOString() + ' ' + text + '\n');
}

// ---------- PowerShell helpers ----------
function ps(script) {
  const child = spawn('powershell.exe',
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
    { windowsHide: true });
  const l = getLog();
  if (l && child.stderr) child.stderr.pipe(l, { end: false });
  child.on('error', (e) => log('powershell: ' + e.message));
  return child;
}

function psJson(script) {
  return new Promise((resolve) => {
    let out = '';
    const child = ps(script);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => { out += d; });
    child.on('error', () => resolve(null));
    child.on('close', () => {
      try { resolve(JSON.parse(out.trim().split(/\r?\n/).pop())); } catch (e) { resolve(null); }
    });
  });
}

const WINRT = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $null = $t.Wait(4000); $t.Result }
`;

const MEDIA = WINRT + `
$M = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$P = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
$mgr = Await ($M::RequestAsync()) $M
`;

const RADIOS = `
$null = [Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]
$null = [Windows.Devices.Radios.RadioAccessStatus,Windows.System.Devices,ContentType=WindowsRuntime]
$null = [Windows.Devices.Radios.RadioState,Windows.System.Devices,ContentType=WindowsRuntime]
$null = Await ([Windows.Devices.Radios.Radio]::RequestAccessAsync()) ([Windows.Devices.Radios.RadioAccessStatus])
$radios = Await ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
function Find-Radio($kind) { $radios | Where-Object { "$($_.Kind)" -eq $kind } | Select-Object -First 1 }
function Radio-State($kind) { $r = Find-Radio $kind; if (-not $r) { 'none' } elseif ("$($r.State)" -eq 'On') { 'on' } else { 'off' } }
`;

const AUDIO = `
Add-Type -TypeDefinition @'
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
public class Audio {
  static IAudioEndpointVolume Vol() {
    var enumerator = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator;
    IMMDevice dev = null;
    Marshal.ThrowExceptionForHR(enumerator.GetDefaultAudioEndpoint(0, 1, out dev));
    IAudioEndpointVolume epv = null;
    var epvid = typeof(IAudioEndpointVolume).GUID;
    Marshal.ThrowExceptionForHR(dev.Activate(ref epvid, 23, 0, out epv));
    return epv;
  }
  public static float Volume {
    get { float v = -1; Marshal.ThrowExceptionForHR(Vol().GetMasterVolumeLevelScalar(out v)); return v; }
    set { Marshal.ThrowExceptionForHR(Vol().SetMasterVolumeLevelScalar(value, System.Guid.Empty)); }
  }
  public static bool Mute { set { Marshal.ThrowExceptionForHR(Vol().SetMute(value, System.Guid.Empty)); } }
}
'@
`;

// ---------- Wi-Fi, Bluetooth, volume, brightness ----------
const STATE = WINRT + `
$o = @{ wifi = ''; bt = ''; volume = -1; bright = -1 }
try {
` + RADIOS + `
  $o.wifi = Radio-State 'WiFi'
  $o.bt = Radio-State 'Bluetooth'
} catch { [Console]::Error.WriteLine('radios: ' + $_.Exception.Message) }
try {
` + AUDIO + `
  $o.volume = [math]::Round([Audio]::Volume, 3)
} catch { [Console]::Error.WriteLine('audio: ' + $_.Exception.Message) }
try {
  $b = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness | Select-Object -First 1
  if ($b) { $o.bright = $b.CurrentBrightness / 100 }
} catch { }
[Console]::Out.WriteLine(($o | ConvertTo-Json -Compress))
`;

async function sendSystem() {
  const state = await psJson(STATE);
  if (state && win) win.webContents.send('island:system-state', state);
}

ipcMain.on('island:system', () => { if (process.platform === 'win32') sendSystem(); });

ipcMain.on('island:radio', (_e, msg) => {
  const kind = msg && { wifi: 'WiFi', bt: 'Bluetooth' }[msg.kind];
  if (!kind || process.platform !== 'win32') return;
  const script = WINRT + RADIOS + `
$r = Find-Radio '${kind}'
if ($r) { $null = Await ($r.SetStateAsync('${msg.on ? 'On' : 'Off'}')) ([Windows.Devices.Radios.RadioAccessStatus]) }
`;
  ps(script).on('close', () => sendSystem());
});

ipcMain.on('island:level', (_e, msg) => {
  const v = msg ? Math.max(0, Math.min(1, Number(msg.value))) : NaN;
  if (!Number.isFinite(v) || process.platform !== 'win32') return;
  if (msg.key === 'volume') {
    ps(AUDIO + `\n[Audio]::Volume = ${v.toFixed(2)}\n[Audio]::Mute = $${v === 0 ? 'true' : 'false'}`);
  } else if (msg.key === 'bright') {
    // works on laptop screens; desktop monitors usually do not allow it
    ps(`Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{ Timeout = [uint32]1; Brightness = [byte]${Math.round(v * 100)} } | Out-Null`);
  }
});

// ---------- lock, shut down, restart (the island asks "are you sure" first) ----------
const POWER = {
  lock: ['rundll32.exe', ['user32.dll,LockWorkStation']],
  shut: ['shutdown.exe', ['/s', '/t', '0']],
  restart: ['shutdown.exe', ['/r', '/t', '0']]
};
ipcMain.on('island:power', (_e, kind) => {
  if (!Object.prototype.hasOwnProperty.call(POWER, kind) || process.platform !== 'win32') return;
  const [cmd, args] = POWER[kind];
  spawn(cmd, args, { windowsHide: true }).on('error', (e) => log('power: ' + e.message));
});

// airplane mode cannot be switched by apps, so this opens Windows' own page
const SETTINGS_PAGES = { airplane: 'ms-settings:network-airplanemode' };
ipcMain.on('island:open', (_e, what) => {
  if (SETTINGS_PAGES[what]) shell.openExternal(SETTINGS_PAGES[what]);
});

// real values from the device
ipcMain.handle('island:stats', async () => {
  try {
    return await getStats();
  } catch (e) {
    return { cpu: null, ram: null, gpu: null, ssd: null };
  }
});

// ---------- now playing: talks to Windows' media session directly ----------
const WATCH = MEDIA + `
[Console]::Error.WriteLine('media: ready')
$lastErr = ''
$artFor = ''
while ($true) {
  try {
    $o = @{ title = ''; artist = ''; playing = $false; pos = 0; dur = 0 }
    $s = $mgr.GetCurrentSession()
    if ($s) {
      $p = Await ($s.TryGetMediaPropertiesAsync()) $P
      $tl = $s.GetTimelineProperties()
      $o = @{
        title = "$($p.Title)"
        artist = "$($p.Artist)"
        playing = ("$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing')
        pos = [math]::Round($tl.Position.TotalSeconds, 1)
        dur = [math]::Round($tl.EndTime.TotalSeconds, 1)
      }
      $key = "$($p.Title)|$($p.Artist)"
      if ($key -ne $artFor -and $p.Thumbnail) {
        try {
          $st = Await ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime])
          $ms = New-Object System.IO.MemoryStream
          [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st).CopyTo($ms)
          if ($ms.Length -gt 0 -and $ms.Length -lt 2000000) {
            $o.art = "data:$($st.ContentType);base64," + [Convert]::ToBase64String($ms.ToArray())
            $artFor = $key
          }
        } catch { $artFor = $key; [Console]::Error.WriteLine('art: ' + $_.Exception.Message) }
      }
    }
    [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress))
    $lastErr = ''
  } catch {
    $msg = $_.Exception.Message
    if ($msg -ne $lastErr) { [Console]::Error.WriteLine('media: ' + $msg); $lastErr = $msg }
  }
  Start-Sleep -Seconds 2
}
`;

const COMMANDS = { play: 'TryTogglePlayPauseAsync', next: 'TrySkipNextAsync', prev: 'TrySkipPreviousAsync' };
ipcMain.on('island:media', (_e, cmd) => {
  const method = Object.prototype.hasOwnProperty.call(COMMANDS, cmd) ? COMMANDS[cmd] : null;
  if (!method || process.platform !== 'win32') return;
  ps(MEDIA + `
$s = $mgr.GetCurrentSession()
if ($s) { $null = Await ($s.${method}()) ([bool]) }
`);
});

function startMedia() {
  if (process.platform !== 'win32' || watcher) return;
  watcher = ps(WATCH);
  let buf = '';
  watcher.stdout.setEncoding('utf8');
  watcher.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split(/\r?\n/);
    buf = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const m = JSON.parse(line);
        if (win) win.webContents.send('island:now', m);
      } catch (e) {}
    }
  });
  watcher.on('error', () => { watcher = null; });
  watcher.on('exit', () => { watcher = null; });
}

app.on('will-quit', () => { if (watcher) watcher.kill(); });
// the app lives in the tray, so closing the window does not quit it
app.on('window-all-closed', (e) => e.preventDefault());
app.on('second-instance', () => { if (win) win.show(); });

app.whenReady().then(() => {
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: true });
  }
  createWindow();
  createTray();
  setInterval(watchPointer, 60);
  win.webContents.once('did-finish-load', startMedia);
});
