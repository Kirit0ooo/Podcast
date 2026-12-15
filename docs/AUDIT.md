# Audit — Second Date Update (kirit0ooo/Podcast)

Audit performed 2026-12-14 before the v2.0.0 refactor. Source of truth at audit time: commit `8b50f2a` (v1.1.1).

## Pages

| Page | Purpose |
|------|---------|
| `index.html` | Player page: masthead (brand, search, theme toggle, nav), segment filter bar, hero, episode grid (1,489 cards), fixed audio player bar |
| `about.html` | About-the-show page: intro copy, show statistics, segment list with counts (both derived from `EPISODES_DATA`) |

No other HTML pages, no RSS/feed file, no audio files in-repo (audio is streamed from the host CDN).

## Episodes (1,489 total)

Source: `js/episodes.js` (`window.EPISODES_DATA`), sorted newest first.

- Fields per episode: `title` (string, max 99 chars), `audio_url` (string), `pub_date` (ISO 8601 with `+00:00` offset), `duration` (string, integer seconds). No `artwork_url` on any of the 1,489 entries.
- All 1,489 `audio_url` values are `https://traffic.omny.fm/...audio.mp3?utm_source=Podcast&in_playlist=...` — query parameters kept verbatim in the new data file.
- No duplicate `audio_url` values. 120 duplicate `title` values (125 slug-collision groups); new `id` slugs are de-duplicated with a numeric suffix.
- Date range: 2019-09-09 → 2026-11-01. Total runtime ≈ 494 hours.
- Segment distribution (keyword rules from `js/categories.js`, now stored as `tags` in `data/episodes.json`): 2nd Date Update 1098, Awkward Tuesday 100, 2nd Date UPDATE 94, 2nd Date Classics 75, FULL SHOW 52, Textual Healing 15, Say Yes To The Ex 11, Awkward Thursday 10, Blind Love Is? 10, Other Segments 9, Closure Call 9, Brooke Breaks You Up 4, Alexis Asks You Out 1, Loser Line 1.

## Site metadata

- Show name: **Second Date Update**; hosts: **Brooke & Jeffrey**; tagline "Daily since 2019".
- Description (from `index.html` meta): "The daily dating post-mortem. Brooke and Jeffrey dissect first dates, second chances, and everything after — 1,400+ episodes, free to stream."
- Artwork / favicon: `podcast.png` (96 KB, kept at repo root and copied to `assets/podcast.png`).
- Copyright: "Copyright 2026 Kirit0ooo", license MIT (`LICENSE`, `README.md`).
- No contact details, no social links anywhere in the UI. Only internal links (`index.html` ↔ `about.html`).
- Deployed at `https://kirit0ooo.github.io/Podcast/` via GitHub Pages.

## External links and assets

| Asset | Status |
|-------|--------|
| Google Fonts CSS (Anton, Newsreader) + preconnects | Working, but **removed in v2.0.0** per the no-CDN hard constraint; replaced with a system font stack |
| Material Icons font (CDN) | Working, but **removed in v2.0.0**; replaced with inline SVG icons |
| `https://traffic.omny.fm/...` (1,489 audio URLs) | Kept verbatim; still allowed via CSP `media-src` |
| CSP historically also allowed `https://*.tritondigital.com` in `media-src` | No current URL uses it; kept the allowance out of the new CSP, noted here |
| `podtrac.com` tracking redirect | Already removed in v1.1.0 — no trackers present |

## Analytics / tracking / embeds

None. No analytics, no third-party embeds, no cookies. `localStorage` holds only player state and the theme pin.

## Mapping to the new data model (`data/episodes.json`)

| Old field | New field | Notes |
|-----------|-----------|-------|
| — (implicit) | `id` | Kebab-case slug of the title, numeric suffix on collisions |
| `title` | `title` | Verbatim |
| `pub_date` | `published` | Truncated to `YYYY-MM-DD` per the required schema; original timestamps (with time-of-day) are **not** preserved in the JSON. Feed `pubDate` uses 00:00:00 GMT of that date. Open question for the owner: keep full timestamps? |
| `duration` (seconds string) | `duration` | Converted to `HH:MM:SS` |
| `audio_url` | `audioUrl` | Verbatim, including `utm_*` query params |
| — | `audioType` | `audio/mpeg` (all URLs end in `.mp3`) |
| — | `audioBytes` | `0` — sizes unknown without HEAD-requesting 1,489 files. Open question: fetch real sizes? |
| (absent) | `image` | `assets/podcast.png` (show artwork) for every episode — no per-episode art exists |
| — | `summary` | `""` — the source has **no descriptions**. Open question: author summaries? |
| — | `notes` | `""` — no show notes in the source. Safe to use with `innerHTML` later: contains no scripts/handlers/`javascript:` URLs |
| (derived) | `tags` | `[segment name]` from the `js/categories.js` keyword rules |

## Content preserved verbatim

All prose from `index.html` (hero kicker/title/deck) and `about.html` (about hero, "What you'll hear", stats labels, segments heading) is kept word-for-word in the v2.0.0 pages; only the surrounding design changed.

## Other open questions for the owner

- `itunes:explicit` set to `no` in `feed.xml` — confirm the show's rating.
- Old URL `/about.html` is preserved as a meta-refresh redirect to `/about/`; old asset path `/podcast.png` is kept alongside `assets/podcast.png` for external hotlinks.
- With JavaScript disabled, all prose (hero, about, footer, 404) renders as static HTML; the episode list requires JS (data is fetched from `data/episodes.json`) and shows a `<noscript>` fallback pointing at the JSON file.
