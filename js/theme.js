// Color-scheme handling for both pages. Loaded as a plain external script in <head>
// (CSP forbids inline scripts) so a stored override applies before first paint.
// Exposes no globals; only touches the <meta name="color-scheme"> content and the toggle.
(function () {
  const STORAGE_KEY = 'podcastColorScheme';
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) return;

  // Keep the browser chrome (address bar etc.) toned to the active scheme.
  const themeColorMeta =
    document.querySelector('meta[name="theme-color"]') || (() => {
      const el = document.createElement('meta');
      el.name = 'theme-color';
      document.head.append(el);
      return el;
    })();

  function themeColor() {
    return currentScheme() === 'dark' ? '#17140f' : '#f2eee3';
  }

  function applyThemeColor() {
    themeColorMeta.setAttribute('content', themeColor());
  }

  function storedScheme() {
    try {
      const v = window.localStorage.getItem(STORAGE_KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch {
      return null;
    }
  }

  function systemScheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyMeta() {
    const saved = storedScheme();
    meta.setAttribute('content', saved || 'light dark');
    applyThemeColor();
  }

  function currentScheme() {
    const c = meta.getAttribute('content');
    return c === 'light' || c === 'dark' ? c : systemScheme();
  }

  function reflectToggle() {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;
    const dark = currentScheme() === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    const icon = btn.querySelector('.material-icons');
    // Icon shows the scheme you switch TO, not the current one.
    if (icon) icon.textContent = dark ? 'light_mode' : 'dark_mode';
  }

  function toggle() {
    const target = currentScheme() === 'dark' ? 'light' : 'dark';
    try {
      // Undoing the override (target matches system) clears the stored pin.
      if (target === systemScheme()) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, target);
    } catch {
      /* storage unavailable — theme still switches for this page view */
    }
    applyMeta();
    reflectToggle();
  }

  applyMeta();

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('themeToggle');
    if (btn) btn.addEventListener('click', toggle);
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reflectToggle);
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY || e.key === null) {
        applyMeta();
        reflectToggle();
      }
    });
    reflectToggle();
  });
})();
