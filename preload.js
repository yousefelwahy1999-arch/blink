const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('islandBridge', {
  stats: () => ipcRenderer.invoke('island:stats'),
  storeGet: () => ipcRenderer.sendSync('island:store-get'),
  storeSet: (obj) => ipcRenderer.send('island:store-set', obj),
  wallpaper: (withImage) => ipcRenderer.invoke('island:wallpaper', !!withImage),
  setAreas: (areas) => ipcRenderer.send('island:areas', areas),
  setScale: (scale) => ipcRenderer.send('island:scale', scale),
  capture: (on) => ipcRenderer.send('island:capture', !!on),
  onPointer: (cb) => ipcRenderer.on('island:pointer', (_e, inside) => cb(inside)),
  minimize: () => ipcRenderer.send('island:minimize'),
  onCommand: (cb) => ipcRenderer.on('island:command', (_e, c) => cb(c)),
  full: (on) => ipcRenderer.send('island:full', on),
  open: (what) => ipcRenderer.send('island:open', what),
  media: (cmd) => ipcRenderer.send('island:media', cmd),
  onMedia: (cb) => ipcRenderer.on('island:now', (_e, m) => cb(m)),
  system: () => ipcRenderer.send('island:system'),
  onSystem: (cb) => ipcRenderer.on('island:system-state', (_e, s) => cb(s)),
  radio: (kind, on) => ipcRenderer.send('island:radio', { kind, on }),
  level: (key, value) => ipcRenderer.send('island:level', { key, value }),
  power: (kind) => ipcRenderer.send('island:power', kind)
});
