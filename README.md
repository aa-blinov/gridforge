# GridForge

Drag rectangles on a grid and get clean, responsive CSS Grid and HTML markup — with a 20-step undo history, so an experiment never costs the layout you had.

[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Live site](https://img.shields.io/badge/live_site-GitHub_Pages-blue)](https://aa-blinov.github.io/gridforge/)

---

## Quick start

Hosted version: <https://aa-blinov.github.io/gridforge/> — nothing to install, it runs in the browser.

From a clean machine, with Node 20 or newer:

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually http://localhost:5173). The production build is `npm run build` into `dist/`, and `npm run preview` serves that build locally.

## What it does

- **Paint areas by dragging.** Click and drag across the canvas cells to create a named grid area; click an area to select it, then rename it, change its HTML tag (header, nav, main, section, article, aside, footer) or recolor it.
- **Generate the stylesheet.** The CSS pane emits `display: grid` with `grid-template-columns`, `gap` and `grid-template-areas`, one `grid-area` rule per area, plus a single-column `@media (max-width: 640px)` fallback in reading order.
- **Generate the markup.** The HTML pane emits the container and one element per area with the chosen semantic tag and class.
- **Preview at three widths.** Desktop, tablet (720px) and mobile (375px, stacked) previews show the layout at the size the media query will produce.
- **Undo/redo, 20 steps deep.** Every edit — paint, rename, retag, recolor, resize, preset, clear — commits a state snapshot. Cmd/Ctrl+Z undoes, Cmd/Ctrl+Shift+Z (or Ctrl+Y) redoes, and the counter in the top bar shows how much history is held.
- **Copy or download.** Copy the CSS or the HTML to the clipboard, or download one self-contained `layout.html` with the stylesheet embedded.
- **Light and dark themes.** The interface is built from the house `@monos/ui` kit (gruvbox theme) and remembers the chosen mode across visits.

## Screenshots

| Builder |
| :---: |
| ![GridForge builder with a classic page layout](docs/screenshots/main.png) |

## Configuration

| Option | Default | What it does |
| --- | --- | --- |
| Columns | 4 (initial preset: 3) | Grid width, 1 to 12. Shrinking trims cells outside the new bounds. |
| Rows | 3 | Grid height, 1 to 12. |
| Gap | 16px (presets: 12px) | `gap` in the generated CSS and the canvases, 0 to 32px. |
| History limit | 20 steps | Oldest snapshots are dropped first; the cap is enforced in `src/lib/grid.js`. |
| Breakpoint | 640px | Width below which the generated CSS stacks areas into one column. |

## How it works

The state is plain JSON: a `cols × rows` cell array holding area ids, plus an area table with each area's name, tag and color. The pure modules in `src/lib/` own all of it: `grid.js` is the model (paint, resize, sanitize, template rows), `history.js` is the two-stack undo/redo over deep-cloned snapshots, and `generator.js` turns a state into CSS, HTML and the downloadable document. `src/App.svelte` is the interface, built from the house `@monos/ui` components: it renders from the current snapshot, paints drag previews on an uncommitted clone, and commits exactly once when a gesture ends. Because the model and generators never touch the DOM, the tests in `tests/` run under plain Node.

## Development

```bash
npm ci              # bootstrap, from the committed lockfile
npm test            # unit tests for the model, history and generators
npm run check       # svelte-check over the Svelte sources
npm run build       # production build into dist/
npm run dev         # local development server
```

Before opening a pull request, also run the house-standard check from the `golden-repo` checkout (see `AGENTS.md`). CI runs the tests and the build on every push and pull request; GitHub Pages deploys `dist/` from `main`.

## License

[MIT](LICENSE), © Alexander Blinov.
