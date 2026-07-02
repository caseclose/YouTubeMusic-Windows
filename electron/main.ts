import {
  app,
  BrowserWindow,
  ipcMain
} from 'electron'
import { join } from 'path'
import { YTM_URL, YTM_PARTITION } from './utils/userAgent'
import {
  applyGlobalUserAgent,
  configureWindowUserAgent,
  configureYouTubeMusicSession,
  getYouTubeMusicSession,
  loadYouTubeMusicUrl,
  setupNavigationGuards,
  setupBrowserWindowHooks,
  setupWindowOpenHandler
} from './utils/sessionSetup'
import { applyWindowState, trackWindowState } from './utils/windowState'
import { getMiniPlayerState, getSettings } from './utils/store'
import { applyAutoLaunch } from './services/autoLaunch'
import { PlayerBridge } from './ipc/player'
import { MediaControlService } from './services/media'
import { ShortcutService } from './services/shortcuts'
import { TrayService } from './services/tray'
import { MiniPlayerService } from './services/miniPlayer'
import { setupSettingsIpc, maybeShowNotification } from './ipc/settings'
import { openSettingsWindow } from './services/settingsWindow'
import {
  isGoogleLoginErrorPage,
  loginWithSystemBrowser
} from './services/browserLogin'
import { IPC_CHANNELS } from './types'
import type { PlayerAction } from './types'

applyGlobalUserAgent()
app.commandLine.appendSwitch('disable-features', 'MediaSessionService')
app.commandLine.appendSwitch('disable-blink-features', 'AutomationControlled')

let mainWindow: BrowserWindow | null = null
let isQuitting = false

const playerBridge = new PlayerBridge()
const mediaService = new MediaControlService()
const shortcutService = new ShortcutService()
const trayService = new TrayService()
const miniPlayerService = new MiniPlayerService()

function sendPlayerAction(action: PlayerAction): void {
  playerBridge.sendAction(action)
}

function showMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function hideMainWindow(): void {
  mainWindow?.hide()
}

function toggleMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.isVisible()) hideMainWindow()
  else showMainWindow()
}

function createMainWindow(): void {
  const settings = getSettings()
  const ses = getYouTubeMusicSession()
  configureYouTubeMusicSession(ses)

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    title: 'YouTube Music',
    icon: join(__dirname, '../../assets/icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      partition: YTM_PARTITION,
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true
    }
  })

  applyWindowState(mainWindow)
  trackWindowState(mainWindow)
  configureWindowUserAgent(mainWindow)
  setupWindowOpenHandler(mainWindow)
  setupNavigationGuards(mainWindow)

  mainWindow.webContents.on('page-title-updated', (_event, title) => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    if (isGoogleLoginErrorPage(mainWindow.webContents.getURL(), title)) {
      mainWindow.webContents.once('did-finish-load', () => {
        // Keep the user on Google's retry screen: this is where the UA swap from
        // caseclose/YouTubeMusic-MacOS tends to take effect.
      })
    }
  })

  loadYouTubeMusicUrl(mainWindow.webContents, YTM_URL)

  mainWindow.once('ready-to-show', () => {
    const startHidden = process.argv.includes('--hidden')
    if (!startHidden) {
      mainWindow?.show()
    }
  })

  mainWindow.on('close', (event) => {
    if (!isQuitting && settings.closeToTray) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })

  playerBridge.setMainWindow(mainWindow)
  mediaService.setMainWindow(mainWindow)
  shortcutService.setMainWindow(mainWindow)
  trayService.setMainWindow(mainWindow)
  miniPlayerService.setMainWindow(mainWindow)

  playerBridge.onStateChanged((state) => {
    mediaService.updateTrack(state)
    trayService.updateState(state)
    miniPlayerService.updateState(state)
    maybeShowNotification(state)
  })

  mediaService.onMediaAction(sendPlayerAction)
  shortcutService.onMediaAction(sendPlayerAction)
  miniPlayerService.onMediaAction(sendPlayerAction)
  trayService.onMediaAction(sendPlayerAction)

  shortcutService.setToggleWindowHandler(toggleMainWindow)
  shortcutService.setToggleMiniPlayerHandler(() => miniPlayerService.toggle())
  trayService.onShow(showMainWindow)
  trayService.onMiniPlayerToggle(() => miniPlayerService.toggle())
  trayService.onAppQuit(() => {
    isQuitting = true
    app.quit()
  })
  trayService.onSettings(() => openSettingsWindow())
  trayService.onBrowserLogin(() => void loginWithSystemBrowser(mainWindow))
}

setupBrowserWindowHooks()

app.whenReady().then(() => {
  trayService.create()
  setupSettingsIpc(shortcutService)
  ipcMain.handle(IPC_CHANNELS.BROWSER_LOGIN, async () => {
    await loginWithSystemBrowser(mainWindow)
  })
  applyAutoLaunch()
  createMainWindow()
  shortcutService.register()

  if (getMiniPlayerState().visible) {
    miniPlayerService.show()
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    } else {
      showMainWindow()
    }
  })
})

app.on('before-quit', () => {
  isQuitting = true
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !getSettings().closeToTray) {
    app.quit()
  }
})

app.on('will-quit', () => {
  shortcutService.destroy()
  mediaService.destroy()
  trayService.destroy()
  miniPlayerService.destroy()
  playerBridge.destroy()
})
