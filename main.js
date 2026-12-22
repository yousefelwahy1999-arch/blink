const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { getStats } = require('./stats');

const WIN_W = 720;   // room for the island and the settings window
const WIN_H = 640;
const TOP_GAP = 0;   // the island already keeps its own gap from the top

let win = null;
let tray = null;
let watcher = null;
let settingsFull = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function placeWindow() {
  if (!win) return;
  const { workArea } = screen.getPrimaryDisplay();
  win.setBounds({
    x: Math.round(workArea.x + (workArea.width - WIN_W) / 2),
    y: workArea.y + TOP_GAP,
    width: WIN_W,
    height: WIN_H
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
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
  placeWindow();
  const replace = () => { if (!settingsFull) placeWindow(); };
  screen.on('display-metrics-changed', replace);
  screen.on('display-added', replace);
  screen.on('display-removed', replace);
  win.on('closed', () => { win = null; });
}

function toggleVisible() {
  if (!win) return;
  if (win.isVisible()) win.hide(); else win.show();
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')));
  tray.setToolTip('Blink 1.3');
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

// settings: the window covers the screen while it is open, so it can be dragged anywhere
ipcMain.on('island:full', (_e, on) => {
  if (!win) return;
  settingsFull = !!on;
  win.setResizable(true);
  if (on) win.setBounds(screen.getPrimaryDisplay().workArea); else placeWindow();
  win.setResizable(false);
});

// click-through outside the island
ipcMain.on('island:passthrough', (_e, on) => {
  if (win) win.setIgnoreMouseEvents(!!on, { forward: true });
});

// Wi-Fi / Bluetooth: opens Windows' own page
const SETTINGS_PAGES = { wifi: 'ms-settings:network-wifi', bluetooth: 'ms-settings:bluetooth' };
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
// Commands go straight to the current session, so Windows never shows its media popup
// over the island (that popup was pushing the island closed).
const PRELUDE = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $null = $t.Wait(3000); $t.Result }
$M = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$P = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
$mgr = Await ($M::RequestAsync()) $M
`;

const WATCH = PRELUDE + `
[Console]::Error.WriteLine('media: ready')
$lastErr = ''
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
function commandScript(action) {
  const method = COMMANDS[action];
  if (!method) return null;
  return PRELUDE + `
$s = $mgr.GetCurrentSession()
if ($s) { $null = Await ($s.${method}()) ([bool]) }
`;
}

function ps(script) {
  return spawn('powershell.exe',
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
    { windowsHide: true });
}

// log file in the app data folder, so problems can be read later
function openLog() {
  try {
    const dir = app.getPath('userData');
    fs.mkdirSync(dir, { recursive: true });
    const s = fs.createWriteStream(path.join(dir, 'media-log.txt'), { flags: 'a' });
    s.on('error', () => {});
    return s;
  } catch (e) {
    return null;
  }
}

function startMedia() {
  if (process.platform !== 'win32' || watcher) return;
  watcher = ps(WATCH);
  const log = openLog();
  if (log) watcher.stderr.pipe(log);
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

ipcMain.on('island:media', (_e, cmd) => {
  const script = commandScript(cmd);
  if (script && process.platform === 'win32') ps(script).on('error', () => {});
});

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
  win.webContents.once('did-finish-load', startMedia);
});
