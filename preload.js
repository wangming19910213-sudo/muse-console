const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deskAPI', {
  getState: () => ipcRenderer.invoke('state:get'),
  saveState: (nextState) => ipcRenderer.invoke('state:save', nextState),
  listChromeProfiles: () => ipcRenderer.invoke('chrome:listProfiles'),
  importCookiesJson: (payload) => ipcRenderer.invoke('session:importCookiesJson', payload),
  callAppsScript: (payload) => ipcRenderer.invoke('cloud:callAppsScript', payload),
  exportBackup: (currentState) => ipcRenderer.invoke('backup:export', currentState),
  importBackup: () => ipcRenderer.invoke('backup:import'),
  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  saveChatGptImage: (payload) => ipcRenderer.invoke('chatgpt:saveImage', payload),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  openInViewer: (payload) => ipcRenderer.invoke('viewer:openUrl', payload),
  setKeepAwake: (enabled) => ipcRenderer.invoke('power:setKeepAwake', enabled),
  notifySystem: (payload) => ipcRenderer.invoke('system:notify', payload),
  clearWebCache: (partitions) => ipcRenderer.invoke('system:clearWebCache', partitions),
  vkStatus: (payload) => ipcRenderer.invoke('videokit:status', payload),
  vkStartServer: (payload) => ipcRenderer.invoke('videokit:startServer', payload),
  vkStopServer: (payload) => ipcRenderer.invoke('videokit:stopServer', payload),
  vkFetchPresets: (payload) => ipcRenderer.invoke('videokit:fetchPresets', payload),
  vkRenderTask: (payload) => ipcRenderer.invoke('videokit:renderTask', payload),
  vkSyncWatchFolders: (payload) => ipcRenderer.invoke('videokit:syncWatchFolders', payload),
  vkScanWatchNow: (payload) => ipcRenderer.invoke('videokit:scanWatchNow', payload),
  vkGetLogs: () => ipcRenderer.invoke('videokit:getLogs'),
  vkClearLogs: () => ipcRenderer.invoke('videokit:clearLogs'),
  vkLaunchChrome: (payload) => ipcRenderer.invoke('videokit:launchChrome', payload),
  vkStopChrome: () => ipcRenderer.invoke('videokit:stopChrome'),
  vkChromeStatus: (payload) => ipcRenderer.invoke('videokit:chromeStatus', payload),
  vkOpenChromeProfileDir: (payload) => ipcRenderer.invoke('videokit:openChromeProfileDir', payload),
  flowLaunchChrome: (payload) => ipcRenderer.invoke('flow:launchChrome', payload),
  flowCheckProfiles: (payload) => ipcRenderer.invoke('flow:checkProfiles', payload),
  onFocusAccount: (cb) => {
    const handler = (_e, accountId) => cb(accountId);
    ipcRenderer.on('system:focusAccount', handler);
    return () => ipcRenderer.removeListener('system:focusAccount', handler);
  },
  onVkLog: (cb) => {
    const handler = (_event, entry) => cb(entry);
    ipcRenderer.on('videokit:log', handler);
    return () => ipcRenderer.removeListener('videokit:log', handler);
  }
});
