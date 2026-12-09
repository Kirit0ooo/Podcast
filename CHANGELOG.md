# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- AGENTS.md: Agent instructions for codebase maintenance
- CHANGELOG.md: Version history tracking

### Deprecated
- None

### Removed
- ci.yml: echo-only `a11y` placeholder job (AGENTS.md scopes accessibility checks to `auditable.txt`, which does not exist)

### Fixed
- pages.yml: add build step that generates `_site/` before upload (upload-pages-artifact@v3 defaults to `path: _site/` and fails when it is missing)
- ci.yml: single `validate` job using the project-pinned `html-validate` (`npm ci` + `npx html-validate index.html`) plus the EPISODES_DATA check; removed the duplicate third-party `html5validator-action` and the duplicate `lint` job that installed an unpinned global html-validate
- ci.yml/pages.yml: pin all actions to full commit SHAs with version comments; add `permissions: contents: read` to CI; add `contents: read` to the Pages job (job-level `permissions` replace workflow-level, so `actions/checkout` was denied) and `persist-credentials: false`
- package-lock.json: regenerated so `npm ci` satisfies package.json's html-validate devDependency
- README.md/AGENTS.md: deployment target corrected from Vercel to GitHub Pages
- .editorconfig: `max_line_length = 120` for `[*.yml]` (matches `[*.{js,html}]`) so SHA-pinned action lines fit

### Changed
- None

## [1.0.0] - Initial Release

### Added
- Initial podcast player implementation
- Embedded episode data (2,100+ episodes)
- Category filtering with horizontal bar
- Full audio player controls (play/pause, seek, volume, speed)
- Resume playback support via localStorage
- Keyboard shortcuts (Space, arrow keys, M)
- Mobile-responsive design
- Accessibility features (ARIA labels, focus rings)
- MIT License