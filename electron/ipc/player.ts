import { ipcMain, type BrowserWindow, powerSaveBlocker } from 'electron'
import type { PlayerAction, TrackInfo } from '../types'
import { IPC_CHANNELS } from '../types'
import { PLAYER_BRIDGE_SCRIPT } from '../../src/inject/player-bridge'

type ActionHandler = (action: PlayerAction) => void

export class PlayerBridge {
  private mainWindow: BrowserWindow | null = null
  private currentState: TrackInfo | null = null
  private onStateChange: ((state: TrackInfo) => void) | null = null
  private onActionRequest: ActionHandler | null = null
  private powerBlockerId: number | null = null
  private injected = false

  constructor() {
    this.setupIpc()
  }

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window
    this.injected = false

    window.webContents.on('did-finish-load', () => {
      this.injectBridge()
    })

    window.webContents.on('did-navigate-in-page', () => {
      setTimeout(() => this.injectBridge(), 500)
    })
  }

  onStateChanged(callback: (state: TrackInfo) => void): void {
    this.onStateChange = callback
    if (this.currentState) callback(this.currentState)
  }

  onAction(callback: ActionHandler): void {
    this.onActionRequest = callback
  }

  getState(): TrackInfo | null {
    return this.currentState
  }

  async sendAction(action: PlayerAction): Promise<void> {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) return

    const script = `
      (function() {
        if (!window.__ytmPlayer) return false;
        window.__ytmPlayer.${this.actionToMethod(action)}();
        return true;
      })();
    `
    try {
      await this.mainWindow.webContents.executeJavaScript(script)
    } catch {
      // page may be navigating
    }
  }

  private actionToMethod(action: PlayerAction): string {
    switch (action) {
      case 'play': return 'play'
      case 'pause': return 'pause'
      case 'playPause': return 'playPause'
      case 'next': return 'next'
      case 'previous': return 'previous'
      case 'like': return 'like'
      default: return 'playPause'
    }
  }

  private setupIpc(): void {
    ipcMain.on(IPC_CHANNELS.PLAYER_STATE, (_event, state: TrackInfo) => {
      this.currentState = state
      this.updatePowerSaveBlocker(state.isPlaying)
      this.onStateChange?.(state)
    })

    ipcMain.handle(IPC_CHANNELS.PLAYER_GET_STATE, () => this.currentState)
  }

  private async injectBridge(): Promise<void> {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) return
    const url = this.mainWindow.webContents.getURL()
    if (!url.includes('youtube.com')) return

    try {
      await this.mainWindow.webContents.executeJavaScript(PLAYER_BRIDGE_SCRIPT)
      this.injected = true
    } catch {
      this.injected = false
    }
  }

  private updatePowerSaveBlocker(isPlaying: boolean): void {
    if (isPlaying && this.powerBlockerId === null) {
      this.powerBlockerId = powerSaveBlocker.start('prevent-app-suspension')
    } else if (!isPlaying && this.powerBlockerId !== null) {
      powerSaveBlocker.stop(this.powerBlockerId)
      this.powerBlockerId = null
    }
  }

  destroy(): void {
    if (this.powerBlockerId !== null) {
      powerSaveBlocker.stop(this.powerBlockerId)
      this.powerBlockerId = null
    }
    ipcMain.removeHandler(IPC_CHANNELS.PLAYER_GET_STATE)
  }
}
