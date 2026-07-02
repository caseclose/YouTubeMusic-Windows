import Store from 'electron-store'
import type { AppSettings, WindowState } from '../types'
import { DEFAULT_SETTINGS, DEFAULT_WINDOW_STATE } from '../types'

interface StoreSchema {
  settings: AppSettings
  mainWindow: WindowState
  miniPlayer: { x?: number; y?: number; visible: boolean }
}

export const store = new Store<StoreSchema>({
  defaults: {
    settings: DEFAULT_SETTINGS,
    mainWindow: DEFAULT_WINDOW_STATE,
    miniPlayer: { visible: false }
  }
})

export function getSettings(): AppSettings {
  return store.get('settings')
}

export function setSettings(settings: Partial<AppSettings>): AppSettings {
  const current = getSettings()
  const updated = { ...current, ...settings }
  if (settings.shortcuts) {
    updated.shortcuts = { ...current.shortcuts, ...settings.shortcuts }
  }
  store.set('settings', updated)
  return updated
}

export function getMainWindowState(): WindowState {
  return store.get('mainWindow')
}

export function setMainWindowState(state: WindowState): void {
  store.set('mainWindow', state)
}

export function getMiniPlayerState(): { x?: number; y?: number; visible: boolean } {
  return store.get('miniPlayer')
}

export function setMiniPlayerState(state: Partial<{ x?: number; y?: number; visible: boolean }>): void {
  const current = getMiniPlayerState()
  store.set('miniPlayer', { ...current, ...state })
}
