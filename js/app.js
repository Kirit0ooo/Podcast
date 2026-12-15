// Entry module. Loads data, wires the player, and runs the page renderer
// matching <body data-page="...">.
import './components/site-nav.js';
import './components/episode-card.js';
import './components/podcast-player.js';
import { loadEpisodes, loadSite, renderHome, renderAbout, renderDetail } from './episodes.js';
import { initPlayer } from './player.js';
import { icon } from './icons.js';

const DATA_TIMEOUT_MS = 15000;
const MAX_RETRIES = 2;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function showDataError() {
  const main = document.getElementById('main');
  if (!main) return null;
  // Remove any previously shown error message so retries don't stack.
  const existing = main.querySelector('.status-message');
  if (existing) existing.remove();
  const div = document.createElement('div');
  div.className = 'status-message';
  const link = document.createElement('a');
  link.href = 'data/episodes.json';
  link.textContent = 'data/episodes.json';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'btn';
  retry.textContent = 'Retry';
  retry.addEventListener('click', () => {
    showDataError();
    boot();
  });
  div.append(
    icon('hourglass'),
    document.createTextNode('Could not load the episode data — check your connection. Raw data: '),
    link,
    retry
  );
  main.prepend(div);
  return div;
}

async function boot(attempt = 0) {
  const page = document.body.dataset.page || 'home';
  const playerEl = document.querySelector('podcast-player');

  // The 404 page renders no episode data — skip the fetch entirely to avoid
  // loading the 1,489-episode JSON on every missing-page hit.
  if (page === '404') return;

  let episodes = [];
  let site = null;
  try {
    [episodes, site] = await Promise.all([
      withTimeout(loadEpisodes(), DATA_TIMEOUT_MS),
      withTimeout(loadSite(), DATA_TIMEOUT_MS),
    ]);
  } catch (err) {
    console.error(err);
    if (attempt < MAX_RETRIES) {
      return boot(attempt + 1);
    }
    showDataError();
    return;
  }

  initPlayer(playerEl, episodes);

  try {
    if (page === 'home') renderHome(episodes, site);
    else if (page === 'about') renderAbout(episodes);
    else if (page === 'episode') renderDetail(episodes, site);
  } catch (err) {
    console.error(err);
    showDataError();
  }
}

boot();
