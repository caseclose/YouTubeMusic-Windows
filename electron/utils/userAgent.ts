import { homedir } from 'os'
import { join } from 'path'
import { existsSync } from 'fs'

export const CHROME_VERSION = '130.0.6723.152'

const USER_AGENTS = {
  windows: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_VERSION} Safari/537.36`,
  mac: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_VERSION} Safari/537.36`,
  linux: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_VERSION} Safari/537.36`
}

export const YTM_URL = 'https://music.youtube.com'
export const YTM_PARTITION = 'persist:ytmusic'

export const GOOGLE_LOGIN_URL =
  'https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&passive=true&continue=https%3A%2F%2Fmusic.youtube.com%2F&hl=zh-CN'

function getPlatform(): 'windows' | 'mac' | 'linux' {
  if (process.platform === 'darwin') return 'mac'
  if (process.platform === 'win32') return 'windows'
  return 'linux'
}

export function getChromeUserAgent(): string {
  return USER_AGENTS[getPlatform()]
}

export function getSecChUaHeaders(): Record<string, string> {
  const major = CHROME_VERSION.split('.')[0]
  return {
    'sec-ch-ua': `"Chromium";v="${major}", "Google Chrome";v="${major}", "Not?A_Brand";v="99"`,
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': process.platform === 'win32' ? '"Windows"' : process.platform === 'darwin' ? '"macOS"' : '"Linux"'
  }
}

export function getUserAgentMetadata() {
  const major = CHROME_VERSION.split('.')[0]
  return {
    brands: [
      { brand: 'Chromium', version: major },
      { brand: 'Google Chrome', version: major },
      { brand: 'Not?A_Brand', version: '99' }
    ],
    fullVersion: CHROME_VERSION,
    platform: process.platform === 'win32' ? 'Windows' : process.platform === 'darwin' ? 'macOS' : 'Linux',
    platformVersion: process.platform === 'win32' ? '10.0.0' : '14.0.0',
    architecture: 'x86',
    model: '',
    mobile: false
  }
}

export const NAVIGATOR_SPOOF_SCRIPT = `
(function () {
  if (window.__ytmUaSpoofed) return;
  window.__ytmUaSpoofed = true;
  const ua = ${JSON.stringify(getChromeUserAgent())};
  try {
    Object.defineProperty(navigator, 'userAgent', { get: () => ua, configurable: true });
    Object.defineProperty(navigator, 'appVersion', { get: () => ua.replace(/^Mozilla\\//, ''), configurable: true });
    Object.defineProperty(navigator, 'vendor', { get: () => 'Google Inc.', configurable: true });
    Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true });
    Object.defineProperty(navigator, 'platform', { get: () => ${JSON.stringify(process.platform === 'win32' ? 'Win32' : process.platform === 'darwin' ? 'MacIntel' : 'Linux x86_64')}, configurable: true });
    if (!window.chrome) {
      window.chrome = { runtime: {}, app: {}, csi: function () {}, loadTimes: function () {} };
    }
  } catch (_) {}
})();
`

export function getBrowserProfilePaths(): Array<{ name: string; path: string }> {
  const local = process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local')
  const candidates = [
    { name: 'Google Chrome', path: join(local, 'Google', 'Chrome', 'User Data') },
    { name: 'Microsoft Edge', path: join(local, 'Microsoft', 'Edge', 'User Data') },
    { name: 'Brave', path: join(local, 'BraveSoftware', 'Brave-Browser', 'User Data') }
  ]
  return candidates.filter((item) => existsSync(item.path))
}
