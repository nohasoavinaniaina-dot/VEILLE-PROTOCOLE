'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('licApi', {
  info: () => ipcRenderer.invoke('lic:info'),
  copy: (t) => ipcRenderer.invoke('lic:copy', t),
  activate: (c) => ipcRenderer.invoke('lic:activate', c)
});
