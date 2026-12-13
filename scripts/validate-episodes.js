// Validate js/episodes.js: the inline EPISODES_DATA array must parse and every
// episode must match the schema the player relies on. Dependency-free.
//
// validateEpisodes(source) is the testable core: given file contents it returns
// { ok, errors }. The CLI block below handles file IO and exit codes.

const fs = require('fs');

// All episode audio is served directly from the host's CDN (tracking redirects removed).
const ALLOWED_HOSTS = new Set(['traffic.omny.fm']);

// Keys the player actually reads from each episode object. Anything else is
// rejected to keep the data surface bounded and predictable.
const ALLOWED_EPISODE_KEYS = new Set([
  'title',
  'audio_url',
  'artwork_url',
  'pub_date',
  'duration',
]);

// Defensive caps so a malicious or corrupt feed can't blow up memory or the DOM.
const MAX_EPISODES = 10_000;
const MAX_FIELD_LENGTH = {
  title: 500,
  audio_url: 2000,
  artwork_url: 2000,
  pub_date: 100,
};

function validateEpisodes(source) {
  const errors = [];
  const match = source.match(/EPISODES_DATA\s*=\s*(\[[\s\S]*?\]);\s*$/m);
  if (!match) {
    return { ok: false, errors: ['EPISODES_DATA array not found in source'] };
  }

  let data;
  try {
    data = JSON.parse(match[1]);
  } catch (err) {
    return { ok: false, errors: [`EPISODES_DATA is not valid JSON: ${err.message}`] };
  }

  if (!Array.isArray(data) || data.length === 0) {
    errors.push('EPISODES_DATA must be a non-empty array');
    return { ok: false, errors };
  }
  if (data.length > MAX_EPISODES) {
    errors.push('EPISODES_DATA exceeds cap of ' + MAX_EPISODES + ' entries (has ' + data.length + ')');
    return { ok: false, errors };
  }

  const seenUrls = new Set();
  data.forEach((ep, i) => {
    const where = `episode[${i}]${ep && ep.title ? ` (${String(ep.title).slice(0, 60)})` : ''}`;
    if (!ep || typeof ep !== 'object' || Array.isArray(ep)) {
      errors.push(`${where}: not an object`);
      return;
    }
    // Reject unknown keys — lock the schema down.
    for (const key of Object.keys(ep)) {
      if (!ALLOWED_EPISODE_KEYS.has(key)) {
        errors.push(`${where}: unknown key "${key}"`);
      }
    }
    for (const key of ['title', 'audio_url', 'pub_date', 'duration']) {
      if (ep[key] === undefined || ep[key] === null || String(ep[key]).trim() === '') {
        errors.push(`${where}: missing ${key}`);
      }
    }
    if (typeof ep.title === 'string' && ep.title.trim() === '') {
      errors.push(`${where}: title is blank`);
    }
    // Per-field length caps.
    for (const [key, max] of Object.entries(MAX_FIELD_LENGTH)) {
      if (typeof ep[key] === 'string' && ep[key].length > max) {
        errors.push(`${where}: ${key} exceeds ${max} characters`);
      }
    }
    try {
      const url = new URL(ep.audio_url);
      if (url.protocol !== 'https:') errors.push(`${where}: audio_url is not https: ${ep.audio_url}`);
      if (!ALLOWED_HOSTS.has(url.hostname)) {
        errors.push(`${where}: audio_url host not allowlisted: ${url.hostname}`);
      }
      if (seenUrls.has(url.href)) errors.push(`${where}: duplicate audio_url ${url.href}`);
      seenUrls.add(url.href);
    } catch {
      errors.push(`${where}: audio_url is not a valid URL: ${ep.audio_url}`);
    }
    // artwork_url is optional; if present it must be https on an allowed host.
    if (ep.artwork_url !== undefined && ep.artwork_url !== null && String(ep.artwork_url).trim() !== '') {
      try {
        const artworkUrl = new URL(ep.artwork_url);
        if (artworkUrl.protocol !== 'https:') {
          errors.push(`${where}: artwork_url is not https: ${ep.artwork_url}`);
        }
        if (!ALLOWED_HOSTS.has(artworkUrl.hostname)) {
          errors.push(`${where}: artwork_url host not allowlisted: ${artworkUrl.hostname}`);
        }
      } catch {
        errors.push(`${where}: artwork_url is not a valid URL: ${ep.artwork_url}`);
      }
    }
    if (Number.isNaN(Date.parse(ep.pub_date))) {
      errors.push(`${where}: unparseable pub_date: ${ep.pub_date}`);
    }
    if (!/^\d+$/.test(String(ep.duration))) {
      errors.push(`${where}: duration is not an integer number of seconds: ${ep.duration}`);
    }
  });

  return { ok: errors.length === 0, errors, count: data.length };
}

if (require.main === module) {
  const file = process.argv[2] || 'js/episodes.js';
  const source = fs.readFileSync(file, 'utf8');
  const { ok, errors, count } = validateEpisodes(source);
  if (!ok) {
    console.error(`Episode data validation failed (${errors.length} problem(s)):`);
    for (const err of errors.slice(0, 20)) console.error(`  - ${err}`);
    if (errors.length > 20) console.error(`  ... and ${errors.length - 20} more`);
    process.exit(1);
  }
  console.log(`Episode data OK (${count} episodes)`);
}

module.exports = { validateEpisodes };
