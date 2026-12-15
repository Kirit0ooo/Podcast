# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.9] - 2026-12-15

### Fixed
- Player bar: removed the redundant `−15`/`+15` text from the back/forward 15-second transport buttons (their `aria-label` already conveys the action) so the button circles no longer overflow and collide with the now-playing episode title at narrow/mobile widths; added `overflow: hidden` to `.pbtn` as defense-in-depth. Desktop rendering is unaffected.

## [2.0.8] - 2026-12-15

### Changed
- UI polish: player bar rebalanced (wider progress share, tighter gap), playing-state accent on the bar and play button, larger time readouts, `data-empty` idle treatment, and ≥44px touch targets on range sliders and the speed selector; seek/volume sliders now expose `aria-valuenow`/`aria-valuetext` for screen readers
- UI polish: hero orb removed — the sound visualizer is now a free-floating row of bars in the hero with subtle idle breathing and an energetic bounce while playing, no enclosing container

## [2.0.7] - 2026-12-15

### Fixed
- CSP: `media-src` on all pages now allows `https://*.mc.tritondigital.com`, covering the per-episode redirect targets that `traffic.omny.fm` issues for episode audio (e.g. `27103.mc.tritondigital.com`). Previously only `iheartmedia.mc.tritondigital.com` was allowlisted, so episodes redirecting to other `mc.tritondigital.com` subdomains were blocked by CSP media-src and playback failed. The authored `audioUrl` stays on `traffic.omny.fm`; no data changed.

## [2.0.6] - 2026-12-15

### Fixed
- CSP: `media-src` on all pages now also allows `https://iheartmedia.mc.tritondigital.com`, the redirect target that `traffic.omny.fm` issues for episode audio. Without it, the browser blocked the redirected `<audio>` source (CSP media-src violation) and playback failed. The authored `audioUrl` stays on `traffic.omny.fm`; no data changed.

## [2.0.5] - 2026-12-15

### Fixed
- Deploy: `pages.yml` now ships `scripts/` into `_site/` so runtime modules (`js/episodes.js`, `js/components/podcast-player.js`) can import `scripts/url-validation.js` in production — the live site was stuck on "Loading…" because the helper 404ed and killed the ES module graph before `boot()` ran
- CI: add an import-integrity guard (`scripts/verify-deployed-imports.js`) to the Pages build that asserts every JS import resolves to a deployed file under `_site/`, plus `scripts/url-validation.js` to the post-deploy smoke-check path list, so a missing `scripts/` can never ship silently again
- Accessibility: gate the active-player `spectrum-bounce` animation behind `prefers-reduced-motion: no-preference` in `css/pages.css` so reduced motion disables all animation
- Performance: `js/app.js` `boot()` skips the `loadEpisodes()`/`loadSite()` fetch on the 404 page, which renders no episode data
- Consistency: add `media-src https://traffic.omny.fm` to `404.html` CSP to match the other pages; `podcast-player.restore()` now loads the saved session quietly (`quiet: true`) so the "Loading episode…" status no longer flickers on restore

## [2.0.4] - 2026-12-15

### Fixed
- Pages deploy: install `libxml2-utils` (provides `xmllint`) before the feed/sitemap XML validation step so `npm run check:xml` does not fail with "xmllint: not found" on the runner

## [2.0.3] - 2026-12-15

### Fixed
- Player: cover-art URL resolved to `js/assets/podcast.png` (404) — corrected to `assets/podcast.png` for both the default artwork and per-episode image slot
- Episode detail: not-found heading now carries `id="detailTitle"` so the contract matches the test and the found-episode path
- Playwright: episode detail page uses `domcontentloaded` instead of `networkidle` so media loading cannot block navigation

## [2.0.2] - 2026-12-15

### Fixed
- CI: install `libxml2-utils` (provides `xmllint`) before the feed/sitemap XML validation step so `npm run check:xml` does not fail with "xmllint: not found" on the runner

## [2.0.1] - 2026-12-15

### Security
- Player: `loadEpisode` now requires `https://` audio sources only (was `http(s)`), matching the episode-data validator's host allowlist — rejects unsafe protocol URLs at runtime
- Player: artwork image paths are validated before use — no protocol, no absolute path, no `..` traversal — before being applied to the player artwork slot
- Episode renderer: `latestArt.src` now validated through `isSafeAssetPath` before assignment

### Fixed
- Data load: `loadEpisodes`/`loadSite` now time out after 15s and retry up to 2 times automatically; error state shows a "Retry" button that re-runs boot with a fresh retry budget

## [2.0.0] - 2026-12-14

### Changed
- BREAKING: full v2 refactor ("Neon Nights") — new architecture and design. Hard constraints: no backend, no build step, no framework, no runtime dependencies, no CDN assets
- New page structure: `/` (hero + latest episode + searchable/filterable archive of all 1,489 episodes), `/about/`, `/episodes/?ep=<id>` (per-episode detail via query param), `/404.html`; old `/about.html` kept as a meta-refresh redirect
- Episode data moved from `js/episodes.js` global to `data/episodes.json` (fetched at runtime) + `data/site.json`; new locked schema: `id`, `title`, `published`, `duration` (HH:MM:SS), `audioUrl`, `audioType`, `audioBytes`, `image`, `summary`, `notes`, `tags` — validated by `scripts/validate-episodes.js` (rewritten, with tests)
- UI rebuilt on Web Components (light DOM): `<site-nav>`, `<episode-card>`, `<podcast-player>`; JS now ES2020 modules (`<script type="module">`); CSS split into `css/tokens.css` / `base.css` / `components.css` / `pages.css` with cascade layers
- Design system: dark-first neon palette as CSS custom properties, light theme via `prefers-color-scheme` + persisted toggle (`js/theme.js` applies it pre-paint), glassmorphism with solid fallback, gradient borders, glow shadows, `clamp()` fluid type 320px–2560px, CSS Grid + container queries, cross-document view transitions (wrapped in `prefers-reduced-motion: no-preference`), transform/opacity-only animations
- Custom player: play/pause, prev/next, ±15s, seek bar, time readouts, volume + mute, speed 0.75×–2×, per-episode resume in `localStorage`, keyboard shortcuts (Space, ←/→, ↑/↓, M), error status, native `<audio controls>` kept as no-JS fallback
- Removed CDN dependencies: Google Fonts (Anton/Newsreader) and Material Icons replaced by system font stack + inline SVG icons; CSP tightened to `script-src 'self'; style-src 'self'; font-src 'self'` plus `img-src 'self' data:`, `media-src https://traffic.omny.fm`, `connect-src 'self'`
- Added `feed.xml` (RSS 2.0 + iTunes namespace, one item per episode, hand-maintained), `sitemap.xml`, `robots.txt`, Open Graph/Twitter Cards, canonical URLs, JSON-LD (`PodcastSeries`/`PodcastEpisode`)
- CI/deploy: validate all five HTML pages, episode JSON, feed/sitemap (`scripts/validate-feed.js` + `xmllint --noout`), build `_site/` from the new tree, post-deploy smoke check over the new asset paths

### Added
- `docs/AUDIT.md` (pre-refactor inventory, link/asset checks, open questions) and `docs/CHANGELOG.md` (v2 summary)
- `assets/icon.svg` (self-authored favicon) + `assets/podcast.png`; `podcast.png` kept at root for external hotlinks
- Search + segment (tag) filtering preserved on the home archive; about page stats/segments now derived from `tags`

### Removed
- Google Fonts / Material Icons CDN requests (privacy + no-CDN constraint)
- `js/categories.js` (keyword rules now baked into `tags` in `data/episodes.json`)
- `scripts/restore-player-state.test.js` (tested internals of the deleted monolithic `js/app.js`)

### Notes
- `audioBytes` is 0 (unknown), `summary`/`notes` are empty (no descriptions in source), `published` truncated to date-only — all recorded with open questions in `docs/AUDIT.md`
- feed.xml must be updated in the same commit as `data/episodes.json` when episodes change
- With JS disabled, all prose renders; the episode list needs JS (static `<noscript>` fallback links to the JSON)

## [1.1.1] - 2026-12-14

### Changed
- AGENTS.md Section 14 gains rules 24-26: check installed skills/extensions (`pi list`) at the start of every task and load the best fit, report skill usage at the start of each response, and ask before any destructive action; Section 16 gains a prompt map (task type -> skill)

## [1.1.0] - 2026-12-14

### Added
- Versioning protocol established: every change on `main` ships as a dated SemVer release, with the `## [X.Y.Z] - YYYY-MM-DD` heading in this file and the `version` field in `package.json` kept in lockstep (see AGENTS.md Section 17). No change may remain under `[Unreleased]` after its commit lands
- Light/dark color themes: `color-scheme` meta + `light-dark()` tokens on both pages, system-preference default with a masthead toggle to pin a scheme (persisted in `localStorage` via CSP-safe external `js/theme.js`, applied before first paint)
- Hero cover art on the player page (spins while an episode is playing) with an episode-count tag, plus a scroll-driven hero entrance (progressive enhancement, disabled under reduced motion)
- Cross-document view transitions between `index.html` and `about.html`
- Sticky header now includes the segment filter bar so filters stay reachable while scrolling the episode grid
- `content-visibility: auto` on episode cards so 1,489 cards render cheaply off-screen
- Theme-aware scrollbar/accent colors, `text-wrap: balance/pretty` on headings and decks, tabular numerals on time readouts, icons in loading/empty states, `aria-pressed` on segment filter buttons

### Fixed
- Mobile player drawer toggle was inverted: tapping "more controls" could never expand the panel; the expanded panel also kept the `hidden` attribute while visible (hidden from assistive tech). Both fixed in `setPlayerExpanded`/`initPlayerToggle`
- Desktop expanded player panel stacked seek buttons one per row (very tall bar); now a compact 4x2 grid with the panel sized to content

### Security
- Fix broken deployment: `pages.yml` now ships `css/` and `js/` in `_site` (the live site returned 404 for both after the monolith split) and runs HTML validation plus episode-data validation before building
- Extract inline `EPISODES_DATA` into `js/episodes.js`; CSP now uses `script-src 'self'` (no `'unsafe-inline'`), plus `base-uri 'none'`, `object-src 'none'`, `form-action 'none'`, `upgrade-insecure-requests`; `style-src` drops `'unsafe-inline'`
- Remove podtrac.com tracking redirect from all 1,489 episode audio URLs; stream directly from `traffic.omny.fm` (CSP `media-src` updated; a third-party redirect to `*.tritondigital.com` was verified and allowed)
- Replace remaining `innerHTML` rendering of dynamic content with DOM APIs; drop now-unused escaping helpers' reliance on string interpolation
- Harden `localStorage` restore: type/range checks on position, playback-rate clamping to `[0.0625, 16]`, clamp to media duration on `loadedmetadata`
- `SECURITY.md`: route reports to GitHub private vulnerability reporting instead of public issues; document security model and accepted risks
- CI runs `npm audit --audit-level=high` on every push/PR
- Pages deploy gains a post-deploy smoke check (HTTP 200 for all assets + CSP meta present)
- Add `scripts/validate-episodes.js` (+ tests): JSON validity, schema, HTTPS host allowlist, duplicate detection

### Fixed
- Player: `localStorage` access now goes through guarded helpers; a corrupt saved volume (e.g. `podcastVolume=abc`, which threw `IndexSizeError` inside `initVolume` and aborted app startup) can no longer blank the episode list; saved volumes are clamped to [0, 1] and restored playback speed is only applied when it maps to a known option
- Player: progress-bar keyboard handler now stops propagation so an arrow key no longer double-seeks (5% via the slider + 15 s via the document-level shortcut)
- Player: clearing the loading spinner after `canplaythrough` no longer overwrites the card icon with `play_circle` while the episode is playing (it re-syncs via `highlightPlayingCard()`)
- Player: "Auto-playing next episode" message now only appears when advancing after an episode ends, not on manual next; stopped playback at the end of the list resets `currentPlayingIndex`
- Player: `localStorage` restore validates the stored URL scheme (`http(s)` only) and shares one resume code path (`applyResume`) for the `loadedmetadata` listener and the already-loaded `readyState >= 1` case
- Player: artwork URLs are only applied to `background-image` when they are plain https without quote/paren characters, and the `url(...)` token is quoted
- Player: search input is debounced (150 ms) so typing doesn't re-render 1,489 cards per keystroke
- Player: `aria-expanded` on the expand toggle is set from a boolean as a proper "true"/"false" string; page state is also saved on `pagehide`
- Accessibility: the episode grid no longer has `aria-live="polite"` (re-rendering 1,489 cards on each keystroke flooded screen readers); a visually hidden `role="status"` element now announces "Showing N of M episodes"
- Deploy: `pages.yml` now verifies `_site/js/categories.js` in both the build check and the post-deploy smoke check
- Deploy: `pages.yml` now ships `about.html` in `_site` (the About page was missing from the deployed site and the post-deploy smoke check); removed the legacy `static.yml` workflow (GitHub default template, unpinned actions, raced `pages.yml` in the same `pages` concurrency group)
- Player: `app.js` no longer references a non-existent `#remainingTimeDisplay` element (dead code); empty `<source src="">` removed from the `<audio>` element
- Player: page load no longer steals focus into the expanded player panel (restore via explicit user action); expanded-panel focus trap now only applies to the mobile drawer, not the inline desktop panel
- index.html: skip link target corrected to `#episodesContainer` (was `#episodes`, a non-existent id); target is focusable for keyboard users
- index.html: `lastUpdated` footer no longer flashes page-load time before `loadEpisodes()` overwrites it with the episode date
- about page: category labels in `js/about.js` now match `js/app.js` exactly (`2nd Date UPDATE`), so About-page stats group the same way the player filters
- Tooling: `about.html` is now HTML-validated everywhere `index.html` is (package.json, Makefile, CI, Pages workflow); Makefile `test` target now runs the full `npm test` suite instead of lint-only; Playwright spec uses configured `baseURL` instead of a hardcoded `localhost:8000`
- CI/deploy: Node 20 -> 22 (`fs.globSync` missing broke html-validate 11 with `TypeError: fs.globSync is not a function`); `engines` now requires `^22.22.0 || >= 24.8.0`
- Player bar: "Now playing" label now meets 4.5:1 contrast on the ink surface; artwork slot shows a music-note placeholder instead of an empty box; mobile stack is now track → progress → controls → more; seek slider exposes `aria-valuetext`
- Accessibility: `--faint` darkened from #968c76 to #5c5546 so secondary text passes 4.5:1 on paper and card surfaces; track artwork icon uses `--paper` so it is visible on the dark artwork gradient; about page stat labels raised from 0.68rem (10.88px, below the 11px legibility floor) to 0.75rem (12px)

### Added
- AGENTS.md: Agent instructions for codebase maintenance
- CHANGELOG.md: Version history tracking

### Deprecated
- None

### Removed
- ci.yml: echo-only `a11y` placeholder job (AGENTS.md scopes accessibility checks to `auditable.txt`, which does not exist)

- Player bar redesign: desktop is now a single media row (artwork + track | wide progress | controls) with the seek/volume/speed panel inline instead of a crushed left column; mobile stacks track → progress → controls in a clean column; all functional UI text raised to ≥12px (was 9.92px, below the legibility floor) and artwork gains padding so the icon isn't flush against its border
- pages.yml: add build step that generates `_site/` before upload (upload-pages-artifact@v3 defaults to `path: _site/` and fails when it is missing)
- ci.yml: single `validate` job using the project-pinned `html-validate` (`npm ci` + `npx html-validate index.html`) plus the EPISODES_DATA check; removed the duplicate third-party `html5validator-action` and the duplicate `lint` job that installed an unpinned global html-validate
- ci.yml/pages.yml: pin all actions to full commit SHAs with version comments; add `permissions: contents: read` to CI; add `contents: read` to the Pages job (job-level `permissions` replace workflow-level, so `actions/checkout` was denied) and `persist-credentials: false`
- package-lock.json: regenerated so `npm ci` satisfies package.json's html-validate devDependency
- README.md/AGENTS.md: deployment target corrected from Vercel to GitHub Pages
- .editorconfig: `max_line_length = 120` for `[*.yml]` (matches `[*.{js,html}]`) so SHA-pinned action lines fit

### Added
- `js/categories.js`: segment category rules extracted from `js/app.js` / `js/about.js` into one shared module (eliminates the copy that had to be kept in sync by hand)

### Fixed
- UI polish: removed the redundant extra rule at the bottom of the masthead; the About page skip-link target is now focusable (`tabindex="-1"`); segment-list updates are announced (`aria-live`); seek buttons carry screen-reader labels; the search region uses `<search>`; `scroll-padding-bottom` keeps keyboard-focused content clear of the fixed player bar; expanded-player show/hide collapsed to one `collapsed` class plus `aria-expanded` (the `hidden` attribute is no longer juggled alongside it)

### Changed
- Startup state restore now validates the expanded-panel toggle the same guarded way as the rest of `localStorage`

## [1.0.0] - Initial Release

### Added
- Initial podcast player implementation
- Embedded episode data (1,489 episodes)
- Category filtering with horizontal bar
- Full audio player controls (play/pause, seek, volume, speed)
- Resume playback support via localStorage
- Keyboard shortcuts (Space, arrow keys, M)
- Mobile-responsive design
- Accessibility features (ARIA labels, focus rings)
- MIT License