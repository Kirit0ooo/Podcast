# 🎧 Podcast Player

A lightweight static podcast player for the web. Browse and play 1,489 episodes across categories (Full Show, 2nd Date Update, Awkward Tuesday, Phone Tap, and more) with a built-in audio player, seek controls, volume, playback speed, and resume support.

## Features

- **Self-contained** — all episode data ships in the repo (`js/episodes.js`); no backend or external data source required.
- **Category filtering** — episodes are auto-categorized from their titles via keyword rules, with a horizontal category bar.
- **Full audio player** — play/pause, previous/next, seek (±30s to ±3 min), progress bar, volume + mute, playback speed (0.5×–2×).
- **Resume playback** — remembers the last played episode, position, volume, speed, and selected category in `localStorage`.
- **Keyboard shortcuts** — Space (play/pause), ←/→ (±15s), ↑/↓ (volume), M (mute).
- **Light & dark themes** — follows the system color scheme, with a masthead toggle to pin light/dark (persisted via CSP-safe external `js/theme.js`).
- **Responsive** — optimized for mobile and desktop, with safe-area insets, a sticky header + segment filter bar, and small-screen layouts.
- **Accessible** — ARIA labels, focus-visible rings, and live regions for screen readers.
- **No build step** — open `index.html` in a browser and it works.

## Tech stack

- Plain HTML, CSS, and vanilla JavaScript (no framework, no bundler).
- Defense-in-depth CSP (`script-src 'self'`, no inline scripts), no runtime dependencies, all actions pinned to SHAs in CI.
- Google Material Icons (CDN).
- Hosted on [GitHub Pages](https://kirit0ooo.github.io/Podcast/) (auto-deploys on push to `main` via `.github/workflows/pages.yml`).

## Project structure

```
.
├── index.html       # Player page: HTML shell + Content-Security-Policy meta
├── about.html       # About-the-show page (stats + segments, derived from the data)
├── css/style.css    # All styles
├── js/categories.js # Shared segment-category rules (used by app.js and about.js)
├── js/theme.js      # Color-scheme handling (head script) + theme toggle
├── js/app.js        # Player page logic
├── js/about.js      # About page logic
├── js/episodes.js   # EPISODES_DATA (1,489 episodes, loaded as a classic script)
├── scripts/         # Episode-data validator + tests (node, no dependencies)
├── tests/           # Playwright render smoke tests
├── playwright.config.js
├── podcast.png      # Favicon / app icon
├── LICENSE          # MIT
└── .github/
    ├── dependabot.yml   # Weekly GitHub Actions dependency updates
    └── workflows/       # CI (validate + audit) and Pages deploy with post-deploy smoke check
```

## Running locally

No install or build required:

```bash
# Option 1: open directly
open index.html

# Option 2: serve over HTTP (recommended, avoids file:// quirks)
python3 -m http.server 8000
# then visit http://localhost:8000
```

## How it works

1. Episode metadata (title, audio URL, publish date, duration) is stored in `js/episodes.js` as `EPISODES_DATA`.
2. On load, episodes are sorted by `pub_date` (newest first) and grouped into categories derived from title patterns.
3. The player uses a single `<audio>` element; selecting an episode sets its `src` and starts playback.
4. Player state (current track, position, volume, speed, category) is persisted to `localStorage` and restored on reload.

## Updating episodes

To refresh the episode list, regenerate the `EPISODES_DATA` array in `js/episodes.js` from your source data (each entry needs `title`, `audio_url`, `pub_date`, `duration`). Run `npm run check:episodes` to validate it, then redeploy. Audio URLs must point at `https://traffic.omny.fm/` (the validator enforces this allowlist).

## Versioning

Releases follow [Semantic Versioning](https://semver.org/) with [Keep a Changelog](https://keepachangelog.com/) entries in `CHANGELOG.md`. Because this is a static site on GitHub Pages with no build step, the release version is the deployment identity: `vX.Y.Z` corresponds 1:1 to the `main` commit that introduced it (auto-deployed by `.github/workflows/pages.yml`), and the live site at any moment matches the `version` field in `package.json` at HEAD.

The version lives in exactly two places, kept in lockstep in the same commit: `package.json` → `version`, and the newest `## [X.Y.Z] - YYYY-MM-DD` heading in `CHANGELOG.md`. Every change on `main` is cut as a dated release — entries never linger under `[Unreleased]`. Bump MINOR for features, PATCH for fixes/docs, MAJOR for breaking changes (full protocol in `AGENTS.md` Section 17).

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Kirit0ooo.
