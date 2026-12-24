# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-18

### Added

- First version of the Smart Oil Gauge integration: sign in to the Smart Oil Gauge cloud with the account e-mail and password, one device per tank (level %, volume in liters, gauge battery), polled at the user's refresh interval.
- Scene triggers `tank_low` and `gauge_offline`, scene action `refresh_tanks`, dashboard widget `tank_levels`, and a "Test the connection" button.
- Manifest texts, documentation and messages in English, French, German and Spanish; new cover image.

### Removed

- The template's demo devices (weather station, plug, light, switch, motion sensor, camera) and the Open-Meteo example, with their manifest entries, tests and documentation.

### Changed

- `@gladysassistant/integration-sdk` checked: 0.16.1 is already the latest version.

[Unreleased]: https://github.com/gboulvin/gladys-smart-oil-gauge/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-smart-oil-gauge/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-smart-oil-gauge/releases/tag/v1.1.0
