import { BrowserWindow } from 'electron'
import type { WindowState } from '../types'
import { getMainWindowState, setMainWindowState } from './store'

export function applyWindowState(window: BrowserWindow, state?: WindowState): void {
  const saved = state ?? getMainWindowState()
  if (saved.x !== undefined && saved.y !== undefined) {
    window.setBounds({
      x: saved.x,
      y: saved.y,
      width: saved.width,
      height: saved.height
    })
  } else {
    window.setSize(saved.width, saved.height)
    window.center()
  }
  if (saved.isMaximized) {
    window.maximize()
  }
}

export function trackWindowState(window: BrowserWindow): void {
  const save = (): void => {
    if (window.isDestroyed()) return
    const bounds = window.getBounds()
    setMainWindowState({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      isMaximized: window.isMaximized()
    })
  }

  window.on('resize', save)
  window.on('move', save)
  window.on('maximize', save)
  window.on('unmaximize', save)
}
