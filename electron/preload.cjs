const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.send('window:minimize'),
  toggleMaximize: () => ipcRenderer.send('window:maximize-toggle'),
  close: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  onMaximizedChange: (callback) => {
    const listener = (_event, isMax) => callback(isMax);
    ipcRenderer.on('window:maximized-change', listener);
    return () => ipcRenderer.removeListener('window:maximized-change', listener);
  },
  loadSurfUrl: (payload) => ipcRenderer.invoke('surf:load', payload),
  stopSurf: () => ipcRenderer.invoke('surf:stop'),
  setSurfWindowVisible: (visible) => ipcRenderer.invoke('surf:set-visible', visible),
  onSurfStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on('surf:status', listener);
    return () => ipcRenderer.removeListener('surf:status', listener);
  },
  acquireIpLock: (payload) => ipcRenderer.invoke('ip-lock:acquire', payload),
  releaseIpLock: (payload) => ipcRenderer.invoke('ip-lock:release', payload),
  saveFile: (defaultName, content) =>
    ipcRenderer.invoke('dialog:save-file', { defaultName, content }),
});
