# 🎧 Podcast Player

A lightweight, single-file podcast player for the web. Browse and play 1,489 episodes across categories (Full Show, 2nd Date Update, Awkward Tuesday, Phone Tap, and more) with a built-in audio player, seek controls, volume, playback speed, and resume support.

## Features

- **Self-contained** — all episode data is embedded directly in `index.html`; no external data file or backend required.
- **Category filtering** — episodes are auto-categorized from their titles via keyword rules, with a horizontal category bar.
- **Full audio player** — play/pause, previous/next, seek (±1/2/3 min), progress bar, volume + mute, playback speed (0.5×–2×).
- **Resume playback** — remembers the last played episode, position, volume, speed, and selected category in `localStorage`.
- **Keyboard shortcuts** — Space (play/pause), ←/→ (±15s), ↑/↓ (volume), M (mute).
- **Responsive** — optimized for mobile and desktop, with safe-area and small-screen layouts.
- **Accessible** — ARIA labels, focus-visible rings, and live regions for screen readers.
- **No build step** — open `index.html` in a browser and it works.

## Tech stack

- Plain HTML, CSS, and vanilla JavaScript (no framework, no bundler).
- Google Material Icons (CDN).
- Hosted on [GitHub Pages](https://kirit0ooo.github.io/Podcast/) (auto-deploys on push to `main` via `.github/workflows/pages.yml`).

## Project structure

```
.
├── index.html      # HTML structure + embedded EPISODES_DATA (1,489 episodes)
├── css/style.css   # All styles (extracted from index.html)
├── js/app.js       # All application logic (extracted from index.html)
├── podcast.png     # Favicon / app icon
├── LICENSE         # MIT
└── .github/
    ├── dependabot.yml   # Weekly GitHub Actions dependency updates
    └── workflows/       # CI (html-validate + episode data) and Pages deploy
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

1. Episode metadata (title, audio URL, publish date, duration) is stored as an embedded `EPISODES_DATA` array in `index.html`.
2. On load, episodes are sorted by `pub_date` (newest first) and grouped into categories derived from title patterns.
3. The player uses a single `<audio>` element; selecting an episode sets its `src` and starts playback.
4. Player state (current track, position, volume, speed, category) is persisted to `localStorage` and restored on reload.

## Updating episodes

To refresh the episode list, regenerate the `EPISODES_DATA` array in `index.html` from your source data (each entry needs `title`, `audio_url`, `pub_date`, `duration`) and redeploy. The app requires no other changes.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Kirit0ooo.
