const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const { getStats } = require('./stats');

const WIN_W = 720;   // room for the island and the settings window
const WIN_H = 640;
const TOP_GAP = 0;   // the island already keeps its own gap

let win = null;
let tray = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function placeWindow() {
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
  screen.on('display-metrics-changed', placeWindow);
  screen.on('display-added', placeWindow);
  screen.on('display-removed', placeWindow);
  win.on('closed', () => { win = null; });
}

function toggleVisible() {
  if (!win) return;
  if (win.isVisible()) win.hide(); else win.show();
}

function createTray() {
  const iconPath = path.join(__dirname, 'icon.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon);
  tray.setToolTip('Blink 1.1');
  const menu = Menu.buildFromTemplate([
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
  ]);
  tray.setContextMenu(menu);
  tray.on('click', toggleVisible);
}

ipcMain.handle('island:stats', async () => {
  try {
    return await getStats();
  } catch (e) {
    return { cpu: null, ram: null, gpu: null, ssd: null, info: {} };
  }
});

ipcMain.on('island:passthrough', (_e, on) => {
  if (win) win.setIgnoreMouseEvents(on, { forward: true });
});

// ---------- now playing (Windows media session) ----------
const { spawn } = require('child_process');
const ps = (script) => spawn('powershell.exe',
  ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
  { windowsHide: true });

const WATCH = `
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation*' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $null = $t.Wait(3000); $t.Result }
$M = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$mgr = Await ($M::RequestAsync()) $M
while ($true) {
  $o = @{ title = ''; artist = ''; playing = $false }
  $s = $mgr.GetCurrentSession()
  if ($s) {
    $p = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime])
    $o = @{ title = "$($p.Title)"; artist = "$($p.Artist)"; playing = ("$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing') }
  }
  [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress))
  Start-Sleep -Seconds 2
}
`;

let watcher = null;
function startMedia() {
  if (process.platform !== 'win32') return;
  let buf = '';
  watcher = ps(WATCH);
  watcher.stdout.setEncoding('utf8');
  watcher.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split(/\r?\n/);
    buf = lines.pop();
    for (const line of lines) {
      try { const m = JSON.parse(line); if (win) win.webContents.send('island:now', m); } catch (e) {}
    }
  });
  watcher.on('error', () => {});
}

const KEYS = { play: 0xB3, next: 0xB0, prev: 0xB1 };
ipcMain.on('island:media', (_e, cmd) => {
  const k = KEYS[cmd];
  if (!k || process.platform !== 'win32') return;
  ps(`Add-Type -Namespace W -Name K -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, System.UIntPtr e);'
[W.K]::keybd_event(${k},0,0,[UIntPtr]::Zero); [W.K]::keybd_event(${k},0,2,[UIntPtr]::Zero)`).on('error', () => {});
});
app.on('will-quit', () => { if (watcher) watcher.kill(); });

app.whenReady().then(() => {
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: true });
  }
  createWindow();
  createTray();
  win.webContents.once('did-finish-load', startMedia);
});

// The app lives in the tray, so closing the window does not quit it.
app.on('window-all-closed', (e) => e.preventDefault());
app.on('second-instance', () => { if (win) win.show(); });
