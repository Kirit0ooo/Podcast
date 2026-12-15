// Validate data/episodes.json: the single source of truth for episodes.
// Dependency-free. validateEpisodes(data) is the testable core; the CLI
// block reads the file and sets the exit code.

const fs = require('fs');

// All episode audio is authored on traffic.omny.fm, but that host issues an
// HTTP redirect to a media host under mc.tritondigital.com (the actual media
// host). The redirect target subdomain varies per episode, so the allowlist
// covers traffic.omny.fm for the authored audioUrl and any
// mc.tritondigital.com subdomain for the redirect target the browser loads.
// This stays consistent with the CSP media-src directive.
const ALLOWED_HOSTS = new Set(['traffic.omny.fm']);
const ALLOWED_HOST_SUFFIX = '.mc.tritondigital.com';

function isAllowedHost(hostname) {
  if (ALLOWED_HOSTS.has(hostname)) return true;
  return hostname === 'mc.tritondigital.com' || hostname.endsWith(ALLOWED_HOST_SUFFIX);
}

// Locked schema — unknown keys are rejected.
const ALLOWED_EPISODE_KEYS = new Set([
  'id',
  'title',
  'published',
  'duration',
  'audioUrl',
  'audioType',
  'audioBytes',
  'image',
  'summary',
  'notes',
  'tags',
]);
const REQUIRED_KEYS = ['id', 'title', 'published', 'duration', 'audioUrl', 'audioType', 'audioBytes', 'image', 'summary', 'notes'];

const MAX_EPISODES = 10_000;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DURATION_PATTERN = /^\d+:[0-5]\d:[0-5]\d$/;

function validateEpisodes(data) {
  const errors = [];
  if (!Array.isArray(data) || data.length === 0) {
    return { ok: false, errors: ['episodes must be a non-empty array'] };
  }
  if (data.length > MAX_EPISODES) {
    errors.push(`episodes exceed cap of ${MAX_EPISODES} (has ${data.length})`);
    return { ok: false, errors };
  }

  const seenIds = new Set();
  const seenUrls = new Set();
  data.forEach((ep, i) => {
    const where = `episode[${i}]${ep && ep.title ? ` (${String(ep.title).slice(0, 60)})` : ''}`;
    if (!ep || typeof ep !== 'object' || Array.isArray(ep)) {
      errors.push(`${where}: not an object`);
      return;
    }
    for (const key of Object.keys(ep)) {
      if (!ALLOWED_EPISODE_KEYS.has(key)) errors.push(`${where}: unknown key "${key}"`);
    }
    for (const key of REQUIRED_KEYS) {
      if (ep[key] === undefined || ep[key] === null) errors.push(`${where}: missing ${key}`);
    }
    if (typeof ep.id === 'string') {
      if (!ID_PATTERN.test(ep.id)) errors.push(`${where}: id is not kebab-case: ${ep.id}`);
      if (seenIds.has(ep.id)) errors.push(`${where}: duplicate id ${ep.id}`);
      seenIds.add(ep.id);
    }
    if (typeof ep.title !== 'string' || ep.title.trim() === '') errors.push(`${where}: title is blank`);
    if (typeof ep.title === 'string' && ep.title.length > 500) errors.push(`${where}: title exceeds 500 characters`);
    if (typeof ep.published === 'string') {
      if (!DATE_PATTERN.test(ep.published) || Number.isNaN(Date.parse(`${ep.published}T00:00:00Z`))) {
        errors.push(`${where}: published is not a valid YYYY-MM-DD date: ${ep.published}`);
      }
    }
    if (typeof ep.duration === 'string' && !DURATION_PATTERN.test(ep.duration)) {
      errors.push(`${where}: duration is not HH:MM:SS: ${ep.duration}`);
    }
    try {
      const url = new URL(ep.audioUrl);
      if (url.protocol !== 'https:') errors.push(`${where}: audioUrl is not https: ${ep.audioUrl}`);
      if (!isAllowedHost(url.hostname)) errors.push(`${where}: audioUrl host not allowlisted: ${url.hostname}`);
      if (seenUrls.has(url.href)) errors.push(`${where}: duplicate audioUrl ${url.href}`);
      seenUrls.add(url.href);
    } catch {
      errors.push(`${where}: audioUrl is not a valid URL: ${ep.audioUrl}`);
    }
    if (typeof ep.audioType === 'string' && !/^audio\/[a-z0-9.+-]+$/i.test(ep.audioType)) {
      errors.push(`${where}: audioType is not an audio/* MIME type: ${ep.audioType}`);
    }
    if (!Number.isInteger(ep.audioBytes) || ep.audioBytes < 0) {
      errors.push(`${where}: audioBytes must be a non-negative integer: ${ep.audioBytes}`);
    }
    if (typeof ep.image === 'string' && (ep.image === '' || ep.image.length > 2000)) {
      errors.push(`${where}: image must be a non-empty path under 2000 characters`);
    }
    for (const key of ['summary', 'notes']) {
      if (typeof ep[key] === 'string' && ep[key].length > 20000) errors.push(`${where}: ${key} exceeds 20000 characters`);
    }
    if (ep.tags !== undefined) {
      if (!Array.isArray(ep.tags) || ep.tags.some((t) => typeof t !== 'string' || t.length > 100)) {
        errors.push(`${where}: tags must be an array of short strings`);
      }
    }
  });

  return { ok: errors.length === 0, errors, count: data.length };
}

if (require.main === module) {
  const file = process.argv[2] || 'data/episodes.json';
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`Could not read/parse ${file}: ${err.message}`);
    process.exit(1);
  }
  const { ok, errors, count } = validateEpisodes(data);
  if (!ok) {
    console.error(`Episode data validation failed (${errors.length} problem(s)):`);
    for (const err of errors.slice(0, 20)) console.error(`  - ${err}`);
    if (errors.length > 20) console.error(`  ... and ${errors.length - 20} more`);
    process.exit(1);
  }
  console.log(`Episode data OK (${count} episodes)`);
}

module.exports = { validateEpisodes };
