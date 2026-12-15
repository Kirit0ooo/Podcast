// Data loading + page renderers. Data is fetched from /data/*.json
// (resolved relative to this module so it works from any page depth).
import { icon } from './icons.js';
import { isSafeAssetPath } from '../scripts/url-validation.js';

const dataUrl = (name) => new URL(`../data/${name}`, import.meta.url).href;
const assetUrl = (path) => new URL(`../${path}`, import.meta.url).href;


export async function loadEpisodes() {
  const res = await fetch(dataUrl('episodes.json'));
  if (!res.ok) throw new Error(`episodes.json: HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) throw new Error('episodes.json is empty');
  return data;
}

export async function loadSite() {
  const res = await fetch(dataUrl('site.json'));
  if (!res.ok) throw new Error(`site.json: HTTP ${res.status}`);
  return res.json();
}

/** "2026-11-01" -> "Nov 1, 2026" (locale-aware). */
export function fmtDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso || '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** "01:03:03" -> "1:03:03"; "00:03:05" -> "3:05". */
export function fmtDuration(hms) {
  const m = /^(\d+):(\d{2}):(\d{2})$/.exec(String(hms || ''));
  if (!m) return hms || '';
  const h = Number(m[1]);
  return h > 0 ? `${h}:${m[2]}:${m[3]}` : `${Number(m[2])}:${m[3]}`;
}

/**
 * Sanitize repo-authored HTML for show notes: parse in an inert DOMParser
 * document (scripts never execute there), strip active elements, inline
 * event handlers, and javascript: URLs, then import the surviving nodes.
 */
function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  const banned = new Set(['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form']);
  for (const el of doc.body.querySelectorAll('*')) {
    if (banned.has(el.tagName.toLowerCase())) {
      el.remove();
      continue;
    }
    for (const attr of [...el.attributes]) {
      if (attr.name.toLowerCase().startsWith('on')) el.removeAttribute(attr.name);
      if (/^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    }
  }
  return [...doc.body.childNodes].map((n) => document.importNode(n, true));
}

/** "HH:MM:SS" -> seconds. */
function hmsToSeconds(hms) {
  const m = /^(\d+):(\d{2}):(\d{2})$/.exec(String(hms || ''));
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function announce(el, text) {
  if (el) el.textContent = text;
}

function statusMessage(container, text, iconName = 'hourglass') {
  container.replaceChildren();
  const div = document.createElement('div');
  div.className = 'status-message';
  div.append(icon(iconName), document.createTextNode(text));
  container.append(div);
}

function playEpisodeEvent(ep) {
  document.dispatchEvent(
    new CustomEvent('play-episode', {
      bubbles: true,
      detail: {
        id: ep.id,
        title: ep.title,
        audioUrl: ep.audioUrl,
        image: ep.image,
        tag: (ep.tags && ep.tags[0]) || '',
        date: fmtDate(ep.published),
        duration: fmtDuration(ep.duration),
        href: `episodes/?ep=${encodeURIComponent(ep.id)}`,
      },
    })
  );
}

/** Home page: latest-episode card, search, tag chips, full grid. */
export function renderHome(episodes, site) {
  const latest = episodes[0];

  // Latest episode card
  const latestTitle = document.getElementById('latestTitle');
  const latestMeta = document.getElementById('latestMeta');
  const latestArt = document.getElementById('latestArt');
  const latestPlay = document.getElementById('latestPlayBtn');
  const heroPlay = document.getElementById('playLatestBtn');
  if (latest) {
    if (latestTitle) latestTitle.textContent = latest.title;
    if (latestMeta) {
      latestMeta.textContent = `${fmtDate(latest.published)} · ${fmtDuration(latest.duration)} · ${(latest.tags && latest.tags[0]) || ''}`;
    }
    if (latestArt && latest.image && isSafeAssetPath(latest.image)) {
      latestArt.src = assetUrl(latest.image);
    }
    const onPlay = () => playEpisodeEvent(latest);
    if (latestPlay) latestPlay.addEventListener('click', onPlay);
    if (heroPlay) heroPlay.addEventListener('click', onPlay);
    const updated = document.getElementById('lastUpdated');
    if (updated) updated.textContent = fmtDate(latest.published);
  }

  // Tag chips (segment filter)
  const chipRow = document.getElementById('chipRow');
  const counts = new Map();
  for (const ep of episodes) {
    const tag = (ep.tags && ep.tags[0]) || 'Other';
    counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  let activeTag = 'All';
  let query = '';

  const grid = document.getElementById('episodeGrid');
  const status = document.getElementById('resultsStatus');
  if (!grid) return;

  function renderChips() {
    if (!chipRow) return;
    chipRow.replaceChildren();
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'chip';
    all.textContent = `All (${episodes.length})`;
    all.setAttribute('aria-pressed', String(activeTag === 'All'));
    all.addEventListener('click', () => {
      activeTag = 'All';
      renderChips();
      renderGrid();
    });
    chipRow.append(all);
    for (const tag of tags) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = `${tag} (${counts.get(tag)})`;
      chip.setAttribute('aria-pressed', String(activeTag === tag));
      chip.addEventListener('click', () => {
        activeTag = tag;
        renderChips();
        renderGrid();
      });
      chipRow.append(chip);
    }
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    return episodes.filter((ep) => {
      if (activeTag !== 'All' && (ep.tags && ep.tags[0]) !== activeTag) return false;
      if (q && !(ep.title || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderGrid() {
    const list = filtered();
    announce(status, `Showing ${list.length} of ${episodes.length} episodes`);
    grid.replaceChildren();
    if (list.length === 0) {
      statusMessage(grid, query ? `No episodes match “${query.trim()}”` : 'No episodes in this segment yet.', 'search');
      return;
    }
    const frag = document.createDocumentFragment();
    for (const ep of list) {
      const card = document.createElement('episode-card');
      card.dataset.id = ep.id;
      card.dataset.title = ep.title;
      card.dataset.tag = (ep.tags && ep.tags[0]) || 'Other Segments';
      card.dataset.date = fmtDate(ep.published);
      card.dataset.duration = fmtDuration(ep.duration);
      card.dataset.audio = ep.audioUrl;
      card.dataset.image = ep.image || '';
      card.dataset.href = `episodes/?ep=${encodeURIComponent(ep.id)}`;
      frag.append(card);
    }
    grid.append(frag);
  }

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    let timer;
    searchInput.addEventListener('input', () => {
      query = searchInput.value || '';
      clearTimeout(timer);
      timer = setTimeout(renderGrid, 150);
    });
  }

  renderChips();
  renderGrid();
  if (site && site.name) document.title = `${site.name} · Brooke & Jeffrey`;
}

/** About page: stats + segment counts. */
export function renderAbout(episodes) {
  const totalSeconds = episodes.reduce((sum, ep) => sum + hmsToSeconds(ep.duration), 0);
  const sorted = [...episodes].sort((a, b) => (a.published < b.published ? -1 : 1));
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('statEpisodes', episodes.length.toLocaleString());
  set('statHours', Math.floor(totalSeconds / 3600).toLocaleString());
  set('statFirst', sorted.length ? fmtDate(sorted[0].published) : '—');
  set('statLatest', sorted.length ? fmtDate(sorted[sorted.length - 1].published) : '—');

  const counts = new Map();
  for (const ep of episodes) {
    const tag = (ep.tags && ep.tags[0]) || 'Other Segments';
    counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  const list = document.getElementById('segmentList');
  if (list) {
    list.replaceChildren();
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    for (const [name, count] of entries) {
      const li = document.createElement('li');
      const nameSpan = document.createElement('span');
      nameSpan.className = 'seg-name';
      nameSpan.textContent = name;
      const countSpan = document.createElement('span');
      countSpan.className = 'seg-count';
      countSpan.textContent = `${count.toLocaleString()} ep${count === 1 ? '' : 's'}`;
      li.append(nameSpan, countSpan);
      list.append(li);
    }
  }
}

/** Episode detail page: renders ?ep=<id>, updates SEO tags + JSON-LD, loads the player. */
export function renderDetail(episodes, site) {
  const detail = document.getElementById('detail');
  if (!detail) return;
  const params = new URLSearchParams(window.location.search);
  const id = params.get('ep');
  const ep = episodes.find((e) => e.id === id);

  const base = site && site.url ? site.url : 'https://kirit0ooo.github.io/Podcast';

  if (!ep) {
    detail.replaceChildren();
    const h = document.createElement('h1');
    h.id = 'detailTitle';
    h.textContent = 'Episode not found';
    const p = document.createElement('p');
    p.className = 'detail-body';
    const a = document.createElement('a');
    a.href = '../index.html#episodes';
    a.textContent = 'Browse all episodes';
    p.append(a);
    detail.append(h, p);
    document.title = 'Episode not found · Second Date Update';
    return;
  }

  const tagEl = document.getElementById('detailTag');
  const titleEl = document.getElementById('detailTitle');
  const metaEl = document.getElementById('detailMeta');
  const bodyEl = document.getElementById('detailBody');
  const tag = (ep.tags && ep.tags[0]) || '';
  if (tagEl) tagEl.textContent = tag;
  if (titleEl) titleEl.textContent = ep.title;
  if (metaEl) {
    metaEl.replaceChildren();
    const d = document.createElement('span');
    d.append(icon('calendar'), document.createTextNode(fmtDate(ep.published)));
    const t = document.createElement('span');
    t.append(icon('clock'), document.createTextNode(fmtDuration(ep.duration)));
    metaEl.append(d, t);
  }
  if (bodyEl) {
    bodyEl.replaceChildren();
    if (ep.notes) {
      // notes is repo-authored HTML, but it is still sanitized before use:
      // parse in an inert document and strip active content.
      bodyEl.append(...sanitizeHtml(ep.notes));
    } else {
      const p = document.createElement('p');
      p.textContent = 'Stream this episode free, right here — no app, no account, no paywall.';
      bodyEl.append(p);
    }
  }

  document.title = `${ep.title} · Second Date Update`;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', `${ep.title} — ${fmtDate(ep.published)}, ${fmtDuration(ep.duration)}. Second Date Update with Brooke & Jeffrey.`);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', `${base}/episodes/?ep=${encodeURIComponent(ep.id)}`);

  const ld = document.getElementById('ld-episode');
  if (ld) {
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'PodcastEpisode',
      name: ep.title,
      datePublished: ep.published,
      duration: `PT${hmsToSeconds(ep.duration)}S`,
      associatedMedia: { '@type': 'AudioObject', contentUrl: ep.audioUrl, encodingFormat: ep.audioType },
      partOfSeries: { '@type': 'PodcastSeries', name: site ? site.name : 'Second Date Update', url: `${base}/` },
    });
  }

  document.dispatchEvent(new CustomEvent('play-episode', { detail: { ...ep, date: fmtDate(ep.published), duration: fmtDuration(ep.duration) } }));
}
