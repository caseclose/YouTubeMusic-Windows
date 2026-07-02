export interface TrackInfo {
  title: string
  artist: string
  album: string
  thumbnail: string
  duration: number
  position: number
  isPlaying: boolean
  videoId: string
}

export type PlayerAction = 'play' | 'pause' | 'playPause' | 'next' | 'previous' | 'like'

export interface AppSettings {
  closeToTray: boolean
  autoLaunch: boolean
  miniPlayerAlwaysOnTop: boolean
  showNotifications: boolean
  shortcuts: {
    toggleWindow: string
    toggleMiniPlayer: string
    like: string
  }
}

export interface WindowState {
  x?: number
  y?: number
  width: number
  height: number
  isMaximized: boolean
}

export const DEFAULT_SETTINGS: AppSettings = {
  closeToTray: true,
  autoLaunch: false,
  miniPlayerAlwaysOnTop: true,
  showNotifications: true,
  shortcuts: {
    toggleWindow: 'CommandOrControl+Shift+Y',
    toggleMiniPlayer: 'CommandOrControl+Shift+M',
    like: 'CommandOrControl+Shift+L'
  }
}

export const DEFAULT_WINDOW_STATE: WindowState = {
  width: 1280,
  height: 800,
  isMaximized: false
}

export const IPC_CHANNELS = {
  PLAYER_STATE: 'player:state',
  PLAYER_ACTION: 'player:action',
  PLAYER_GET_STATE: 'player:get-state',
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  WINDOW_SHOW: 'window:show',
  WINDOW_HIDE: 'window:hide',
  MINI_PLAYER_TOGGLE: 'mini-player:toggle',
  MINI_PLAYER_STATE: 'mini-player:state',
  BROWSER_LOGIN: 'auth:browser-login',
  APP_QUIT: 'app:quit'
} as const
