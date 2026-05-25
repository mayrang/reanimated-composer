# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] — 2026-05-26

### Added

- `stop()` method on `useAnimation` return — cancels all active animations.
- `SpringConfig.energyThreshold` — Reanimated v4 spring config field.
- Compatibility section, v4 setup notes, and migration guide in README.
- `CHANGELOG.md`.

### Changed

- **Reanimated v4 supported.** Peer dependency range broadened to `^3.0.0 || ^4.0.0`.
- **`animations` is now ref-held; effect runs on `trigger` changes only.** Inline object literals no longer cause re-runs on parent re-renders. Mid-flight config swaps require toggling `trigger`.
- **Completion is driven by Reanimated's UI-thread callback** instead of a JS `setTimeout`. `onComplete` and `onAnimationEnd` now fire when the animation actually finishes, not when JS guesses it should.
- `enter`/`exit` config selection now deep-merges with base config — `enter.config = { damping: 20 }` no longer clobbers `baseConfig.config.stiffness`.
- `mergeOverrides` (used by `usePresetAnimation` overrides) now deep-merges nested `config` and `repeat` fields.
- Peer dependency ranges tightened: `react >=17`, `react-native >=0.70`.

### Deprecated

- `pause()` — renamed to `stop()`. Both work; `pause()` logs a one-time warning. Will be removed in v0.3.0.
- `SpringConfig.restDisplacementThreshold`, `SpringConfig.restSpeedThreshold` — removed in Reanimated v4. Use `energyThreshold` on v4.
- `Keyframe.delay` — never honored at runtime, will be removed in v0.3.0.

### Removed

- Internal `calculateAnimationDuration` and `setTimeout`-based completion tracking. Replaced by Reanimated callbacks (see Changed).

### Fixed

- Inline `animations` object no longer breaks animations on parent re-render.
- `onComplete` timing no longer drifts under JS-thread load.
- `enter.config` partial override no longer clobbers base config fields.
- Sequence + repeat completion now fires `onComplete` exactly once.

## [0.1.3] — 2025-09-12

- Initial public release.
