# Changelog

All notable changes to GridForge. Versions are ordered newest first.

## [Unreleased]

### Changed

- Rebuilt the interface on the house kit: Svelte plus `@monos/ui` components (Button, SegmentedControl, SelectField, TextField, Slider, Badge, Toaster) with the gruvbox theme and a persisted light/dark toggle. Behavior, output formats and the 20-step history are unchanged.

## 0.1.0 (2026-12-12)

### Added

- Visual canvas: click and drag to paint named grid areas on a 1-12 by 1-12 grid, overwriting existing areas, with click-to-select and an inspector for name, HTML tag and color.
- Generated output: responsive CSS with `grid-template-areas` and a single-column mobile fallback, matching HTML markup with semantic tags, copy buttons, and a downloadable self-contained `layout.html`.
- Desktop, tablet and mobile previews of the layout being built.
- Presets (classic page, sidebar, cards), grid resizing, gap control and clear.
- Undo/redo with a 20-step snapshot history: every edit commits one deep-cloned snapshot, Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z (or Ctrl+Y) navigate it.
- Unit tests for the grid model, history stack and generators, GitHub Pages deployment, and the house-standard repository layout from day one.
