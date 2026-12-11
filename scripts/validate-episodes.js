// Validate js/episodes.js: the inline EPISODES_DATA array must parse and every
// episode must match the schema the player relies on. Dependency-free.
//
// validateEpisodes(source) is the testable core: given file contents it returns
// { ok, errors }. The CLI block below handles file IO and exit codes.

const fs = require('fs');

// All episode audio is served directly from the host's CDN (tracking redirects removed).
const ALLOWED_HOSTS = new Set(['traffic.omny.fm']);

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

  const seenUrls = new Set();
  data.forEach((ep, i) => {
    const where = `episode[${i}]${ep && ep.title ? ` (${String(ep.title).slice(0, 60)})` : ''}`;
    if (!ep || typeof ep !== 'object') {
      errors.push(`${where}: not an object`);
      return;
    }
    for (const key of ['title', 'audio_url', 'pub_date', 'duration']) {
      if (ep[key] === undefined || ep[key] === null || String(ep[key]).trim() === '') {
        errors.push(`${where}: missing ${key}`);
      }
    }
    if (typeof ep.title === 'string' && ep.title.trim() === '') {
      errors.push(`${where}: title is blank`);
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
