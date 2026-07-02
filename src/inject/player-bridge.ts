export const PLAYER_BRIDGE_SCRIPT = `
(function () {
  if (window.__ytmBridge) return;
  window.__ytmBridge = true;

  const POLL_INTERVAL = 1000;

  function getVideo() {
    return document.querySelector('video');
  }

  function clickButton(selectors) {
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el && !el.disabled) {
        el.click();
        return true;
      }
    }
    return false;
  }

  function getMetadata() {
    const meta = navigator.mediaSession?.metadata;
    const video = getVideo();
    let title = meta?.title || '';
    let artist = meta?.artist || '';
    let album = meta?.album || '';
    let thumbnail = '';

    if (meta?.artwork?.length) {
      thumbnail = meta.artwork[meta.artwork.length - 1].src;
    }

    if (!title) {
      const titleEl = document.querySelector('.title.ytmusic-player-bar');
      if (titleEl) title = titleEl.textContent?.trim() || '';
    }
    if (!artist) {
      const artistEl = document.querySelector('.byline.ytmusic-player-bar a');
      if (artistEl) artist = artistEl.textContent?.trim() || '';
    }
    if (!thumbnail) {
      const img = document.querySelector('#song-image img, .image.ytmusic-player-bar img');
      if (img) thumbnail = img.src || '';
    }

    const isPlaying = video ? !video.paused && !video.ended : false;
    const duration = video?.duration && isFinite(video.duration) ? video.duration : 0;
    const position = video?.currentTime && isFinite(video.currentTime) ? video.currentTime : 0;

    let videoId = '';
    const url = location.href;
    const match = url.match(/[?&]v=([^&]+)/);
    if (match) videoId = match[1];

    return { title, artist, album, thumbnail, duration, position, isPlaying, videoId };
  }

  function play() {
    const video = getVideo();
    if (video) return video.play().catch(() => {});
    clickButton(['.play-pause-button']);
  }

  function pause() {
    const video = getVideo();
    if (video) { video.pause(); return; }
    clickButton(['.play-pause-button']);
  }

  function playPause() {
    const video = getVideo();
    if (video) {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
      return;
    }
    clickButton(['.play-pause-button']);
  }

  function next() {
    clickButton([
      '.next-button',
      'tp-yt-paper-icon-button.next-button',
      'button[aria-label="Next song"]',
      'button[aria-label="下一首"]'
    ]);
  }

  function previous() {
    clickButton([
      '.previous-button',
      'tp-yt-paper-icon-button.previous-button',
      'button[aria-label="Previous song"]',
      'button[aria-label="上一首"]'
    ]);
  }

  function like() {
    clickButton([
      'ytmusic-like-button-renderer button',
      'button[aria-label="Like"]',
      'button[aria-label="喜欢"]'
    ]);
  }

  window.__ytmPlayer = {
    getState: getMetadata,
    play,
    pause,
    playPause,
    next,
    previous,
    like
  };

  function notifyState() {
    if (window.ytmDesktop?.sendPlayerState) {
      window.ytmDesktop.sendPlayerState(getMetadata());
    }
  }

  const video = getVideo();
  if (video) {
    ['play', 'pause', 'timeupdate', 'loadedmetadata'].forEach((evt) => {
      video.addEventListener(evt, notifyState);
    });
  }

  document.addEventListener('play', notifyState, true);
  document.addEventListener('pause', notifyState, true);

  let lastJson = '';
  setInterval(() => {
    const state = getMetadata();
    const json = JSON.stringify(state);
    if (json !== lastJson) {
      lastJson = json;
      notifyState();
    }
  }, POLL_INTERVAL);

  notifyState();
})();
`
