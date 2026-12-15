// <podcast-player> — fixed bottom audio player. Light-DOM custom element.
// Markup contract: the page provides <podcast-player><audio controls preload="metadata"></audio></podcast-player>.
// On upgrade the native `controls` are removed and hidden (CSS), so the custom
// UI drives the same <audio> element. If JS never runs, the native controls
// remain as the accessible fallback.
import { icon } from '../icons.js';
import { isAllowedAudioUrl } from '../../scripts/url-validation.js';

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
const STATE_KEY = 'sdu-player';
const posKey = (id) => `sdu-pos-${id}`;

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
    /* ignore */
  }
}

function fmtTime(seconds) {
  if (!Number.isFinite(seconds) || Number.isNaN(seconds)) return '--:--';
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

class PodcastPlayer extends HTMLElement {
  #audio = null;
  #episodes = [];
  #current = null; // episode object currently loaded
  #els = {};
  #lastSave = 0;
  #prevVolume = 1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';

    let audio = this.querySelector('audio');
    if (!audio) {
      audio = document.createElement('audio');
      audio.preload = 'metadata';
      this.append(audio);
    }
    audio.removeAttribute('controls');
    audio.preload = 'metadata';
    this.#audio = audio;

    const bar = document.createElement('div');
    bar.className = 'player-bar glass';
    bar.dataset.empty = '1';

    // Now-playing
    const np = document.createElement('div');
    np.className = 'np';
    const art = document.createElement('img');
    art.className = 'np-art';
    art.alt = '';
    art.width = 48;
    art.height = 48;
    art.src = new URL('../../assets/podcast.png', import.meta.url).href;
    const npText = document.createElement('div');
    npText.className = 'np-text';
    const npLabel = document.createElement('span');
    npLabel.className = 'np-label';
    npLabel.textContent = 'Now playing';
    const npTitle = document.createElement('span');
    npTitle.className = 'np-title';
    npTitle.id = 'npTitle';
    npTitle.textContent = 'Nothing loaded';
    npText.append(npLabel, npTitle);
    np.append(art, npText);

    // Transport controls
    const ctrls = document.createElement('div');
    ctrls.className = 'ctrls';
    const mkBtn = (name, label, text, cls = 'pbtn') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.setAttribute('aria-label', label);
      b.title = label;
      b.append(icon(name), ...(text ? [document.createTextNode(` ${text}`)] : []));
      ctrls.append(b);
      return b;
    };
    const prevBtn = mkBtn('prev', 'Previous episode');
    const backBtn = mkBtn('back15', 'Back 15 seconds', '−15');
    const playBtn = mkBtn('play', 'Play or pause', '', 'pbtn pbtn-play');
    const fwdBtn = mkBtn('fwd15', 'Forward 15 seconds', '+15');
    const nextBtn = mkBtn('next', 'Next episode');

    // Progress
    const prog = document.createElement('div');
    prog.className = 'prog';
    const seek = document.createElement('input');
    seek.type = 'range';
    seek.min = '0';
    seek.max = '1000';
    seek.value = '0';
    seek.step = '1';
    seek.setAttribute('aria-label', 'Seek through episode');
    seek.setAttribute('aria-valuemin', '0');
    seek.setAttribute('aria-valuemax', '1000');
    seek.setAttribute('aria-valuenow', '0');
    const times = document.createElement('div');
    times.className = 'times';
    const cur = document.createElement('span');
    cur.textContent = '0:00';
    const dur = document.createElement('span');
    dur.textContent = '--:--';
    times.append(cur, dur);
    prog.append(seek, times);

    // Volume + speed
    const extra = document.createElement('div');
    extra.className = 'extra';
    const vol = document.createElement('div');
    vol.className = 'vol';
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'pbtn';
    muteBtn.setAttribute('aria-pressed', 'false');
    muteBtn.setAttribute('aria-label', 'Mute');
    muteBtn.title = 'Mute';
    muteBtn.append(icon('volume'));
    const volSlider = document.createElement('input');
    volSlider.type = 'range';
    volSlider.min = '0';
    volSlider.max = '100';
    volSlider.value = '100';
    volSlider.step = '1';
    volSlider.setAttribute('aria-label', 'Volume');
    volSlider.setAttribute('aria-valuemin', '0');
    volSlider.setAttribute('aria-valuemax', '100');
    volSlider.setAttribute('aria-valuenow', '100');
    vol.append(muteBtn, volSlider);
    const speed = document.createElement('select');
    speed.className = 'speed';
    speed.setAttribute('aria-label', 'Playback speed');
    for (const s of SPEEDS) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = `${s}×`;
      if (s === 1) opt.selected = true;
      speed.append(opt);
    }
    extra.append(vol, speed);

    bar.append(np, ctrls, prog, extra);
    const status = document.createElement('div');
    status.className = 'player-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    this.append(bar, status);

    this.#els = { bar, art, npTitle, playBtn, seek, cur, dur, muteBtn, volSlider, speed, status };

    // Wire events
    playBtn.addEventListener('click', () => this.toggle());
    prevBtn.addEventListener('click', () => this.#step(-1));
    nextBtn.addEventListener('click', () => this.#step(1));
    backBtn.addEventListener('click', () => this.seekBy(-15));
    fwdBtn.addEventListener('click', () => this.seekBy(15));
    seek.addEventListener('input', () => {
      const d = this.#audio.duration;
      if (!Number.isFinite(d)) return;
      this.#audio.currentTime = (Number(seek.value) / 1000) * d;
      this.#updateTime();
    });
    seek.addEventListener('change', () => this.#saveNow());
    volSlider.addEventListener('input', () => {
      this.#audio.volume = Number(volSlider.value) / 100;
      volSlider.setAttribute('aria-valuenow', volSlider.value);
      this.#syncMute();
      this.#saveNow();
    });
    muteBtn.addEventListener('click', () => {
      if (this.#audio.volume > 0) {
        this.#prevVolume = this.#audio.volume;
        this.#audio.volume = 0;
      } else {
        this.#audio.volume = this.#prevVolume > 0 ? this.#prevVolume : 1;
      }
      volSlider.value = String(Math.round(this.#audio.volume * 100));
      volSlider.setAttribute('aria-valuenow', volSlider.value);
      this.#syncMute();
      this.#saveNow();
    });
    speed.addEventListener('change', () => {
      this.#audio.playbackRate = Number(speed.value);
      this.#saveNow();
    });

    audio.addEventListener('play', () => this.#onPlayState());
    audio.addEventListener('pause', () => this.#onPlayState());
    audio.addEventListener('loadedmetadata', () => {
      this.#updateTime();
      this.#restorePosition();
    });
    audio.addEventListener('timeupdate', () => {
      this.#updateTime();
      const now = Date.now();
      if (now - this.#lastSave > 1000) {
        this.#lastSave = now;
        this.#saveNow();
      }
    });
    audio.addEventListener('seeked', () => this.#saveNow());
    audio.addEventListener('ended', () => this.#step(1));
    audio.addEventListener('error', () => {
      if (!this.#audio.src) return;
      this.#setStatus('Could not load this episode — check your connection.', true);
      this.#onPlayState();
    });
    window.addEventListener('pagehide', () => this.#saveNow());
  }

  /** Provide the episode list (for prev/next and restore). */
  setEpisodes(episodes) {
    this.#episodes = Array.isArray(episodes) ? episodes : [];
  }

  /** Load and play an episode object {id,title,audioUrl,image,...}. */
  loadEpisode(ep, { autoplay = true, quiet = false } = {}) {
    if (!ep || !isAllowedAudioUrl(ep.audioUrl || '')) {
      this.#setStatus('Cannot play this episode — invalid source.', true);
      return;
    }
    const same = this.#current && this.#current.id === ep.id && this.#audio.src;
    if (same && !this.#audio.paused) {
      this.#audio.pause();
      return;
    }
    this.#current = ep;
    this.#els.bar.removeAttribute('data-empty');
    this.#audio.src = ep.audioUrl;
    this.#audio.load();
    this.#els.npTitle.textContent = ep.title || 'Untitled episode';
    if (ep.image && !ep.image.startsWith('/') && /^[a-z0-9._/-]+$/i.test(ep.image) && !ep.image.includes('..')) {
      this.#els.art.src = new URL(`../../${ep.image}`, import.meta.url).href;
    }
    if (!quiet) {
      this.#setStatus('Loading episode…');
    }
    if (autoplay) {
      this.#audio.play().catch(() => {
        this.#setStatus('Tap play to start the episode.');
        this.#onPlayState();
      });
    }
    this.#onPlayState();
    this.#saveNow();
  }

  toggle() {
    if (!this.#audio.src) return;
    if (this.#audio.paused) {
      this.#audio.play().catch(() => this.#setStatus('Playback failed — try again.', true));
    } else {
      this.#audio.pause();
    }
  }

  seekBy(delta) {
    if (!this.#audio.src) return;
    const d = this.#audio.duration;
    const max = Number.isFinite(d) ? d : Infinity;
    this.#audio.currentTime = Math.max(0, Math.min(this.#audio.currentTime + delta, max));
    this.#updateTime();
    this.#saveNow();
  }

  setVolume(v) {
    this.#audio.volume = Math.min(1, Math.max(0, v));
    this.#els.volSlider.value = String(Math.round(this.#audio.volume * 100));
    this.#syncMute();
  }

  /** Restore last session (called by js/player.js after setEpisodes). */
  restore() {
    let saved = null;
    try {
      saved = JSON.parse(storageGet(STATE_KEY) || 'null');
    } catch {
      saved = null;
    }
    const vol = Number(saved && saved.volume);
    if (Number.isFinite(vol)) this.setVolume(Math.min(1, Math.max(0, vol)));
    const rate = Number(saved && saved.speed);
    if (Number.isFinite(rate) && SPEEDS.includes(rate)) {
      this.#audio.playbackRate = rate;
      this.#els.speed.value = String(rate);
    }
    const id = saved && saved.id;
    const ep = this.#episodes.find((e) => e.id === id);
    if (ep) {
      this.loadEpisode(ep, { autoplay: false, quiet: true });
      if (saved.playing === true) {
        this.#audio.play().catch(() => this.#setStatus('Tap play to resume the episode.'));
      }
    }
  }

  #step(dir) {
    if (this.#episodes.length === 0) return;
    const idx = this.#episodes.findIndex((e) => this.#current && e.id === this.#current.id);
    const next = idx === -1 ? this.#episodes[0] : this.#episodes[(idx + dir + this.#episodes.length) % this.#episodes.length];
    this.loadEpisode(next, { autoplay: true });
  }

  #updateTime() {
    const d = this.#audio.duration;
    const c = this.#audio.currentTime;
    this.#els.cur.textContent = fmtTime(c);
    this.#els.dur.textContent = Number.isFinite(d) ? fmtTime(d) : '--:--';
    if (Number.isFinite(d) && d > 0) {
      this.#els.seek.value = String(Math.round((c / d) * 1000));
      this.#els.seek.setAttribute('aria-valuenow', this.#els.seek.value);
      this.#els.seek.setAttribute('aria-valuetext', `${fmtTime(c)} of ${fmtTime(d)}`);
    }
  }

  #onPlayState() {
    const playing = !!this.#audio.src && !this.#audio.paused && !this.#audio.ended;
    this.#els.playBtn.replaceChildren(icon(playing ? 'pause' : 'play'));
    this.#els.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    document.body.classList.toggle('playing', playing);
    document.dispatchEvent(new CustomEvent('player-state', { detail: { id: this.#current && this.#current.id, playing } }));
  }

  #syncMute() {
    const muted = this.#audio.volume === 0;
    this.#els.muteBtn.setAttribute('aria-pressed', String(muted));
    this.#els.muteBtn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    this.#els.muteBtn.title = muted ? 'Unmute' : 'Mute';
    this.#els.muteBtn.replaceChildren(icon(muted ? 'mute' : 'volume'));
  }

  #restorePosition() {
    if (!this.#current) return;
    const d = this.#audio.duration;
    const pos = Number(storageGet(posKey(this.#current.id)));
    if (Number.isFinite(pos) && pos > 0 && (!Number.isFinite(d) || pos < d - 2)) {
      this.#audio.currentTime = pos;
    }
    this.#updateTime();
  }

  #saveNow() {
    if (!this.#current || !this.#audio.src) return;
    storageSet(posKey(this.#current.id), String(Math.floor(this.#audio.currentTime)));
    storageSet(
      STATE_KEY,
      JSON.stringify({
        id: this.#current.id,
        title: this.#current.title,
        volume: this.#audio.volume,
        speed: this.#audio.playbackRate,
        playing: !this.#audio.paused && !this.#audio.ended,
      })
    );
  }

  #setStatus(msg, isError = false) {
    this.#els.status.textContent = msg;
    this.#els.status.classList.toggle('error', isError);
  }
}

if (typeof customElements !== 'undefined') {
  customElements.define('podcast-player', PodcastPlayer);
}

export { PodcastPlayer };
