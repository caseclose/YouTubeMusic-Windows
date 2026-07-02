import { contextBridge, ipcRenderer } from 'electron'
import type { PlayerAction, TrackInfo } from './types'
import { IPC_CHANNELS } from './types'

contextBridge.exposeInMainWorld('ytmDesktop', {
  sendPlayerState: (state: TrackInfo): void => {
    ipcRenderer.send(IPC_CHANNELS.PLAYER_STATE, state)
  },
  onPlayerAction: (callback: (action: PlayerAction) => void): void => {
    ipcRenderer.on(IPC_CHANNELS.PLAYER_ACTION, (_event, action: PlayerAction) => {
      callback(action)
    })
  }
})
