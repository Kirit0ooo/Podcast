# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x     | :white_check_mark: |

## Reporting a Vulnerability

Please **do not** report vulnerabilities in public issues, pull requests, or discussions.

Instead, use GitHub's private vulnerability reporting:

1. Go to the repository's **Security** tab.
2. Choose **Report a vulnerability** (GitHub Security Advisories).

If private reporting is unavailable to you, open a regular issue containing *only* a
one-line request for a private contact channel — no vulnerability details.

When reporting, please include:

- A description of the issue and its impact
- Steps to reproduce or a proof of concept
- The affected file(s)/version (commit SHA if possible)

### What to expect

- Acknowledgement within 48 hours
- A more detailed response within 7 days
- Credit in the advisory once a fix is released (unless you prefer to remain anonymous)

## Security Model

This is a static, client-only site. There is no backend, no authentication, no
database, and no user-generated content. The attack surface is therefore small:

- **Content Security Policy** is delivered via `<meta http-equiv="Content-Security-Policy">`.
  Scripts are restricted to same-origin (`'self'`), objects and forms are denied,
  and framing is not possible via CSP because GitHub Pages does not set headers.
  See "Known limitations" below.
- **Episode data** is static and ships with the site; it is validated by
  `scripts/validate-episodes.js` (schema + host allowlist) in CI on every push and PR.
- **Audio** is streamed directly from `traffic.omny.fm`. Earlier revisions routed
  playback through a third-party redirect (podtrac.com); this was removed so listener
  IPs are not shared with a tracker.
- **No dependencies at runtime** — the page loads none beyond two Google Fonts
  stylesheets. Fonts therefore see your IP and user agent; self-host them if that
  matters to you.
- **localStorage** holds playback position, volume, speed, and UI preferences only.
  It never contains credentials. Restored state is validated (types, ranges, and an
  allowlist of known episode URLs) before use.
- **Build/CI**: GitHub Actions are pinned to full-length commit SHAs, run with
  least-privilege permissions and `persist-credentials: false`, and dependencies are
  installed with `npm ci` and audited (`npm audit --audit-level=high`) on every push.

## Known limitations (accepted risks)

- **CSP delivery**: `<meta>`-delivered CSP cannot carry `frame-ancestors`,
  `report-uri`, or `report-to` — those directives are ignored in `<meta>`.
  GitHub Pages also cannot set custom response headers such as `X-Content-Type-Options`
  or `X-Frame-Options`, so clickjacking protection cannot be enforced from this
  repository alone. Fronting the site with a CDN/proxy that sets
  `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, and
  `Referrer-Policy: strict-origin-when-cross-origin` is the recommended upgrade and
  can be done without changing this codebase.
- **Third-party font CSS** from Google Fonts is not pinned by hash (their CSS varies
  per user agent, so SRI is not possible). Risk is limited to CSS/font delivery;
  `style-src` restricts it to the Google Fonts origin.
- **Google Fonts privacy trade-off**: see above. No analytics or tracking scripts
  are included.
- **GitHub Pages availability and integrity** are provided by GitHub; there is no
  subresource integrity possible for the HTML entry point itself.

## What we do not provide

No authentication, accounts, comments, or payments exist. Reports about
"missing" auth or CSRF are not applicable to this project.
