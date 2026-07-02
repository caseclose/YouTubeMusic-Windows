import { app, Menu, Tray, nativeImage, type BrowserWindow } from 'electron'
import { join } from 'path'
import type { PlayerAction, TrackInfo } from '../types'

export class TrayService {
  private tray: Tray | null = null
  private mainWindow: BrowserWindow | null = null
  private miniPlayerWindow: BrowserWindow | null = null
  private currentState: TrackInfo | null = null
  private onAction: ((action: PlayerAction) => void) | null = null
  private onShowWindow: (() => void) | null = null
  private onToggleMiniPlayer: (() => void) | null = null
  private onQuit: (() => void) | null = null
  private onOpenSettings: (() => void) | null = null
  private browserLoginHandler: (() => void) | null = null

  create(): void {
    const iconPath = join(__dirname, '../../assets/icon.png')
    let icon = nativeImage.createFromPath(iconPath)
    if (icon.isEmpty()) {
      icon = nativeImage.createEmpty()
    }
    icon = icon.resize({ width: 16, height: 16 })

    this.tray = new Tray(icon)
    this.tray.setToolTip('YouTube Music Desktop')
    this.updateMenu()

    this.tray.on('double-click', () => {
      this.onShowWindow?.()
    })
  }

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window
  }

  setMiniPlayerWindow(window: BrowserWindow): void {
    this.miniPlayerWindow = window
  }

  onMediaAction(callback: (action: PlayerAction) => void): void {
    this.onAction = callback
  }

  onShow(callback: () => void): void {
    this.onShowWindow = callback
  }

  onMiniPlayerToggle(callback: () => void): void {
    this.onToggleMiniPlayer = callback
  }

  onAppQuit(callback: () => void): void {
    this.onQuit = callback
  }

  onSettings(callback: () => void): void {
    this.onOpenSettings = callback
  }

  onBrowserLogin(callback: () => void): void {
    this.browserLoginHandler = callback
  }

  updateState(state: TrackInfo): void {
    this.currentState = state
    const tooltip = state.title
      ? `${state.title}${state.artist ? ' - ' + state.artist : ''}`
      : 'YouTube Music Desktop'
    this.tray?.setToolTip(tooltip.slice(0, 128))
    this.updateMenu()
  }

  private updateMenu(): void {
    if (!this.tray) return

    const isPlaying = this.currentState?.isPlaying ?? false
    const title = this.currentState?.title || '未在播放'
    const artist = this.currentState?.artist || ''

    const menu = Menu.buildFromTemplate([
      { label: title, enabled: false },
      { label: artist, enabled: false, visible: !!artist },
      { type: 'separator' },
      {
        label: isPlaying ? '暂停' : '播放',
        click: () => this.onAction?.('playPause')
      },
      { label: '上一首', click: () => this.onAction?.('previous') },
      { label: '下一首', click: () => this.onAction?.('next') },
      { type: 'separator' },
      { label: '显示主窗口', click: () => this.onShowWindow?.() },
      { label: '迷你播放器', click: () => this.onToggleMiniPlayer?.() },
      { type: 'separator' },
      { label: '浏览器登录', click: () => this.browserLoginHandler?.() },
      { label: '设置', click: () => this.onOpenSettings?.() },
      { type: 'separator' },
      { label: '退出', click: () => this.onQuit?.() }
    ])

    this.tray.setContextMenu(menu)
  }

  destroy(): void {
    this.tray?.destroy()
    this.tray = null
  }
}
