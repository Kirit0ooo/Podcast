# 🎧 Second Date Update — Podcast Player

A lightweight, futuristic static podcast player for the web. Browse and play 1,489 episodes of *Second Date Update* (Brooke & Jeffrey) — dark-first neon design, glassmorphism, Web Components, custom audio player with resume — all with **no backend, no build step, no framework, and no runtime dependencies**.

## Hard constraints (by design)

- No backend, no API, no database, no serverless, no cloud services.
- No build step: no bundlers, transpilers, or package managers needed to run or deploy. The site is plain HTML5 + CSS3 + vanilla ES2020+ modules + Web Components.
- No CDN fonts/scripts; system font stack and inline SVG icons only. Everything is self-hosted in the repo.
- Runs from any static file server or GitHub Pages with zero installation: `python3 -m http.server 8000` → http://localhost:8000

## Features

- **Home** — hero, latest episode, full searchable/filterable archive of all episodes.
- **Episode pages** — `/episodes/?ep=<id>` detail view per episode (query-param template; 1,489 static pages would be impractical).
- **About** — show stats and segment counts, derived from the data.
- **Custom player** — `<podcast-player>`: play/pause, prev/next, ±15 s, seek bar, volume + mute, speed 0.75×–2×, per-episode resume position in `localStorage`, keyboard shortcuts (Space, ←/→, ↑/↓, M). Native `<audio controls>` remains as the no-JS fallback.
- **Theming** — dark-first, light theme via `prefers-color-scheme` or the header toggle (persisted in `localStorage`, applied before first paint by `js/theme.js`).
- **Modern platform** — CSS cascade layers + custom properties, container queries, cross-document view transitions, `prefers-reduced-motion` respected, transform/opacity-only animations.
- **Feed & SEO** — hand-maintained `feed.xml` (RSS 2.0 + iTunes), `sitemap.xml`, `robots.txt`, Open Graph/Twitter Cards, JSON-LD (`PodcastSeries`/`PodcastEpisode`).
- **Accessible** — landmarks, skip links, one `h1` per page, visible focus rings, ARIA on all controls, live status regions, ≥44 px touch targets, WCAG 2.2 AA contrast.
- **Secure** — CSP via meta tag (`script-src 'self'`, `style-src 'self'`, `media-src https://traffic.omny.fm`, no inline anything), no trackers, validated data in CI.

## Project structure

```
.
├── index.html            # Home: hero, latest episode, episode archive
├── about.html            # Redirect stub → about/ (old URL kept working)
├── about/index.html      # About the show + host
├── episodes/index.html   # Episode detail template (?ep=<id>)
├── 404.html              # Custom not-found page
├── css/
│   ├── tokens.css        # Design tokens (colors, type, spacing, motion)
│   ├── base.css          # Reset, typography, global layout, a11y primitives
│   ├── components.css    # Nav, cards, player, buttons, footer
│   └── pages.css         # Page-specific rules
├── js/
│   ├── theme.js          # Classic head script: applies color scheme pre-paint
│   ├── app.js            # Entry module: loads data, wires components, routes page
│   ├── episodes.js       # fetch() + renderers (home / about / episode detail)
│   ├── player.js         # Player glue: events + keyboard shortcuts
│   ├── icons.js          # Inline SVG icon set
│   └── components/       # Web Components: site-nav, episode-card, podcast-player
├── data/
│   ├── episodes.json     # Single source of truth: 1,489 episodes
│   └── site.json         # Show metadata
├── assets/               # Icons and artwork (self-hosted)
├── feed.xml              # RSS 2.0 + iTunes feed (hand-maintained)
├── sitemap.xml           # URL list (home, about, all episode URLs)
├── robots.txt
├── docs/
│   ├── AUDIT.md          # Pre-refactor audit: content inventory + open questions
│   └── CHANGELOG.md      # v2 refactor summary
├── scripts/              # Validators (dependency-free Node) + unit tests
├── tests/                # Playwright render smoke tests
└── .github/workflows/    # CI (validate + audit) and Pages deploy + smoke check
```

## Running locally

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

Any static file server works. (Opening `index.html` via `file://` will not work — the episode data is loaded with `fetch()`, which requires HTTP.)

## Adding an episode

1. Append the episode to `data/episodes.json` (newest first), following the schema:
   `id` (unique kebab-case), `title`, `published` (YYYY-MM-DD), `duration` (HH:MM:SS), `audioUrl` (must be `https://traffic.omny.fm/...`), `audioType` (`audio/mpeg`), `audioBytes` (file size in bytes, `0` if unknown), `image`, `summary`, `notes` (HTML, sanitized at render), `tags` (e.g. `["2nd Date Update"]`).
2. Add a matching `<item>` to `feed.xml` (there is intentionally no generator).
3. Add the episode URL (`/episodes/?ep=<id>`) to `sitemap.xml`.
4. Validate: `npm run check:episodes && npm run check:feed && npm run check:xml` (needs dev deps: `npm install`; `check:xml` uses `xmllint`).
5. Commit and push to `main` — GitHub Pages deploys automatically.

## Updating the feed

`feed.xml` is hand-maintained: when episodes change, edit it in the same commit as `data/episodes.json`. `npm run check:feed` verifies item count, guids, enclosures, and pubDates against the JSON; `npm run check:xml` (`xmllint --noout`) proves well-formedness.

## Deploy

GitHub Pages, auto-deployed on push to `main` via `.github/workflows/pages.yml` (validates HTML + data + XML, builds `_site/`, uploads the artifact, deploys, then smoke-checks HTTP 200 for all key assets and the CSP meta). Live at https://kirit0ooo.github.io/Podcast/

## Versioning

Semantic Versioning with Keep a Changelog: the `## [X.Y.Z] - YYYY-MM-DD` heading in `CHANGELOG.md` and `version` in `package.json` are kept in lockstep in the same commit. `vX.Y.Z` maps 1:1 to the `main` commit that introduced it; the live site at any moment matches `package.json` at HEAD. Full protocol in `AGENTS.md` Section 17.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Kirit0ooo.
