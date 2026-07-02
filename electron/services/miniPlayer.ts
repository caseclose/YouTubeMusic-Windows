import { BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'path'
import type { PlayerAction, TrackInfo } from '../types'
import { IPC_CHANNELS } from '../types'
import { getMiniPlayerState, getSettings, setMiniPlayerState } from '../utils/store'

export class MiniPlayerService {
  private window: BrowserWindow | null = null
  private mainWindow: BrowserWindow | null = null
  private currentState: TrackInfo | null = null
  private onAction: ((action: PlayerAction) => void) | null = null

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window
  }

  onMediaAction(callback: (action: PlayerAction) => void): void {
    this.onAction = callback
  }

  toggle(): void {
    if (this.window && !this.window.isDestroyed()) {
      if (this.window.isVisible()) {
        this.hide()
      } else {
        this.show()
      }
      return
    }
    this.create()
    this.show()
  }

  show(): void {
    if (!this.window || this.window.isDestroyed()) {
      this.create()
    }
    this.window?.show()
    setMiniPlayerState({ visible: true })
    if (this.currentState) {
      this.sendState(this.currentState)
    }
  }

  hide(): void {
    this.window?.hide()
    setMiniPlayerState({ visible: false })
  }

  updateState(state: TrackInfo): void {
    this.currentState = state
    this.sendState(state)
  }

  private create(): void {
    const settings = getSettings()
    const saved = getMiniPlayerState()
    const { width: screenW, height: screenH } = screen.getPrimaryDisplay().workAreaSize

    const winWidth = 360
    const winHeight = 100
    const x = saved.x ?? screenW - winWidth - 20
    const y = saved.y ?? screenH - winHeight - 20

    this.window = new BrowserWindow({
      width: winWidth,
      height: winHeight,
      x,
      y,
      frame: false,
      transparent: true,
      resizable: false,
      alwaysOnTop: settings.miniPlayerAlwaysOnTop,
      skipTaskbar: true,
      show: false,
      webPreferences: {
        preload: join(__dirname, '../preload/mini-player.js'),
        contextIsolation: true,
        nodeIntegration: false
      }
    })

    this.window.loadFile(join(__dirname, '../../mini-player/index.html'))

    this.window.on('moved', () => {
      if (!this.window || this.window.isDestroyed()) return
      const bounds = this.window.getBounds()
      setMiniPlayerState({ x: bounds.x, y: bounds.y })
    })

    this.window.on('closed', () => {
      this.window = null
      setMiniPlayerState({ visible: false })
    })

    ipcMain.on('mini-player:action', (_event, action: PlayerAction) => {
      this.onAction?.(action)
    })

    ipcMain.on('mini-player:show-main', () => {
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.show()
        this.mainWindow.focus()
      }
    })
  }

  private sendState(state: TrackInfo): void {
    if (!this.window || this.window.isDestroyed()) return
    this.window.webContents.send(IPC_CHANNELS.MINI_PLAYER_STATE, state)
  }

  destroy(): void {
    ipcMain.removeAllListeners('mini-player:action')
    ipcMain.removeAllListeners('mini-player:show-main')
    this.window?.destroy()
    this.window = null
  }
}
