// Pure URL validation helpers used by both the runtime player and tests.
// No DOM or browser dependencies — safe to import under Node.
// Shared source of truth so runtime validation and tests never diverge.

// All episode audio is served from the show's CDN (tracking redirects removed).
export const ALLOWED_AUDIO_HOSTS = new Set(['traffic.omny.fm']);

/** True only when url is an https:// URL on an allowlisted host. */
export function isAllowedAudioUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && ALLOWED_AUDIO_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

/** True only for safe, relative, same-origin asset paths (no protocol, no `..`). */
export function isSafeAssetPath(path) {
  return (
    typeof path === 'string' &&
    path.length > 0 &&
    path.length <= 2000 &&
    !/^[a-z][a-z0-9+.-]*:/i.test(path) &&        // no protocol
    !path.startsWith('/') &&                        // no absolute path
    !path.includes('..') &&                         // no directory traversal
    !path.includes('\\') &&                         // no backslash
    !path.includes('?') &&                          // no query string
    !path.includes('#')                             // no fragment
  );
}
