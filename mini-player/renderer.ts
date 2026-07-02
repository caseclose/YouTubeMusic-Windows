interface TrackInfo {
  title: string
  artist: string
  thumbnail: string
  duration: number
  position: number
  isPlaying: boolean
}

declare global {
  interface Window {
    miniPlayer: {
      onState: (callback: (state: TrackInfo) => void) => void
      sendAction: (action: string) => void
      showMain: () => void
    }
  }
}

const titleEl = document.getElementById('title')!
const artistEl = document.getElementById('artist')!
const coverEl = document.getElementById('cover') as HTMLImageElement
const progressEl = document.getElementById('progress')!
const playPauseBtn = document.getElementById('playPause')!

document.getElementById('prev')!.addEventListener('click', () => {
  window.miniPlayer.sendAction('previous')
})
document.getElementById('next')!.addEventListener('click', () => {
  window.miniPlayer.sendAction('next')
})
playPauseBtn.addEventListener('click', () => {
  window.miniPlayer.sendAction('playPause')
})

document.querySelector('.info')!.addEventListener('dblclick', () => {
  window.miniPlayer.showMain()
})

window.miniPlayer.onState((state: TrackInfo) => {
  titleEl.textContent = state.title || '未在播放'
  artistEl.textContent = state.artist || ''
  if (state.thumbnail) {
    coverEl.src = state.thumbnail
    coverEl.style.display = 'block'
  }
  const pct = state.duration > 0 ? (state.position / state.duration) * 100 : 0
  progressEl.style.width = `${Math.min(100, pct)}%`
  playPauseBtn.textContent = state.isPlaying ? '⏸' : '▶'
})
