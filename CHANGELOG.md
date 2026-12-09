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
- None

### Fixed
- pages.yml: add build step that generates `_site/` before upload (upload-pages-artifact@v3 defaults to `path: _site/` and fails when it is missing)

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