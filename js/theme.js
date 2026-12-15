// Applies the pinned (or system-preferred) color scheme before first paint.
// Classic external script in <head>: CSP script-src 'self' forbids inline code.
(function () {
  var KEY = 'sdu-theme';

  function stored() {
    try {
      var v = window.localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch {
      return null;
    }
  }

  // Dark-first: default to dark unless the OS prefers light or the user pinned a scheme.
  var scheme = stored() || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.documentElement.setAttribute('data-theme', scheme);

  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', scheme);
  var themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', scheme === 'dark' ? '#0a0d18' : '#f3f5fb');
})();
