import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('settingsApi', {
  get: () => ipcRenderer.invoke('settings:get'),
  set: (partial: Record<string, unknown>) => ipcRenderer.invoke('settings:set', partial),
  browserLogin: () => ipcRenderer.invoke('auth:browser-login')
})
