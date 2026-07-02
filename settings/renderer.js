async function load() {
  const settings = await window.settingsApi.get()

  const closeToTray = document.getElementById('closeToTray')
  const autoLaunch = document.getElementById('autoLaunch')
  const showNotifications = document.getElementById('showNotifications')
  const miniPlayerAlwaysOnTop = document.getElementById('miniPlayerAlwaysOnTop')

  closeToTray.checked = settings.closeToTray
  autoLaunch.checked = settings.autoLaunch
  showNotifications.checked = settings.showNotifications
  miniPlayerAlwaysOnTop.checked = settings.miniPlayerAlwaysOnTop

  closeToTray.addEventListener('change', () => {
    window.settingsApi.set({ closeToTray: closeToTray.checked })
  })
  autoLaunch.addEventListener('change', () => {
    window.settingsApi.set({ autoLaunch: autoLaunch.checked })
  })
  showNotifications.addEventListener('change', () => {
    window.settingsApi.set({ showNotifications: showNotifications.checked })
  })
  miniPlayerAlwaysOnTop.addEventListener('change', () => {
    window.settingsApi.set({ miniPlayerAlwaysOnTop: miniPlayerAlwaysOnTop.checked })
  })

  document.getElementById('browserLogin').addEventListener('click', () => {
    window.settingsApi.browserLogin()
  })
}

load()
