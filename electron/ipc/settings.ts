import { ipcMain, Notification } from 'electron'
import type { AppSettings } from '../types'
import { IPC_CHANNELS } from '../types'
import { getSettings, setSettings } from '../utils/store'
import { setAutoLaunch } from '../services/autoLaunch'
import type { ShortcutService } from '../services/shortcuts'

export function setupSettingsIpc(shortcutService: ShortcutService): void {
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, () => getSettings())

  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET, (_event, partial: Partial<AppSettings>) => {
    const updated = setSettings(partial)
    if (partial.autoLaunch !== undefined) {
      setAutoLaunch(partial.autoLaunch)
    }
    if (partial.shortcuts) {
      shortcutService.register()
    }
    return updated
  })
}

let lastNotifiedTitle = ''

export function maybeShowNotification(state: { title: string; artist: string; thumbnail: string; isPlaying: boolean }): void {
  const settings = getSettings()
  if (!settings.showNotifications || !state.isPlaying || !state.title) return
  if (state.title === lastNotifiedTitle) return
  lastNotifiedTitle = state.title

  if (Notification.isSupported()) {
    const notification = new Notification({
      title: state.title,
      body: state.artist || 'YouTube Music',
      icon: state.thumbnail || undefined,
      silent: true
    })
    notification.show()
  }
}
