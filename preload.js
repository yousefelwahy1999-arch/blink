const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('islandBridge', {
  stats: () => ipcRenderer.invoke('island:stats'),
  setPassthrough: (on) => ipcRenderer.send('island:passthrough', on),
  media: (cmd) => ipcRenderer.send('island:media', cmd),
  onMedia: (cb) => ipcRenderer.on('island:now', (_e, m) => cb(m))
});
