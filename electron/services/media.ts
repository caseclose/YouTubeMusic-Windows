import { BrowserWindow, nativeImage, type NativeImage } from 'electron'
import { join } from 'path'
import type { PlayerAction, TrackInfo } from '../types'

export class MediaControlService {
  private mainWindow: BrowserWindow | null = null
  private onAction: ((action: PlayerAction) => void) | null = null
  private isPlaying = false
  private iconPath: string

  constructor() {
    this.iconPath = join(__dirname, '../../assets/icon.png')
  }

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window
    this.setupThumbar()
  }

  onMediaAction(callback: (action: PlayerAction) => void): void {
    this.onAction = callback
  }

  updateTrack(state: TrackInfo): void {
    this.isPlaying = state.isPlaying
    this.updateThumbar()
    this.updateOverlay(state)
  }

  private setupThumbar(): void {
    if (!this.mainWindow || process.platform !== 'win32') return
    this.updateThumbar()
  }

  private updateThumbar(): void {
    if (!this.mainWindow || this.mainWindow.isDestroyed() || process.platform !== 'win32') return

    const iconBase = join(__dirname, '../../assets')
    const playIcon = this.loadIcon(join(iconBase, 'play.png'))
    const pauseIcon = this.loadIcon(join(iconBase, 'pause.png'))
    const prevIcon = this.loadIcon(join(iconBase, 'prev.png'))
    const nextIcon = this.loadIcon(join(iconBase, 'next.png'))

    this.mainWindow.setThumbarButtons([
      {
        tooltip: '上一首',
        icon: prevIcon,
        click: () => this.onAction?.('previous')
      },
      {
        tooltip: this.isPlaying ? '暂停' : '播放',
        icon: this.isPlaying ? pauseIcon : playIcon,
        click: () => this.onAction?.('playPause')
      },
      {
        tooltip: '下一首',
        icon: nextIcon,
        click: () => this.onAction?.('next')
      }
    ])
  }

  private updateOverlay(state: TrackInfo): void {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) return

    const title = state.title || 'YouTube Music'
    const artist = state.artist || ''
    const overlay = artist ? `${title} - ${artist}` : title

    this.mainWindow.setTitle(overlay)

    if (state.thumbnail) {
      this.loadThumbnail(state.thumbnail).then((img) => {
        if (img && this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.setOverlayIcon(img, overlay)
        }
      }).catch(() => {})
    }
  }

  private loadIcon(path: string): NativeImage {
    try {
      return nativeImage.createFromPath(path)
    } catch {
      return nativeImage.createEmpty()
    }
  }

  private async loadThumbnail(url: string): Promise<NativeImage | null> {
    try {
      const response = await fetch(url)
      const buffer = Buffer.from(await response.arrayBuffer())
      return nativeImage.createFromBuffer(buffer)
    } catch {
      return null
    }
  }

  destroy(): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed() && process.platform === 'win32') {
      this.mainWindow.setThumbarButtons([])
      this.mainWindow.setOverlayIcon(null, '')
    }
  }
}
