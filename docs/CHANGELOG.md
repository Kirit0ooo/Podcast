# Changelog (v2 refactor)

User-facing summary of the v2.0.0 refactor. The canonical, version-locked changelog remains the root `CHANGELOG.md`.

## [2.0.0] - 2026-12-14

### Changed
- Full redesign ("Neon Nights"): dark-first theme with neon cyan/magenta accents, glassmorphism with solid fallback, gradient borders, glow shadows, fluid `clamp()` type, CSS Grid + container queries, 320px–2560px support
- New information architecture: `/` (hero + latest episode + full searchable/filterable archive), `/about/`, `/episodes/?ep=<id>` (per-episode detail via query param instead of 1,489 static pages), `/404.html`
- Episode data moved from `js/episodes.js` (global classic script) to `data/episodes.json`, fetched at runtime; show metadata in `data/site.json`
- Episode schema is now `id` (unique kebab-case slug), `title`, `published` (YYYY-MM-DD), `duration` (HH:MM:SS), `audioUrl`, `audioType`, `audioBytes`, `image`, `summary`, `notes`, `tags`
- UI rewritten with Web Components (light DOM): `<site-nav>`, `<episode-card>`, `<podcast-player>`; ES2020 modules via `<script type="module">`
- CSS split into `css/tokens.css`, `css/base.css`, `css/components.css`, `css/pages.css` with cascade layers
- Third-party CDN fonts (Anton, Newsreader, Material Icons) removed per the no-CDN constraint — system font stack + inline SVG icons instead; CSP `style-src`/`font-src` are now `'self'` only
- New `feed.xml` (RSS 2.0 + iTunes namespace, one item per episode), `sitemap.xml`, `robots.txt`
- SEO: canonical URLs, Open Graph + Twitter Cards, JSON-LD (`PodcastSeries` on home/about, `PodcastEpisode` on detail pages)
- Cross-document view transitions wrapped in `prefers-reduced-motion: no-preference`

### Preserved
- All 1,489 episodes verbatim (titles, audio URLs incl. query params, dates, durations)
- All prose from the old `index.html`/`about.html` (hero, about copy, stats labels, segment names)
- Features: search, segment filtering (now tag chips), play/pause, prev/next, ±15s skip, seek bar, volume + mute, speed 0.75×–2×, per-episode resume position + last-episode restore in `localStorage`, keyboard shortcuts (Space, ←/→, ↑/↓, M), light/dark toggle persisted in `localStorage`
- Old `/about.html` URL keeps working via a meta-refresh redirect; `podcast.png` kept at the repo root for external hotlinks

### Removed
- Google Fonts / Material Icons CDN requests (privacy + hard constraint)
- `js/categories.js` keyword rules (now baked into `tags` in the JSON data)

### Notes / open questions
- `audioBytes` is 0 for all episodes (sizes unknown; see `docs/AUDIT.md`)
- `summary`/`notes` are empty — the source data has no descriptions
- `published` is date-only per the required schema; original timestamps were truncated (feed `pubDate` uses 00:00:00 GMT)
- With JS disabled, all prose renders but the episode list needs JS (static `<noscript>` fallback points to the JSON)
- **feed.xml must be updated whenever episodes change** — there is no generator by design; edit both `data/episodes.json` and `feed.xml`, then run `npm run check:episodes && python3 scripts/validate-xml.py`
