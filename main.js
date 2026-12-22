const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const { getStats } = require('./stats');

const WIN_W = 700;   // the island expands to 600 px wide, plus margin
const WIN_H = 300;   // the island expands to 240 px tall, plus margin
const TOP_GAP = 14;  // matches the floating position in the island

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
  tray.setToolTip('Blink');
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

app.whenReady().then(() => {
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: true });
  }
  createWindow();
  createTray();
});

// The app lives in the tray, so closing the window does not quit it.
app.on('window-all-closed', (e) => e.preventDefault());
app.on('second-instance', () => { if (win) win.show(); });
