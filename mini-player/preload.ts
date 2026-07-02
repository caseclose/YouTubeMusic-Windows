import { contextBridge, ipcRenderer } from 'electron'

const MINI_PLAYER_STATE = 'mini-player:state'

contextBridge.exposeInMainWorld('miniPlayer', {
  onState: (callback: (state: unknown) => void) => {
    ipcRenderer.on(MINI_PLAYER_STATE, (_event, state) => callback(state))
  },
  sendAction: (action: string) => {
    ipcRenderer.send('mini-player:action', action)
  },
  showMain: () => {
    ipcRenderer.send('mini-player:show-main')
  }
})
