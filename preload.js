const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('islandBridge', {
  stats: () => ipcRenderer.invoke('island:stats'),
  setPassthrough: (on) => ipcRenderer.send('island:passthrough', on)
});
