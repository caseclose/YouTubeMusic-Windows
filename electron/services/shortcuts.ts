import { app, globalShortcut, type BrowserWindow } from 'electron'
import type { PlayerAction } from '../types'
import { getSettings } from '../utils/store'

export class ShortcutService {
  private onAction: ((action: PlayerAction) => void) | null = null
  private toggleWindowHandler: (() => void) | null = null
  private toggleMiniPlayerHandler: (() => void) | null = null
  private mainWindow: BrowserWindow | null = null
  private registered: string[] = []

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window
  }

  onMediaAction(callback: (action: PlayerAction) => void): void {
    this.onAction = callback
  }

  setToggleWindowHandler(callback: () => void): void {
    this.toggleWindowHandler = callback
  }

  setToggleMiniPlayerHandler(callback: () => void): void {
    this.toggleMiniPlayerHandler = callback
  }

  register(): void {
    this.unregister()
    const settings = getSettings()

    const bindings: Array<{ accelerator: string; handler: () => void }> = [
      { accelerator: 'MediaPlayPause', handler: () => this.onAction?.('playPause') },
      { accelerator: 'MediaNextTrack', handler: () => this.onAction?.('next') },
      { accelerator: 'MediaPreviousTrack', handler: () => this.onAction?.('previous') },
      { accelerator: settings.shortcuts.toggleWindow, handler: () => this.toggleWindowHandler?.() },
      { accelerator: settings.shortcuts.toggleMiniPlayer, handler: () => this.toggleMiniPlayerHandler?.() },
      { accelerator: settings.shortcuts.like, handler: () => this.onAction?.('like') }
    ]

    for (const { accelerator, handler } of bindings) {
      try {
        if (globalShortcut.register(accelerator, handler)) {
          this.registered.push(accelerator)
        }
      } catch {
        // accelerator may be invalid on some platforms
      }
    }
  }

  unregister(): void {
    for (const accelerator of this.registered) {
      globalShortcut.unregister(accelerator)
    }
    this.registered = []
  }

  destroy(): void {
    this.unregister()
  }
}

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})
