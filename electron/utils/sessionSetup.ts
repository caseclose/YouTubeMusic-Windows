import { app, session, shell, type BrowserWindow, type Session, type WebContents } from 'electron'
import {
  getChromeUserAgent,
  getSecChUaHeaders,
  NAVIGATOR_SPOOF_SCRIPT,
  YTM_PARTITION
} from './userAgent'

const ALLOWED_HOSTS = [
  'music.youtube.com',
  'www.youtube.com',
  'youtube.com',
  'm.youtube.com',
  'consent.youtube.com',
  'consent.google.com',
  'accounts.google.com',
  'accounts.youtube.com',
  'myaccount.google.com',
  'www.google.com',
  'google.com',
  'gstatic.com',
  'googleusercontent.com',
  'googleapis.com',
  'ggpht.com',
  'ytimg.com',
  'googlevideo.com'
]

export function applyGlobalUserAgent(): void {
  app.userAgentFallback = getChromeUserAgent()
}

export function buildOriginalElectronUserAgent(): string {
  const chrome = process.versions.chrome || '130.0.0.0'
  const electron = process.versions.electron || '33.0.0'
  return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chrome} Electron/${electron} Safari/537.36`
}

function getHostname(url: string): string | null {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

export function isGoogleAuthRequest(url: string): boolean {
  const host = getHostname(url)
  if (!host) return false
  return (
    host === 'accounts.google.com' ||
    host.endsWith('.accounts.google.com') ||
    host === 'accounts.youtube.com' ||
    host === 'myaccount.google.com'
  )
}

export function isYouTubeRequest(url: string): boolean {
  const host = getHostname(url)
  if (!host) return false
  return host.endsWith('youtube.com') || host.endsWith('googlevideo.com') || host.endsWith('ytimg.com')
}

export function isAllowedAuthUrl(url: string): boolean {
  if (!url || url === 'about:blank') return false
  const host = getHostname(url)
  if (!host) return false
  return ALLOWED_HOSTS.some((allowedHost) => host === allowedHost || host.endsWith(`.${allowedHost}`))
}

export function isLoginPopupUrl(url: string): boolean {
  if (!url || url === 'about:blank') return true
  return (
    isGoogleAuthRequest(url) ||
    url.includes('ServiceLogin') ||
    url.includes('accounts.google.com') ||
    url.includes('youtube.com/signin') ||
    url.includes('google.com/signin')
  )
}

export function configureYouTubeMusicSession(ses: Session): void {
  const chromeUa = getChromeUserAgent()
  const originalUserAgent = buildOriginalElectronUserAgent()
  ses.setUserAgent(chromeUa)

  ses.webRequest.onBeforeSendHeaders({ urls: ['<all_urls>'] }, (details, callback) => {
    const headers = { ...details.requestHeaders }

    const pageUrl = details.webContents?.getURL() ?? ''

    // Mirrors caseclose/YouTubeMusic-MacOS and th-ch/youtube-music:
    // after Google's "try again" path, accounts.google.com can accept the
    // original Electron UA while the app shell still presents as Chrome.
    if (pageUrl.startsWith('https://accounts.google.com') && details.url.startsWith('https://accounts.google.com')) {
      headers['User-Agent'] = originalUserAgent
      delete headers['sec-ch-ua']
      delete headers['Sec-CH-UA']
      delete headers['sec-ch-ua-mobile']
      delete headers['Sec-CH-UA-Mobile']
      delete headers['sec-ch-ua-platform']
      delete headers['Sec-CH-UA-Platform']
    } else {
      headers['User-Agent'] = chromeUa
      Object.assign(headers, getSecChUaHeaders())
    }

    callback({ requestHeaders: headers })
  })

  ses.webRequest.onHeadersReceived((details, callback) => {
    if (!isYouTubeRequest(details.url)) {
      callback({ responseHeaders: details.responseHeaders })
      return
    }

    const responseHeaders = { ...details.responseHeaders }
    delete responseHeaders['content-security-policy']
    delete responseHeaders['Content-Security-Policy']
    delete responseHeaders['content-security-policy-report-only']
    delete responseHeaders['Content-Security-Policy-Report-Only']

    callback({ responseHeaders })
  })
}

export function configureWindowUserAgent(window: BrowserWindow): void {
  const chromeUa = getChromeUserAgent()
  window.webContents.setUserAgent(chromeUa)

  const injectSpoof = (): void => {
    if (window.isDestroyed()) return
    window.webContents.executeJavaScript(NAVIGATOR_SPOOF_SCRIPT).catch(() => {})
  }

  window.webContents.on('dom-ready', injectSpoof)
  window.webContents.on('did-navigate', injectSpoof)
  window.webContents.on('did-navigate-in-page', injectSpoof)
}

export function setupBrowserWindowHooks(): void {
  app.on('browser-window-created', (_event, window) => {
    if (window.webContents.session.partition !== YTM_PARTITION) return
    configureWindowUserAgent(window)
  })
}

export function getYouTubeMusicSession(): Session {
  return session.fromPartition(YTM_PARTITION)
}

export function loadYouTubeMusicUrl(contents: WebContents, url: string): void {
  const chromeUa = getChromeUserAgent()
  contents.setUserAgent(chromeUa)
  contents.loadURL(url, { userAgent: chromeUa })
}

export function setupAuthWindow(authWindow: BrowserWindow, parent: BrowserWindow): void {
  configureWindowUserAgent(authWindow)

  const finishAuth = (targetUrl: string): void => {
    if (!targetUrl.includes('music.youtube.com')) return
    if (!parent.isDestroyed()) {
      loadYouTubeMusicUrl(parent.webContents, targetUrl)
      parent.show()
      parent.focus()
    }
    if (!authWindow.isDestroyed()) {
      authWindow.close()
    }
  }

  authWindow.webContents.on('will-redirect', (_event, targetUrl) => finishAuth(targetUrl))
  authWindow.webContents.on('did-navigate', (_event, targetUrl) => finishAuth(targetUrl))
}

export function setupWindowOpenHandler(parent: BrowserWindow): void {
  parent.webContents.setWindowOpenHandler(({ url }) => {
    if (isLoginPopupUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 500,
          height: 720,
          parent,
          modal: true,
          show: true,
          title: '登录 Google 账号',
          autoHideMenuBar: true,
          webPreferences: {
            partition: YTM_PARTITION,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
            webSecurity: true
          }
        }
      }
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url)
    }

    return { action: 'deny' }
  })

  parent.webContents.on('did-create-window', (childWindow, { url }) => {
    if (!isLoginPopupUrl(url) && url !== 'about:blank') return
    setupAuthWindow(childWindow, parent)
  })
}

export function setupNavigationGuards(window: BrowserWindow): void {
  window.webContents.on('will-navigate', (event, url) => {
    if (isAllowedAuthUrl(url)) return
    event.preventDefault()
    shell.openExternal(url)
  })
}
