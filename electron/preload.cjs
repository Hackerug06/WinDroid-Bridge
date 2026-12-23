const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('windroidDesktop', {
  isDesktop: true,
  platform: process.platform,
});
