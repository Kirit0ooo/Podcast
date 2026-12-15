// <site-nav prefix=""> — sticky glass header: brand, page links, theme toggle.
// Renders into the light DOM so css/components.css applies (CSP style-src 'self').
import { icon } from '../icons.js';

const THEME_KEY = 'sdu-theme';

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
    /* storage unavailable — toggle still works for this page view */
  }
}

function currentScheme() {
  const t = document.documentElement.getAttribute('data-theme');
  return t === 'light' || t === 'dark' ? t : 'dark';
}

class SiteNav extends HTMLElement {
  connectedCallback() {
    if (this.dataset.ready) {
      return;
    }
    this.dataset.ready = '1';

    const prefix = this.getAttribute('prefix') || '';
    const page = document.body.dataset.page || 'home';

    const wrap = document.createElement('div');
    wrap.className = 'glass';
    const inner = document.createElement('div');
    inner.className = 'nav-inner';

    const brand = document.createElement('a');
    brand.className = 'brand';
    brand.href = `${prefix}index.html`;
    brand.setAttribute('aria-label', 'Second Date Update — home');
    const logo = document.createElement('img');
    logo.src = `${prefix}assets/podcast.png`;
    logo.alt = '';
    logo.width = 40;
    logo.height = 40;
    const word = document.createElement('span');
    word.className = 'brand-word';
    word.textContent = 'Second Date Update';
    brand.append(logo, word);

    const links = document.createElement('nav');
    links.className = 'nav-links';
    links.setAttribute('aria-label', 'Site');
    const homeLink = document.createElement('a');
    homeLink.href = page === 'home' ? '#episodes' : `${prefix}index.html#episodes`;
    homeLink.textContent = 'Episodes';
    if (page === 'home') {
        homeLink.setAttribute('aria-current', 'page');
      }
    const aboutLink = document.createElement('a');
    aboutLink.href = `${prefix}about/`;
    aboutLink.textContent = 'About';
    if (page === 'about') {
        aboutLink.setAttribute('aria-current', 'page');
      }
    links.append(homeLink, aboutLink);

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'theme-toggle';
    toggle.id = 'themeToggle';
    this.#reflectToggle(toggle);
    toggle.addEventListener('click', () => {
      const next = currentScheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      storageSet(THEME_KEY, next);
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) {
        meta.setAttribute('content', next);
      }
      const tc = document.querySelector('meta[name="theme-color"]');
      if (tc) {
        tc.setAttribute('content', next === 'dark' ? '#0a0d18' : '#f3f5fb');
      }
      this.#reflectToggle(toggle);
    });

    links.append(toggle);
    inner.append(brand, links);
    wrap.append(inner);
    this.append(wrap);

    // Follow the OS scheme live when the user has no pinned preference.
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
      if (storageGet(THEME_KEY)) {
        return;
      }
      const scheme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', scheme);
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) {
        meta.setAttribute('content', scheme);
      }
      this.#reflectToggle(toggle);
    });
  }

  #reflectToggle(btn) {
    const dark = currentScheme() === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    btn.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
    btn.replaceChildren(icon(dark ? 'sun' : 'moon'));
  }
}

customElements.define('site-nav', SiteNav);
