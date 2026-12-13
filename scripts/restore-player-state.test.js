// Unit tests for restorePlayerState (extracted from js/app.js)
const assert = require('assert');
const vm = require('vm');

const FUNCTION_BODY = `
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
  `;

function makeState(overrides = {}) {
  const store = {};
  return {
    storageGet: (key) => store[key] !== undefined ? store[key] : null,
    storageRemove: (key) => { delete store[key]; },
    store,
    STORAGE_PLAYER: 'podcastPlayerState',
    allEpisodes: [
      { title: 'Ep 1', audio_url_abs: 'https://traffic.omny.fm/d/clips/one.mp3' },
      { title: 'Ep 2', audio_url_abs: 'https://traffic.omny.fm/d/clips/two.mp3' },
    ],
    audioPlayer: { src: '', readyState: 1, addEventListener: () => {}, removeEventListener: () => {} },
    currentTrackSpan: { textContent: '' },
    applyStoredSpeedCalls: 0,
    applyResumeCalls: 0,
    clearStoredCalls: 0,
    ...overrides,
  };
}

let failures = 0;
function check(name, fn) {
  try { fn(); console.log('PASS  ' + name); }
  catch (err) { failures++; console.log('FAIL  ' + name + ' — ' + err.message); }
}

function restoreRunner(sandbox) {
  const local = sandbox;
  const code = `
    (function() {
      const storageGet = local.storageGet;
      const storageRemove = local.storageRemove;
      const STORAGE_PLAYER = local.STORAGE_PLAYER;
      const allEpisodes = local.allEpisodes;
      const audioPlayer = local.audioPlayer;
      const currentTrackSpan = local.currentTrackSpan;
      const applyStoredSpeed = () => { local.applyStoredSpeedCalls++; };
      const applyResume = () => { local.applyResumeCalls++; };
      const clearStoredPlayerState = () => { local.clearStoredCalls++; storageRemove(STORAGE_PLAYER); };
      return (function restorePlayerState() {${FUNCTION_BODY}})();
    })();
  `;
  const ctx = { local };
  return new vm.Script(code).runInNewContext(ctx);
}

// Q1: no saved state → false
check('no saved state returns false', () => {
  const s = makeState({ storageGet: () => null });
  assert.strictEqual(restoreRunner(s), false);
});

// Q2: corrupt JSON → clears storage, returns false
check('corrupt JSON clears storage and returns false', () => {
  const s = makeState();
  s.store['podcastPlayerState'] = '{not valid';
  assert.strictEqual(restoreRunner(s), false);
  assert.strictEqual(s.store['podcastPlayerState'], undefined);
  assert.strictEqual(s.clearStoredCalls, 1);
});

// Q3: missing url → false
check('missing url returns false', () => {
  const s = makeState({
    storageGet: () => JSON.stringify({ title: 'T', currentTime: 0 }),
  });
  assert.strictEqual(restoreRunner(s), false);
});

// Q4: non-https scheme → false, clears storage
check('bad scheme returns false and clears storage', () => {
  const s = makeState();
  s.store['podcastPlayerState'] = JSON.stringify({ url: 'ftp://evil.example.com/x.mp3', title: 'T' });
  assert.strictEqual(restoreRunner(s), false);
  assert.strictEqual(s.store['podcastPlayerState'], undefined);
  assert.strictEqual(s.clearStoredCalls, 1);
});

// Q5: unknown URL → false, clears storage
check('unknown URL returns false and clears storage', () => {
  const s = makeState();
  s.store['podcastPlayerState'] = JSON.stringify({ url: 'https://traffic.omny.fm/d/clips/unknown.mp3', title: 'T' });
  assert.strictEqual(restoreRunner(s), false);
  assert.strictEqual(s.store['podcastPlayerState'], undefined);
  assert.strictEqual(s.clearStoredCalls, 1);
});

// Q6: valid restore → true, sets src/title, applies speed and resume
check('valid restore returns true and applies state', () => {
  const s = makeState();
  s.store['podcastPlayerState'] = JSON.stringify({
    url: 'https://traffic.omny.fm/d/clips/one.mp3',
    title: 'Ep 1',
    currentTime: 42,
    isPlaying: true,
  });
  const result = restoreRunner(s);
  assert.strictEqual(result, true);
  assert.strictEqual(s.audioPlayer.src, 'https://traffic.omny.fm/d/clips/one.mp3');
  assert.strictEqual(s.currentTrackSpan.textContent, 'Ep 1');
  assert.strictEqual(s.applyStoredSpeedCalls, 1);
  assert.strictEqual(s.applyResumeCalls, 1);
});

// Q7: missing title → false
check('missing title returns false', () => {
  const s = makeState({
    storageGet: () => JSON.stringify({ url: 'https://traffic.omny.fm/d/clips/one.mp3' }),
  });
  assert.strictEqual(restoreRunner(s), false);
});

// Q8: non-string url → false
check('non-string url returns false', () => {
  const s = makeState({
    storageGet: () => JSON.stringify({ url: 12345, title: 'T' }),
  });
  assert.strictEqual(restoreRunner(s), false);
});

// Q9: empty string storage → false (falsy)
check('empty storage returns false', () => {
  const s = makeState({ storageGet: () => '' });
  assert.strictEqual(restoreRunner(s), false);
});

process.exit(failures === 0 ? 0 : 1);
