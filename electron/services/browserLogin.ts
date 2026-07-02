import { dialog, shell, type BrowserWindow } from 'electron'
import ChromeCookies from 'chrome-cookies-secure'
import { copyFileSync, existsSync, mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { getYouTubeMusicSession } from '../utils/sessionSetup'
import { getBrowserProfilePaths, YTM_URL } from '../utils/userAgent'

interface PuppeteerCookie {
  name: string
  value: string
  expires: number
  domain: string
  path: string
  HttpOnly?: boolean
  Secure?: boolean
}

const COOKIE_URLS = [
  'https://music.youtube.com',
  'https://www.youtube.com',
  'https://accounts.google.com'
]

const AUTH_COOKIE_NAMES = new Set([
  'SID',
  'HSID',
  'SSID',
  'APISID',
  'SAPISID',
  '__Secure-1PSID',
  '__Secure-3PSID',
  '__Secure-1PAPISID',
  '__Secure-3PAPISID'
])

export function isGoogleAuthUrl(url: string): boolean {
  return (
    url.includes('accounts.google.com') ||
    url.includes('accounts.youtube.com') ||
    url.includes('myaccount.google.com') ||
    url.includes('ServiceLogin')
  )
}

function resolveCookiesDb(userDataDir: string): string | null {
  const candidates = [
    join(userDataDir, 'Default', 'Network', 'Cookies'),
    join(userDataDir, 'Default', 'Cookies')
  ]
  return candidates.find((path) => existsSync(path)) ?? null
}

function readableCookiesDb(sourcePath: string): string {
  try {
    const tempDir = mkdtempSync(join(tmpdir(), 'ytm-cookies-'))
    const tempPath = join(tempDir, 'Cookies')
    copyFileSync(sourcePath, tempPath)
    return tempPath
  } catch {
    return sourcePath
  }
}

async function readCookiesFromDb(cookiesDb: string): Promise<PuppeteerCookie[]> {
  const dbPath = readableCookiesDb(cookiesDb)
  const merged = new Map<string, PuppeteerCookie>()

  for (const url of COOKIE_URLS) {
    try {
      const cookies = (await ChromeCookies.getCookiesPromised(
        url,
        'puppeteer',
        dbPath
      )) as PuppeteerCookie[]
      for (const cookie of cookies) {
        merged.set(`${cookie.domain}|${cookie.name}|${cookie.path}`, cookie)
      }
    } catch {
      // try next url
    }
  }

  return [...merged.values()]
}

async function importCookiesFromProfile(userDataDir: string): Promise<number> {
  const cookiesDb = resolveCookiesDb(userDataDir)
  if (!cookiesDb) return 0

  const cookies = await readCookiesFromDb(cookiesDb)
  const ses = getYouTubeMusicSession()
  let imported = 0

  for (const cookie of cookies) {
    const host = cookie.domain.startsWith('.') ? cookie.domain.slice(1) : cookie.domain
    if (!host.includes('google') && !host.includes('youtube')) continue

    try {
      await ses.cookies.set({
        url: `${cookie.Secure ? 'https' : 'http'}://${host}${cookie.path}`,
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain,
        path: cookie.path,
        secure: !!cookie.Secure,
        httpOnly: !!cookie.HttpOnly,
        expirationDate: cookie.expires > 0 ? cookie.expires : undefined,
        sameSite: 'no_restriction'
      })
      imported++
    } catch {
      // skip invalid entries
    }
  }

  return imported
}

export async function isLoggedIn(): Promise<boolean> {
  const ses = getYouTubeMusicSession()
  const cookies = await ses.cookies.get({ domain: '.youtube.com' })
  return cookies.some((cookie) => AUTH_COOKIE_NAMES.has(cookie.name) && cookie.value.length > 0)
}

export async function syncCookiesFromSystemBrowser(): Promise<{ ok: boolean; message: string }> {
  const profiles = getBrowserProfilePaths()
  if (profiles.length === 0) {
    return {
      ok: false,
      message: '未找到 Chrome 或 Edge。请先安装并在其中登录 music.youtube.com。'
    }
  }

  let total = 0
  const errors: string[] = []

  for (const profile of profiles) {
    try {
      total += await importCookiesFromProfile(profile.path)
    } catch (error) {
      errors.push(`${profile.name}: ${error instanceof Error ? error.message : '读取失败'}`)
    }
  }

  if (total > 0) {
    return { ok: true, message: `已同步 ${total} 条 Cookie，正在刷新页面…` }
  }

  const hint =
    '请确认：\n' +
    '1. 已在 Chrome 或 Edge 打开 music.youtube.com 并完成登录\n' +
    '2. 同步前关闭该浏览器窗口（避免 Cookie 文件被锁定）\n' +
    '3. 再次点击「同步登录」'

  return {
    ok: false,
    message: errors.length > 0 ? `${errors.join('\n')}\n\n${hint}` : `未找到登录 Cookie。\n\n${hint}`
  }
}

export async function loginWithSystemBrowser(mainWindow: BrowserWindow | null): Promise<void> {
  await shell.openExternal(YTM_URL)

  const result = await dialog.showMessageBox(mainWindow ?? undefined, {
    type: 'info',
    title: '浏览器登录',
    message: '请在浏览器中登录 YouTube Music',
    detail:
      '1. 在打开的 Chrome/Edge 中点击右上角「登录」\n' +
      '2. 完成 Google 账号登录\n' +
      '3. 确认能看到你的歌单/音乐库\n' +
      '4. 关闭浏览器窗口\n' +
      '5. 回到此应用，点击「同步登录」',
    buttons: ['同步登录', '取消'],
    defaultId: 0,
    cancelId: 1,
    noLink: true
  })

  if (result.response !== 0) return

  const sync = await syncCookiesFromSystemBrowser()

  await dialog.showMessageBox(mainWindow ?? undefined, {
    type: sync.ok ? 'info' : 'warning',
    title: sync.ok ? '登录成功' : '同步失败',
    message: sync.message,
    buttons: ['确定']
  })

  if (sync.ok && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.reload()
  }
}

export async function promptBrowserLogin(mainWindow: BrowserWindow | null): Promise<void> {
  const result = await dialog.showMessageBox(mainWindow ?? undefined, {
    type: 'info',
    title: '登录 YouTube Music',
    message: '请使用浏览器登录（Google 不支持应用内登录）',
    detail: '点击「开始登录」将在 Chrome/Edge 中打开 YouTube Music，登录后同步到本应用。',
    buttons: ['开始登录', '取消'],
    defaultId: 0,
    cancelId: 1,
    noLink: true
  })

  if (result.response === 0) {
    await loginWithSystemBrowser(mainWindow)
  }
}

export function isGoogleLoginErrorPage(url: string, title: string): boolean {
  return (
    isGoogleAuthUrl(url) &&
    (title.includes('无法登录') ||
      title.includes("Couldn't sign you in") ||
      title.toLowerCase().includes('not be secure'))
  )
}
