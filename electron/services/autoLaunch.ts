import { app } from 'electron'
import { getSettings, setSettings } from '../utils/store'

export function applyAutoLaunch(): void {
  const enabled = getSettings().autoLaunch
  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: process.execPath,
    args: process.platform === 'win32' ? ['--hidden'] : []
  })
}

export function setAutoLaunch(enabled: boolean): void {
  setSettings({ autoLaunch: enabled })
  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: process.execPath,
    args: process.platform === 'win32' ? ['--hidden'] : []
  })
}

export function isAutoLaunchEnabled(): boolean {
  return app.getLoginItemSettings().openAtLogin
}
