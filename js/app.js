  const container = document.getElementById('episodesContainer');
  const audioPlayer = document.getElementById('audioPlayer');
  const currentTrackSpan = document.getElementById('currentTrackTitle');
  const progressFill = document.getElementById('progressFill');
  const progressBarContainer = document.getElementById('progressBarContainer');
  const currentTimeDisplay = document.getElementById('currentTimeDisplay');
  const durationDisplay = document.getElementById('durationDisplay');
  const currentTimeDisplayExpanded = document.getElementById('currentTimeDisplayExpanded');
  const remainingTimeDisplayExpanded = document.getElementById('remainingTimeDisplayExpanded');
  const durationDisplayExpanded = document.getElementById('durationDisplayExpanded');
  const playerMessageDiv = document.getElementById('playerMessage');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const playPauseIcon = playPauseBtn.querySelector('.material-icons');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeFill = document.getElementById('volumeFill');
  const muteBtn = document.getElementById('muteBtn');
  const speedSelect = document.getElementById('speedSelect');
  const seekGroup = document.getElementById('seekGroup');
  const playerToggle = document.getElementById('playerToggle');
  const playerBar = document.getElementById('playerBar');
  const playerExpanded = document.getElementById('playerExpandedContent');

  const { CATEGORY_RULES, getCategoryInfo } = window.CategoryRules;

  let allEpisodes = [];
  let currentCategory = "ALL";
  let currentFilteredEpisodes = [];
  let searchQuery = "";
  let currentPlayingIndex = -1;
  let lastSaveTime = 0;

  const STORAGE_PLAYER = 'podcastPlayerState';
  const STORAGE_CATEGORY = 'podcastSelectedCategory';
  const STORAGE_VOLUME = 'podcastVolume';
  const STORAGE_SPEED = 'podcastSpeed';
  const STORAGE_EXPANDED = 'playerBarExpanded';

  // localStorage throws in private mode / disabled-storage contexts; all access goes through these.
  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* storage unavailable — playback still works, state just won't persist */
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }

  function clampPlaybackRate(rate) {
    // Browsers reject out-of-range playbackRate values; keep within spec bounds.
    return Math.min(16, Math.max(0.0625, rate));
  }

  function toAbsoluteUrl(relative) {
    if (!relative) return '';
    try {
      return new URL(relative, window.location.href).href;
    } catch {
      return relative;
    }
  }

  function formatDurationSec(seconds) {
    if (Number.isNaN(seconds) || seconds === Infinity) return "—";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  function formatRemainingSec(current, duration) {
    if (!duration || Number.isNaN(duration)) return "-0:00";
    const remaining = duration - current;
    const mins = Math.floor(Math.abs(remaining) / 60);
    const secs = Math.floor(Math.abs(remaining) % 60);
    return `${remaining < 0 ? '+' : '-'}${mins}:${secs.toString().padStart(2, '0')}`;
  }

  function formatDurationString(secStr) {
    const sec = parseInt(secStr, 10);
    if (Number.isNaN(sec)) return "—";
    return formatDurationSec(sec);
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch { return ""; }
  }

  function buildCategories(episodes) {
    const cats = new Set();
    cats.add("ALL");
    for (const ep of episodes) cats.add(getCategoryInfo(ep.title).name);
    return Array.from(cats);
  }

  function savePlayerStateNow() {
    if (!audioPlayer.src || audioPlayer.src === '') return;
    const state = {
      url: audioPlayer.src,
      title: currentTrackSpan.textContent === '—' ? '' : currentTrackSpan.textContent,
      currentTime: audioPlayer.currentTime || 0,
      isPlaying: !audioPlayer.paused && !audioPlayer.ended
    };
    storageSet(STORAGE_PLAYER, JSON.stringify(state));
  }

  function throttleSave() {
    const now = Date.now();
    if (now - lastSaveTime > 1000) {
      savePlayerStateNow();
      lastSaveTime = now;
    }
  }

  function clearStoredPlayerState() {
    storageRemove(STORAGE_PLAYER);
  }

  function saveSelectedCategory(category) {
    storageSet(STORAGE_CATEGORY, category);
  }

  function getSavedCategory() {
    return storageGet(STORAGE_CATEGORY) || "ALL";
  }

  function saveVolume(volume) {
    storageSet(STORAGE_VOLUME, String(volume));
  }

  function getSavedVolume() {
    const vol = parseFloat(storageGet(STORAGE_VOLUME));
    // Out-of-range or corrupt values (e.g. "abc" -> NaN) would throw on assignment; clamp to [0, 1].
    if (!Number.isFinite(vol)) return 1;
    return Math.min(1, Math.max(0, vol));
  }

  function updateTimeAndProgress() {
    if (!audioPlayer.duration || Number.isNaN(audioPlayer.duration)) {
      durationDisplay.textContent = "--:--";
      if (durationDisplayExpanded) durationDisplayExpanded.textContent = "--:--";
      if (remainingTimeDisplayExpanded) remainingTimeDisplayExpanded.textContent = "--:--";
      progressFill.style.width = "0%";
      progressBarContainer.setAttribute('aria-valuenow', 0);
      progressBarContainer.classList.add('no-audio');
      return;
    }
    progressBarContainer.classList.remove('no-audio');
    const current = audioPlayer.currentTime;
    const duration = audioPlayer.duration;
    currentTimeDisplay.textContent = formatDurationSec(current);
    durationDisplay.textContent = formatDurationSec(duration);
    if (currentTimeDisplayExpanded) currentTimeDisplayExpanded.textContent = formatDurationSec(current);
    if (remainingTimeDisplayExpanded) remainingTimeDisplayExpanded.textContent = formatRemainingSec(current, duration);
    if (durationDisplayExpanded) durationDisplayExpanded.textContent = formatDurationSec(duration);
    const percent = (current / duration) * 100;
    progressFill.style.width = `${percent}%`;
    progressBarContainer.setAttribute('aria-valuenow', Math.floor(percent));
    progressBarContainer.setAttribute('aria-valuetext', `${formatDurationSec(current)} of ${formatDurationSec(duration)}`);
  }

  let messageTimeout;
  function setPlayerMessage(msg, isError = false) {
    if (messageTimeout) clearTimeout(messageTimeout);
    playerMessageDiv.textContent = msg;
    playerMessageDiv.classList.toggle('error', isError);
    messageTimeout = setTimeout(() => {
      playerMessageDiv.textContent = '';
    }, 3000);
  }

  function setLoadingState(loading) {
    let playButton = null;
    for (const btn of document.querySelectorAll('.play-button')) {
      if (btn.getAttribute('data-url') === audioPlayer.src) playButton = btn;
    }
    if (playButton) {
      if (loading) {
        playButton.classList.add('loading');
        const icon = playButton.querySelector('.material-icons');
        if (icon) icon.textContent = 'autorenew';
      } else {
        playButton.classList.remove('loading');
        highlightPlayingCard();
      }
    }
  }

  function updateFilteredEpisodes() {
    let base;
    if (currentCategory === "ALL") {
      base = [...allEpisodes];
    } else {
      base = allEpisodes.filter(ep => getCategoryInfo(ep.title).name === currentCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      base = base.filter(ep => (ep.title || '').toLowerCase().includes(q));
    }
    currentFilteredEpisodes = base;
  }

  function updateCurrentPlayingIndex() {
    if (!audioPlayer.src || audioPlayer.src === '') {
      currentPlayingIndex = -1;
      return;
    }
    const index = currentFilteredEpisodes.findIndex(ep => ep.audio_url_abs === audioPlayer.src);
    currentPlayingIndex = index;
  }

  function playEpisode(url, title, artworkUrl = '') {
    if (!/^https?:/i.test(url)) {
      setPlayerMessage("Cannot play this episode — invalid source", true);
      setLoadingState(false);
      return;
    }
    if (audioPlayer.src === url && !audioPlayer.paused) return;
    clearStoredPlayerState();
    audioPlayer.src = url;
    audioPlayer.load();
    setLoadingState(true);
    audioPlayer.play().catch(err => {
      console.warn("Play error", err);
      setPlayerMessage("Cannot play this episode — check your connection", true);
      setLoadingState(false);
    });
    currentTrackSpan.textContent = title;
    // Update track artwork
    const trackArtwork = document.querySelector('.track-artwork');
    if (trackArtwork) {
      trackArtwork.textContent = '';
      if (artworkUrl && /^https:\/\//i.test(artworkUrl) && !/["'()\\]/.test(artworkUrl)) {
        trackArtwork.style.backgroundImage = `url("${artworkUrl}")`;
        trackArtwork.style.backgroundSize = 'cover';
        trackArtwork.style.backgroundPosition = 'center';
      } else {
        trackArtwork.style.backgroundImage = '';
        const icon = document.createElement('span');
        icon.className = 'material-icons';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = 'music_note';
        trackArtwork.appendChild(icon);
      }
    }
    setPlayerMessage("Loading episode…", false);
    updateCurrentPlayingIndex();
    highlightPlayingCard();
    savePlayerStateNow();
    updatePlayPauseIcon();
    audioPlayer.addEventListener('canplaythrough', () => setLoadingState(false), { once: true });
    audioPlayer.addEventListener('error', () => setLoadingState(false), { once: true });
  }

  function togglePlayPause() {
    if (!audioPlayer.src || audioPlayer.src === '') return;
    if (audioPlayer.paused) {
      audioPlayer.play().catch(() => setPlayerMessage("Playback failed — try again", true));
    } else {
      audioPlayer.pause();
    }
    updatePlayPauseIcon();
    savePlayerStateNow();
  }

  function updatePlayPauseIcon() {
    const hasSrc = !!(audioPlayer.src && audioPlayer.src !== '');
    playPauseIcon.textContent = !hasSrc || audioPlayer.paused ? 'play_arrow' : 'pause';
    // Drives the spinning hero cover on index.html.
    document.body.classList.toggle('playing', hasSrc && !audioPlayer.paused);
  }

  function playPrevious() {
    if (currentFilteredEpisodes.length === 0) return;
    if (currentPlayingIndex === -1) {
      const ep = currentFilteredEpisodes[0];
      if (ep) playEpisode(ep.audio_url_abs, ep.title);
      return;
    }
    let newIndex = currentPlayingIndex - 1;
    if (newIndex < 0) newIndex = currentFilteredEpisodes.length - 1;
    const ep = currentFilteredEpisodes[newIndex];
    if (ep) playEpisode(ep.audio_url_abs, ep.title);
  }

  function playNext() {
    if (currentFilteredEpisodes.length === 0) return;
    if (currentPlayingIndex === -1) {
      const ep = currentFilteredEpisodes[0];
      if (ep) playEpisode(ep.audio_url_abs, ep.title);
      return;
    }
    let newIndex = currentPlayingIndex + 1;
    if (newIndex >= currentFilteredEpisodes.length) newIndex = 0;
    const ep = currentFilteredEpisodes[newIndex];
    if (ep) {
      playEpisode(ep.audio_url_abs, ep.title);
    }
  }

  function highlightPlayingCard() {
    const currentUrl = audioPlayer.src;
    const isPlaying = currentUrl !== '' && !audioPlayer.paused;
    for (const card of document.querySelectorAll('.episode-card')) {
      const btn = card.querySelector('.play-button');
      if (btn && btn.getAttribute('data-url') === currentUrl && currentUrl !== '') {
        card.classList.add('current-playing');
        const icon = btn.querySelector('.material-icons');
        if (icon && !btn.classList.contains('loading')) icon.textContent = isPlaying ? 'pause_circle' : 'play_circle';
      } else {
        card.classList.remove('current-playing');
        const icon = btn && btn.querySelector('.material-icons');
        if (icon) icon.textContent = 'play_circle';
      }
    }
  }

  function renderCategories(categories, activeCat) {
    const categoryBarWide = document.getElementById('categoryBarWide');
    const categoryBarNarrow = document.getElementById('categoryBarNarrow');
    
    // Wide: buttons
    categoryBarWide.replaceChildren();
    for (const cat of categories) {
      const btn = document.createElement('button');
      btn.classList.add('cat-btn');
      btn.setAttribute('aria-label', `Filter episodes by category ${cat}`);
      let icon = 'category';
      const label = cat;
      if (cat === 'ALL') {
        icon = 'apps';
      } else {
        for (const rule of CATEGORY_RULES) {
          if (rule.category === cat) {
            icon = rule.icon;
            break;
          }
        }
      }
      const iconSpan = document.createElement('span');
      iconSpan.className = 'material-icons';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = icon;
      btn.append(iconSpan, document.createTextNode(` ${label}`));
      if (cat === activeCat) {
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.setAttribute('aria-pressed', 'false');
      }
      btn.addEventListener('click', () => {
        currentCategory = cat;
        saveSelectedCategory(currentCategory);
        updateFilteredEpisodes();
        renderCategories(categories, currentCategory);
        renderEpisodes();
        updateCurrentPlayingIndex();
        highlightPlayingCard();
      });
      categoryBarWide.appendChild(btn);
    }
    
    // Narrow: select
    categoryBarNarrow.replaceChildren();
    for (const cat of categories) {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat === 'ALL' ? 'All episodes' : cat;
      opt.selected = cat === activeCat;
      categoryBarNarrow.appendChild(opt);
    }
    
    categoryBarNarrow.onchange = (e) => {
      currentCategory = e.target.value;
      saveSelectedCategory(currentCategory);
      updateFilteredEpisodes();
      renderCategories(categories, currentCategory);
      renderEpisodes();
      updateCurrentPlayingIndex();
      highlightPlayingCard();
    };
  }

  // Screen-reader-only announcement of the current result count (see #resultsStatus).
  const resultsStatus = document.getElementById('resultsStatus');
  function announceResults(count, total) {
    if (!resultsStatus) return;
    resultsStatus.textContent = `Showing ${count} of ${total} episodes`;
  }

  function renderEpisodes() {
    updateFilteredEpisodes();
    const filtered = currentFilteredEpisodes;
    announceResults(filtered.length, allEpisodes.length);
    container.replaceChildren();
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'no-results';
      const icon = document.createElement('span');
      icon.className = 'material-icons';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = 'search_off';
      const text = document.createElement('span');
      text.textContent = searchQuery.trim()
        ? `No episodes match “${searchQuery.trim()}”`
        : 'No episodes in this segment yet';
      empty.append(icon, text);
      container.appendChild(empty);
      return;
    }
    for (const ep of filtered) {
      const card = document.createElement('div');
      card.className = 'episode-card';
      const catInfo = getCategoryInfo(ep.title);
      const durationFmt = formatDurationString(ep.duration);
      const dateFmt = formatDate(ep.pub_date);
      const isCurrentPlaying = (audioPlayer.src === ep.audio_url_abs);
      if (isCurrentPlaying) card.classList.add('current-playing');
      const badge = document.createElement('div');
      badge.className = 'category-badge';
      const iconSpan = document.createElement('span');
      iconSpan.className = 'material-icons';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = catInfo.icon;
      badge.append(iconSpan, document.createTextNode(` ${catInfo.name}`));

      const titleEl = document.createElement('div');
      titleEl.className = 'episode-title';
      titleEl.textContent = ep.title;

      const meta = document.createElement('div');
      meta.className = 'episode-meta';
      const dateItem = document.createElement('span');
      dateItem.className = 'meta-item';
      const dateIcon = document.createElement('span');
      dateIcon.className = 'material-icons';
      dateIcon.setAttribute('aria-hidden', 'true');
      dateIcon.textContent = 'calendar_today';
      dateItem.append(dateIcon, document.createTextNode(dateFmt || 'recent'));
      const durationItem = document.createElement('span');
      durationItem.className = 'meta-item';
      const durIcon = document.createElement('span');
      durIcon.className = 'material-icons';
      durIcon.setAttribute('aria-hidden', 'true');
      durIcon.textContent = 'schedule';
      durationItem.append(durIcon, document.createTextNode(durationFmt));
      meta.append(dateItem, durationItem);

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'play-button';
      playBtn.dataset.url = ep.audio_url_abs;
      playBtn.dataset.title = ep.title;
      playBtn.dataset.artwork = ep.artwork_url || '';
      playBtn.setAttribute('aria-label', `Play episode: ${ep.title}`);
      const playIcon = document.createElement('span');
      playIcon.className = 'material-icons';
      playIcon.setAttribute('aria-hidden', 'true');
      playIcon.textContent = 'play_circle';
      playBtn.append(playIcon, document.createTextNode(' Play'));

      card.append(badge, titleEl, meta, playBtn);
      container.appendChild(card);
    }
    highlightPlayingCard();
  }

    container.addEventListener('click', (e) => {
    const playBtn = e.target.closest('.play-button');
    if (!playBtn) return;
    const url = playBtn.getAttribute('data-url');
    const title = playBtn.getAttribute('data-title');
    const artwork = playBtn.getAttribute('data-artwork') || '';
    if (audioPlayer.src === url && !audioPlayer.paused) {
      audioPlayer.pause();
      updatePlayPauseIcon();
      savePlayerStateNow();
      return;
    }
    playEpisode(url, title, artwork);
  });

  const SEEK_BUTTONS = [
    { offset: -180, label: '−3m', aria: 'Seek back 3 minutes', priority: 4, icon: 'replay' },
    { offset: -120, label: '−2m', aria: 'Seek back 2 minutes', priority: 3, icon: 'replay' },
    { offset: -60,  label: '−60s', aria: 'Seek back 1 minute', priority: 2, icon: 'replay' },
    { offset: -30,  label: '−30s', aria: 'Seek back 30 seconds', priority: 1, icon: 'replay' },
    { offset: 30,   label: '+30s', aria: 'Seek forward 30 seconds', priority: 1, icon: 'forward' },
    { offset: 60,   label: '+1m',  aria: 'Seek forward 1 minute', priority: 2, icon: 'forward' },
    { offset: 120,  label: '+2m',  aria: 'Seek forward 2 minutes', priority: 3, icon: 'forward' },
    { offset: 180,  label: '+3m',  aria: 'Seek forward 3 minutes', priority: 4, icon: 'forward' },
  ];

function createSeekButtons() {
    seekGroup.replaceChildren();
    const width = window.innerWidth;
    let maxPriority = 1;
    if (width >= 768) maxPriority = 4;
    else if (width >= 640) maxPriority = 3;
    else if (width >= 480) maxPriority = 2;
    
    for (const btn of SEEK_BUTTONS.filter(b => b.priority <= maxPriority)) {
      const el = document.createElement('button');
      el.className = 'seek-btn';
      el.dataset.seek = btn.offset;
      el.setAttribute('aria-label', btn.aria);
      const iconSpan = document.createElement('span');
      iconSpan.className = 'material-icons';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = btn.icon;
      el.append(iconSpan, document.createTextNode(` ${btn.label}`));
      el.addEventListener('click', () => {
        if (!audioPlayer.src || audioPlayer.src === '') return;
        let newTime = audioPlayer.currentTime + btn.offset;
        newTime = Math.max(0, Math.min(newTime, audioPlayer.duration || Infinity));
        audioPlayer.currentTime = newTime;
        updateTimeAndProgress();
        savePlayerStateNow();
      });
      seekGroup.appendChild(el);
    }
  }

// Rebuild seek buttons on resize (debounced)
let seekResizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(seekResizeTimer);
  seekResizeTimer = setTimeout(createSeekButtons, 150);
});

function initProgressBar() {
    progressBarContainer.addEventListener('click', (e) => {
      if (!audioPlayer.duration || Number.isNaN(audioPlayer.duration)) return;
      const rect = progressBarContainer.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      audioPlayer.currentTime = percent * audioPlayer.duration;
      updateTimeAndProgress();
      savePlayerStateNow();
    });
    
    // Keyboard support for progress bar
    progressBarContainer.addEventListener('keydown', (e) => {
      if (!audioPlayer.duration || Number.isNaN(audioPlayer.duration)) return;
      let percent = (audioPlayer.currentTime / audioPlayer.duration) * 100;
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          percent = Math.max(0, percent - 5);
          break;
        case 'ArrowRight':
          e.preventDefault();
          percent = Math.min(100, percent + 5);
          break;
        case 'Home':
          e.preventDefault();
          percent = 0;
          break;
        case 'End':
          e.preventDefault();
          percent = 100;
          break;
        default:
          return;
      }
      e.stopPropagation();
      audioPlayer.currentTime = (percent / 100) * audioPlayer.duration;
      updateTimeAndProgress();
      savePlayerStateNow();
    });
  }

  function applyResume(state, resumeAt) {
    audioPlayer.currentTime = Number.isFinite(audioPlayer.duration)
      ? Math.min(resumeAt, audioPlayer.duration)
      : resumeAt;
    if (state.isPlaying === true) {
      audioPlayer.play().catch(err => {
        console.warn("Autoplay blocked:", err);
        setPlayerMessage("▶️ Tap play to resume episode", false);
      });
    }
    updatePlayPauseIcon();
    updateTimeAndProgress();
    updateCurrentPlayingIndex();
    highlightPlayingCard();
  }

  function restorePlayerState() {
    const saved = storageGet(STORAGE_PLAYER);
    if (!saved) return false;
    try {
      const state = JSON.parse(saved);
      const urlOk = state && typeof state.url === 'string' && /^https?:\/\//i.test(state.url);
      const titleOk = state && typeof state.title === 'string';
      const time = state ? Number(state.currentTime) : NaN;
      if (urlOk && titleOk) {
        const exists = allEpisodes.some(ep => ep.audio_url_abs === state.url);
        if (!exists) {
          clearStoredPlayerState();
          return false;
        }
        const resumeAt = Number.isFinite(time) && time > 0 ? time : 0;
        audioPlayer.src = state.url;
        currentTrackSpan.textContent = state.title;
        applyStoredSpeed();
        if (audioPlayer.readyState >= 1) {
          applyResume(state, resumeAt);
        } else {
          audioPlayer.addEventListener('loadedmetadata', () => applyResume(state, resumeAt), { once: true });
        }
        return true;
      }
    } catch {
      clearStoredPlayerState();
    }
    return false;
  }

  function initVolume() {
    const savedVol = getSavedVolume();
    audioPlayer.volume = savedVol;
    volumeSlider.value = savedVol;
    updateVolumeFill();
    
    volumeSlider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      audioPlayer.volume = val;
      saveVolume(val);
      updateVolumeFill();
      updateMuteIcon();
    });
    
    // Keyboard support for volume slider
    volumeSlider.addEventListener('keydown', (e) => {
      let val = parseFloat(volumeSlider.value);
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          val = Math.min(1, val + 0.1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          val = Math.max(0, val - 0.1);
          break;
        case 'Home':
          e.preventDefault();
          val = 1;
          break;
        case 'End':
          e.preventDefault();
          val = 0;
          break;
        default:
          return;
      }
      audioPlayer.volume = val;
      volumeSlider.value = val;
      saveVolume(val);
      updateVolumeFill();
      updateMuteIcon();
    });
    
    let previousVolume = 1;
    muteBtn.addEventListener('click', () => {
      if (audioPlayer.volume > 0) {
        previousVolume = audioPlayer.volume;
        audioPlayer.volume = 0;
        volumeSlider.value = 0;
      } else {
        audioPlayer.volume = previousVolume > 0 ? previousVolume : 1;
        volumeSlider.value = audioPlayer.volume;
      }
      saveVolume(audioPlayer.volume);
      updateVolumeFill();
      updateMuteIcon();
    });
  }
  function updateVolumeFill() {
    const percent = (volumeSlider.value * 100);
    volumeFill.style.width = `${percent}%`;
    volumeSlider.setAttribute('aria-valuenow', volumeSlider.value);
    volumeSlider.setAttribute('aria-valuetext', `${Math.round(percent)}%`);
  }

  function updateMuteIcon() {
    const muted = audioPlayer.volume === 0;
    muteBtn.querySelector('.material-icons').textContent = muted ? 'volume_off' : 'volume_up';
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  }
  function applyStoredSpeed() {
    const savedSpeed = parseFloat(storageGet(STORAGE_SPEED));
    if (!Number.isFinite(savedSpeed)) return;
    const rate = clampPlaybackRate(savedSpeed);
    audioPlayer.playbackRate = rate;
    if ([...speedSelect.options].some(o => o.value === String(rate))) {
      speedSelect.value = String(rate);
    }
  }

  function initSpeed() {
    applyStoredSpeed();
    speedSelect.addEventListener('change', () => {
      audioPlayer.playbackRate = parseFloat(speedSelect.value);
      storageSet(STORAGE_SPEED, speedSelect.value);
    });
    audioPlayer.addEventListener('ratechange', () => {
      speedSelect.value = audioPlayer.playbackRate;
    });
  }

  function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON') return;
      switch (e.key) {
        case ' ':
        case 'Space':
          e.preventDefault();
          togglePlayPause();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (audioPlayer.src) {
            audioPlayer.currentTime = Math.max(0, audioPlayer.currentTime - 15);
            updateTimeAndProgress();
            savePlayerStateNow();
          }
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (audioPlayer.src) {
            audioPlayer.currentTime = Math.min(audioPlayer.duration, audioPlayer.currentTime + 15);
            updateTimeAndProgress();
            savePlayerStateNow();
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (audioPlayer.volume < 1) {
            audioPlayer.volume = Math.min(1, audioPlayer.volume + 0.1);
            volumeSlider.value = audioPlayer.volume;
            saveVolume(audioPlayer.volume);
            updateMuteIcon();
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (audioPlayer.volume > 0) {
            audioPlayer.volume = Math.max(0, audioPlayer.volume - 0.1);
            volumeSlider.value = audioPlayer.volume;
            saveVolume(audioPlayer.volume);
            updateMuteIcon();
          }
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          muteBtn.click();
          break;
      }
    });
  }


  function loadEpisodes() {
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'status-message';
    const loadIcon = document.createElement('span');
    loadIcon.className = 'material-icons';
    loadIcon.setAttribute('aria-hidden', 'true');
    loadIcon.textContent = 'hourglass_top';
    const loadText = document.createElement('span');
    loadText.textContent = 'Loading episodes…';
    loadingMsg.append(loadIcon, loadText);
    container.textContent = '';
    container.appendChild(loadingMsg);
    try {
      const data = window.EPISODES_DATA;
      if (!Array.isArray(data) || data.length === 0) throw new Error('Empty episodes');
      allEpisodes = data.map(ep => ({
        ...ep,
        audio_url_abs: toAbsoluteUrl(ep.audio_url)
      })).sort((a, b) => new Date(b.pub_date) - new Date(a.pub_date));

      const categories = buildCategories(allEpisodes);
      const savedCat = getSavedCategory();
      currentCategory = categories.includes(savedCat) ? savedCat : "ALL";
      updateFilteredEpisodes();
      renderCategories(categories, currentCategory);
      renderEpisodes();

      const lastUpdated = document.getElementById('lastUpdated');
      if (lastUpdated && allEpisodes.length > 0) {
        lastUpdated.textContent = new Date(allEpisodes[0].pub_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      }

      const restored = restorePlayerState();
      if (!restored) {
        updatePlayPauseIcon();
      }
    } catch (err) {
      console.error(err);
      container.replaceChildren();
      const msg = document.createElement('div');
      msg.className = 'status-message';
      msg.textContent = 'Could not load episodes';
      const detail = document.createElement('small');
      detail.textContent = ` ${(err && err.message ? err.message : String(err))}`;
      msg.appendChild(document.createElement('br'));
      msg.appendChild(detail);
      container.appendChild(msg);
    }
  }

  function attachAudioListeners() {
    audioPlayer.addEventListener('play', () => {
      savePlayerStateNow();
      updatePlayPauseIcon();
    });
    audioPlayer.addEventListener('pause', () => {
      savePlayerStateNow();
      updatePlayPauseIcon();
    });
    audioPlayer.addEventListener('ended', () => {
      if (currentFilteredEpisodes.length > 0) {
        playNext();
        setPlayerMessage("Auto-playing next episode", false);
      } else {
      clearStoredPlayerState();
      currentTrackSpan.textContent = '—';
      for (const card of document.querySelectorAll('.episode-card')) card.classList.remove('current-playing');
      currentTimeDisplay.textContent = "0:00";
      if (currentTimeDisplayExpanded) currentTimeDisplayExpanded.textContent = "0:00";
      if (remainingTimeDisplayExpanded) remainingTimeDisplayExpanded.textContent = "-0:00";
      progressFill.style.width = "0%";
        setPlayerMessage("No more episodes", false);
        updatePlayPauseIcon();
        currentPlayingIndex = -1;
      }
    });
    audioPlayer.addEventListener('timeupdate', () => {
      updateTimeAndProgress();
      throttleSave();
    });
    audioPlayer.addEventListener('seeked', () => {
      updateTimeAndProgress();
      savePlayerStateNow();
    });
    audioPlayer.addEventListener('loadedmetadata', () => updateTimeAndProgress());
    audioPlayer.addEventListener('error', (e) => {
      console.error("Audio error", e);
      setPlayerMessage("Audio error — cannot play this file", true);
      clearStoredPlayerState();
      currentTrackSpan.textContent = 'Error';
      updatePlayPauseIcon();
      setLoadingState(false);
    });
    audioPlayer.addEventListener('waiting', () => setLoadingState(true));
    audioPlayer.addEventListener('playing', () => setLoadingState(false));
  }

    function initPlayerToggle() {
    const saved = storageGet(STORAGE_EXPANDED);
    const isDesktop = window.matchMedia('(min-width: 768px)').matches;
    const expanded = isDesktop || saved === 'true';
    setPlayerExpanded(expanded, false);
    
    playerToggle?.addEventListener('click', () => {
      const next = playerBar.classList.contains('collapsed');
      setPlayerExpanded(next);
    });
    
    window.matchMedia('(min-width: 768px)').addEventListener('change', e => {
      if (e.matches) setPlayerExpanded(true, false);
    });
    
    // Focus trap for expanded panel
    playerExpanded?.addEventListener('keydown', (e) => {
      // Trap focus only in the mobile drawer; on desktop the panel is inline.
      const isMobileDrawer = window.matchMedia('(max-width: 767px)').matches;
      if (isMobileDrawer && !playerBar.classList.contains('collapsed') && e.key === 'Tab') {
        const focusable = playerExpanded.querySelectorAll('button, select, input, [tabindex]:not([tabindex="-1"])');
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  function setPlayerExpanded(expanded, moveFocus = true) {
    playerBar.classList.toggle('collapsed', !expanded);
    playerToggle?.setAttribute('aria-expanded', String(expanded));
    storageSet(STORAGE_EXPANDED, String(expanded));
    if (!moveFocus) return;
    
    // Focus management
    if (expanded) {
      // Focus first focusable element in expanded panel
      setTimeout(() => {
        const firstFocusable = playerExpanded.querySelector('button, select, input, [tabindex]:not([tabindex="-1"])');
        if (firstFocusable) firstFocusable.focus();
      }, 0);
    } else {
      // Return focus to toggle button
      playerToggle?.focus();
    }
  }

  function init() {
    initPlayerToggle();
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      let searchDebounce;
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value || '';
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          updateFilteredEpisodes();
          renderEpisodes();
        }, 150);
      });
    }
    attachAudioListeners();
    createSeekButtons();
    initProgressBar();
    initVolume();
    initSpeed();
    initKeyboardShortcuts();
    playPauseBtn.addEventListener('click', togglePlayPause);
    prevBtn.addEventListener('click', playPrevious);
    nextBtn.addEventListener('click', playNext);
    const playLatestBtn = document.getElementById('playLatestBtn');
    if (playLatestBtn) {
      playLatestBtn.addEventListener('click', () => {
        if (allEpisodes.length === 0) return;
        const latest = allEpisodes[0];
        if (audioPlayer.src === latest.audio_url_abs && !audioPlayer.paused) {
          audioPlayer.pause();
        } else {
          playEpisode(latest.audio_url_abs, latest.title, latest.artwork_url || '');
        }
        updatePlayPauseIcon();
      });
    }
    window.addEventListener('pagehide', () => savePlayerStateNow());
    loadEpisodes();
  }

  init();
