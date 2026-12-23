const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const reveals = document.querySelectorAll('.reveal');
const featuredPreview = document.querySelector('[data-featured-preview]');
const featuredStatus = document.querySelector('[data-featured-status]');

if (featuredPreview) {
  const actions = document.querySelector('[data-featured-actions]');
  const mute = actions.querySelector('[data-featured-mute]');
  const stop = actions.querySelector('[data-featured-stop]');

  actions.hidden = false;
  const updateControls = () => {
    const playing = !featuredPreview.paused && !featuredPreview.ended;
    mute.textContent = playing && !featuredPreview.muted ? 'Mute' : 'Sound on';
    stop.disabled = !playing && (featuredPreview.currentTime === 0 || featuredPreview.ended);
  };

  mute.addEventListener('click', async () => {
    if (!featuredPreview.paused && !featuredPreview.ended) {
      featuredPreview.muted = !featuredPreview.muted;
      return;
    }

    featuredPreview.muted = false;
    try {
      await featuredPreview.play();
    } catch (error) {
      if (error.name !== 'AbortError') {
        featuredStatus.textContent = 'Background music could not start.';
      }
    }
  });
  stop.addEventListener('click', () => {
    featuredPreview.pause();
    featuredPreview.currentTime = 0;
    featuredStatus.textContent = 'Music stopped.';
    updateControls();
  });
  updateControls();
  for (const event of ['play', 'pause', 'ended', 'volumechange']) {
    featuredPreview.addEventListener(event, updateControls);
  }
  featuredPreview.addEventListener('playing', () => { featuredStatus.textContent = ''; });
  featuredPreview.addEventListener('error', () => {
    featuredStatus.textContent = 'The preview could not load. Try the singles page.';
  });
}

if (reducedMotion.matches || !('IntersectionObserver' in window)) {
  reveals.forEach((element) => element.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver((entries, revealObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  reveals.forEach((element) => observer.observe(element));
}

const progress = document.querySelector('.progress');
let frame = 0;
const renderProgress = () => {
  frame = 0;
  const range = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  progress.style.transform = `scaleX(${Math.min(window.scrollY / range, 1)})`;
};

window.addEventListener('scroll', () => {
  if (!frame) frame = requestAnimationFrame(renderProgress);
}, { passive: true });
renderProgress();

const previewPlayer = document.querySelector('[data-preview-player]');

if (previewPlayer) {
  const previewAudio = new Audio();
  const previewButtons = [...previewPlayer.querySelectorAll('[data-preview]')];
  const playerStatus = document.querySelector('[data-player-status]');
  previewAudio.preload = 'none';
  let activeButton = null;
  let playRequest = 0;
  const side = document.querySelector('[data-side-player]');
  const syncSide = () => {
    if (!side) return;
    const button = activeButton || previewButtons[0];
    side.textContent = previewAudio.paused ? '▶ Play' : 'Ⅱ Pause';
    side.setAttribute('aria-label', side.textContent.slice(2) + ' ' + button.dataset.title);
  };
  side?.addEventListener('click', () => (activeButton || previewButtons[0]).click());
  for (const event of ['playing', 'pause', 'ended', 'error']) {
    previewAudio.addEventListener(event, syncSide);
  }

  const resetButton = (button) => {
    if (!button) return;
    button.classList.remove('is-playing');
    button.querySelector('[data-play-label]').textContent = 'Play';
    button.querySelector('.track-play-icon').textContent = '▶';
    button.setAttribute('aria-label', `Play ${button.dataset.title} preview`);
    button.setAttribute('aria-pressed', 'false');
    button.closest('[data-track]').querySelector('[data-progress]').style.transform = 'scaleX(0)';
  };

  const setPlayingButton = (button) => {
    button.classList.add('is-playing');
    button.querySelector('[data-play-label]').textContent = 'Pause';
    button.querySelector('.track-play-icon').textContent = 'Ⅱ';
    button.setAttribute('aria-label', `Pause ${button.dataset.title} preview`);
    button.setAttribute('aria-pressed', 'true');
  };

  previewButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const request = ++playRequest;
      if (playerStatus) playerStatus.textContent = '';
      if (activeButton === button && !previewAudio.paused) {
        previewAudio.pause();
        button.classList.remove('is-playing');
        button.querySelector('[data-play-label]').textContent = 'Resume';
        button.querySelector('.track-play-icon').textContent = '▶';
        button.setAttribute('aria-label', `Resume ${button.dataset.title} preview`);
        button.setAttribute('aria-pressed', 'false');
        return;
      }

      if (activeButton !== button) {
        resetButton(activeButton);
        previewAudio.pause();
        previewAudio.src = button.dataset.preview;
        activeButton = button;
      }
      button.querySelector('[data-play-label]').textContent = 'Loading';

      try {
        await previewAudio.play();
        if (request !== playRequest) return;
        setPlayingButton(button);
      } catch (error) {
        if (request !== playRequest) return;
        resetButton(button);
        activeButton = null;
        syncSide();
        if (error.name === 'NotAllowedError') return;
        if (playerStatus) playerStatus.textContent = 'This preview could not load. Please try again.';
      }
    });
  });

  previewAudio.addEventListener('timeupdate', () => {
    if (!activeButton || !previewAudio.duration) return;
    const progress = Math.min(previewAudio.currentTime / previewAudio.duration, 1);
    activeButton.closest('[data-track]').querySelector('[data-progress]').style.transform = `scaleX(${progress})`;
  });

  previewAudio.addEventListener('ended', () => {
    resetButton(activeButton);
    activeButton = null;
  });
  previewAudio.addEventListener('error', () => {
    if (!activeButton) return;
    ++playRequest;
    resetButton(activeButton);
    activeButton = null;
    if (playerStatus) playerStatus.textContent = 'This preview could not load. Please try again.';
  });

  if (side && previewButtons.length) {
    side.hidden = false;
    syncSide();
    if (!location.hash || location.hash === '#tracklist') previewButtons[0].click();
  }
}
