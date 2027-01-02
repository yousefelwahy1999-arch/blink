const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, shell, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, execFile } = require('child_process');
const { getStats } = require('./stats');
const { islandColors } = require('./wallpaper');

const TOP_GAP = 0;   // the island already keeps its own gap from the top
const VERSION = '1.7';
// keep memory low
app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,HardwareMediaKeyHandling');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=96');
nativeTheme.themeSource = 'dark';

let win = null;
let tray = null;
let helper = null;
let helperRestarts = 0;
let settingsFull = false;
let uiScale = 1;
let hitAreas = [];
let pointerInside = false;
let capture = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// ---------- log file (%appdata%\Blink\blink-log.txt) ----------
let logStream = null;
function log(text) {
  try {
    if (!logStream) {
      const dir = app.getPath('userData');
      fs.mkdirSync(dir, { recursive: true });
      logStream = fs.createWriteStream(path.join(dir, 'blink-log.txt'), { flags: 'a' });
      logStream.on('error', () => {});
    }
    logStream.write(new Date().toISOString() + ' ' + text + '\n');
  } catch (e) {}
}

// ---------- data saved on the PC (settings, tasks, prayer times) ----------
let data = {};
let saveTimer = null;
const dataFile = () => path.join(app.getPath('userData'), 'blink-data.json');
function loadData() {
  try { data = JSON.parse(fs.readFileSync(dataFile(), 'utf8')) || {}; } catch (e) { data = {}; }
}
function flushData() {
  try {
    fs.mkdirSync(path.dirname(dataFile()), { recursive: true });
    fs.writeFileSync(dataFile() + '.tmp', JSON.stringify(data));
    fs.renameSync(dataFile() + '.tmp', dataFile());
  } catch (e) { log('save failed: ' + e.message); }
}
ipcMain.on('island:store-get', (e) => { e.returnValue = data; });
ipcMain.on('island:store-set', (_e, obj) => {
  if (!obj || typeof obj !== 'object') return;
  data = obj;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushData, 500);
});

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
  win.webContents.on('context-menu', () => Menu.buildFromTemplate(menuTemplate()).popup({ window: win }));
  screen.on('display-metrics-changed', applyBounds);
  screen.on('display-added', applyBounds);
  screen.on('display-removed', applyBounds);
  win.on('closed', () => { win = null; });
}

// The window lets the mouse pass through. Windows tells us where the pointer is,
// so the island never stays stuck open and its buttons always receive clicks.
function watchPointer() {
  if (!win || !win.isVisible() || capture) return;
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
ipcMain.on('island:full', (_e, on) => {
  settingsFull = !!on;
  if (!win) return;
  win.setOpacity(0);   // hide the resize so the island does not jump sideways
  win.setAlwaysOnTop(!settingsFull, 'screen-saver');   // other apps can cover the settings
  applyBounds();
  setTimeout(() => { if (win) win.setOpacity(1); }, 130);
});
ipcMain.on('island:scale', (_e, scale) => {
  const v = Number(scale);
  if (v >= 0.5 && v <= 2 && v !== uiScale) { uiScale = v; if (!settingsFull) applyBounds(); }
});
// while a window is being dragged or resized, keep receiving the mouse even if it runs ahead of the window
ipcMain.on('island:capture', (_e, on) => {
  capture = !!on;
  if (capture && win) { pointerInside = true; win.setIgnoreMouseEvents(false); }
});

function toggleVisible() {
  if (!win) return;
  if (win.isVisible()) win.hide(); else win.show();
}

const command = (msg) => { if (win) win.webContents.send('island:command', msg); };
function menuTemplate() {
  const sizes = ['0.8', '0.9', '1', '1.15', '1.3', '1.5'];
  return [
    { label: 'الإعدادات…', click: () => command({ type: 'settings' }) },
    { type: 'separator' },
    { label: 'تثبيت النوتش (ملتصق)', click: () => command({ type: 'set', key: 'pos', value: 'pinned' }) },
    { label: 'نوتش منفصل', click: () => command({ type: 'set', key: 'pos', value: 'floating' }) },
    { label: 'حجم النوتش', submenu: sizes.map((value) => ({ label: Math.round(value * 100) + '%', click: () => command({ type: 'set', key: 'size', value }) })) },
    { label: 'إخفاء / إظهار النوتش', click: toggleVisible },
    { label: 'تشغيل مع الويندوز', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }) },
    { type: 'separator' },
    { label: 'خروج', click: () => app.quit() }
  ];
}

// yellow button: park the settings on the taskbar; clicking it there brings them back
let parked = null;
ipcMain.on('island:minimize', () => {
  if (parked) return;
  parked = new BrowserWindow({ width: 360, height: 200, show: false, title: 'إعدادات Blink', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, backgroundColor: '#14161f' });
  parked.on('page-title-updated', (e) => e.preventDefault());
  parked.loadURL('about:blank');
  parked.on('restore', () => { const p = parked; parked = null; if (p) p.destroy(); command({ type: 'settings' }); });
  parked.on('close', () => { parked = null; });
  parked.minimize();
});

function createTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')));
  tray.setToolTip('Blink ' + VERSION);
  tray.setContextMenu(Menu.buildFromTemplate(menuTemplate()));
  tray.on('click', toggleVisible);
}

// ---------- one PowerShell helper for media, Wi-Fi, Bluetooth, volume and brightness ----------
const DRY = process.env.BLINK_DRY === '1';   // tests only: no real Windows calls

function startHelper() {
  if (helper || (process.platform !== 'win32' && !DRY)) return;
  let file;
  try {
    file = path.join(app.getPath('userData'), 'helper.ps1');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, fs.readFileSync(path.join(__dirname, 'helper.ps1')));
  } catch (e) { log('helper copy failed: ' + e.message); return; }
  const exe = DRY ? (process.env.BLINK_PWSH || 'pwsh') : 'powershell.exe';
  const args = ['-NoProfile', '-NonInteractive'];
  if (!DRY) args.push('-ExecutionPolicy', 'Bypass');
  args.push('-File', file);
  const child = spawn(exe, args, { windowsHide: true });
  helper = child;
  let buf = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split(/\r?\n/);
    buf = lines.pop();
    lines.forEach(onHelperLine);
  });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (t) => log('helper: ' + String(t).trim()));
  child.stdin.on('error', () => {});
  child.on('error', (e) => { log('helper start failed: ' + e.message); helper = null; });
  child.on('exit', (code) => {
    log('helper exited ' + code);
    if (helper === child) helper = null;
    if (!quitting && helperRestarts < 3) { helperRestarts++; setTimeout(startHelper, 3000); }
  });
}

function onHelperLine(line) {
  let m;
  try { m = JSON.parse(line.replace(/^\uFEFF/, '').trim()); } catch (e) { return; }
  if (!win || !m) return;
  if (m.type === 'media') win.webContents.send('island:now', m);
  else if (m.type === 'state') win.webContents.send('island:system-state', m);
}

function toHelper(cmd) {
  if (helper && helper.stdin.writable) helper.stdin.write(cmd + '\n');
}

const MEDIA_CMDS = { play: 'play', next: 'next', prev: 'prev' };
ipcMain.on('island:media', (_e, cmd) => { if (Object.prototype.hasOwnProperty.call(MEDIA_CMDS, cmd)) toHelper(MEDIA_CMDS[cmd]); });
ipcMain.on('island:system', () => toHelper('state'));
ipcMain.on('island:radio', (_e, msg) => {
  if (msg && (msg.kind === 'wifi' || msg.kind === 'bt')) toHelper('radio ' + msg.kind + ' ' + (msg.on ? 'on' : 'off'));
});
ipcMain.on('island:level', (_e, msg) => {
  const v = msg ? Number(msg.value) : NaN;
  if (!Number.isFinite(v)) return;
  const x = Math.max(0, Math.min(1, v)).toFixed(3);
  if (msg.key === 'volume') toHelper('vol ' + x);
  else if (msg.key === 'bright') toHelper('bri ' + x);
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
ipcMain.on('island:open', (_e, what) => {
  if (what === 'airplane') shell.openExternal('ms-settings:network-airplanemode');
  else if (what === 'logs') shell.openPath(app.getPath('userData'));
});

// ---------- desktop wallpaper: colours for the island and a picture for the settings glass ----------
let wallCache = null;
function wallpaperPath() {
  if (process.env.BLINK_WALL) return Promise.resolve(process.env.BLINK_WALL);
  return new Promise((resolve) => {
    execFile('reg', ['query', 'HKCU\\Control Panel\\Desktop', '/v', 'WallPaper'], { windowsHide: true }, (err, out) => {
      const m = !err && /WallPaper\s+REG_SZ\s+(.+)/i.exec(out || '');
      resolve(m ? m[1].trim() : '');
    });
  });
}
async function readWallpaper(withImage) {
  if (process.platform !== 'win32' && !process.env.BLINK_WALL) return null;
  const files = [await wallpaperPath(), path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Themes', 'TranscodedWallpaper')].filter(Boolean);
  for (const f of files) {
    try {
      const mtime = fs.statSync(f).mtimeMs;
      if (!wallCache || wallCache.file !== f || wallCache.mtime !== mtime) {
        const img = nativeImage.createFromBuffer(fs.readFileSync(f));
        if (img.isEmpty()) continue;
        const size = img.getSize();
        const small = img.resize({ width: 64, height: Math.max(1, Math.round(64 * size.height / size.width)) });
        const s = small.getSize();
        const big = img.resize({ width: Math.min(1280, size.width) });
        wallCache = {
          file: f, mtime,
          colors: islandColors(small.toBitmap(), s.width, s.height),
          image: 'data:image/jpeg;base64,' + big.toJPEG(65).toString('base64'),
          iw: size.width, ih: size.height
        };
      }
      return { colors: wallCache.colors, iw: wallCache.iw, ih: wallCache.ih, image: withImage ? wallCache.image : '' };
    } catch (e) { log('wallpaper: ' + e.message); }
  }
  return null;
}
ipcMain.handle('island:wallpaper', (_e, withImage) => readWallpaper(!!withImage).catch(() => null));

// real values from the device
ipcMain.handle('island:stats', async () => {
  try {
    return await getStats();
  } catch (e) {
    return { cpu: null, ram: null, gpu: null, ssd: null };
  }
});

let quitting = false;
app.on('before-quit', () => { quitting = true; flushData(); });
app.on('will-quit', () => { toHelper('quit'); if (helper) helper.kill(); });
// the app lives in the tray, so closing the window does not quit it
app.on('window-all-closed', (e) => e.preventDefault());
app.on('second-instance', () => { if (win) win.show(); });

app.whenReady().then(() => {
  loadData();
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: true });
  }
  createWindow();
  createTray();
  setInterval(watchPointer, 60);
  win.webContents.once('did-finish-load', startHelper);
});
