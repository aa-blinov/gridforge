# AGENTS.md — agent context for `gridforge`

GridForge is a browser-based visual CSS Grid builder: drag rectangles on a canvas to create named areas, then copy or download the generated responsive CSS and HTML. Undo/redo history is capped at 20 snapshots.

## Run / build / test

```bash
npm ci                            # install from the committed lockfile (Node >= 20)
npm run dev                       # Vite dev server
npm test                          # node tests/gridforge.test.mjs
npm run check                     # svelte-check over src/**/*.svelte
npm run build                     # production build into dist/
npm run preview                   # serve the production build locally
python ../golden-repo/scripts/housecheck.py --strict .   # house standard check
```

On this machine the sibling `golden-repo` directory is empty and the standard lives in `../_ref/golden-repo`, so the local command is `python ../_ref/golden-repo/scripts/housecheck.py --strict .`. In CI the pinned `house-style` workflow runs the same checker from `aa-blinov/golden-repo`.

## Where things live

| Path | What it is |
| --- | --- |
| `src/lib/grid.js` | Pure grid model: state shape, paint/resize/delete, name sanitizing, template rows. No DOM. |
| `src/lib/history.js` | Undo/redo over deep-cloned snapshots, capped at 20 steps. No DOM. |
| `src/lib/generator.js` | Pure state → CSS / HTML / downloadable document. No DOM. |
| `src/App.svelte` | The whole interface, built from `@monos/ui` components: canvas drag painting, inspector, preview, output, clipboard, keyboard, theme toggle. |
| `src/app.css` | Kit styles import plus Tailwind directives and the theme-switch guard. The visual system itself comes from the kit preset (see `DESIGN.md`). |
| `src/main.js` | Mounts `App.svelte`. Nothing else. |
| `tests/gridforge.test.mjs` | Plain-Node unit tests for the three lib modules. |
| `index.html` | The Vite entry page. |
| `docs/` | Architecture notes and screenshots. |

## Commands

- `npm run dev` starts the Vite dev server.
- `npm test` runs the unit tests directly with Node, no bundling.
- `npm run check` runs `svelte-check`.
- `npm run build` produces the production bundle in `dist/` for GitHub Pages.
- `npm run check` does not exist; type checking is not part of this stack.

## Traps

- **One drag, one snapshot.** Drag previews render on an uncommitted clone (the `draftState` variable in `App.svelte`); the commit happens once on `pointerup`. Committing on `pointermove` would burn all 20 history steps inside a single gesture.
- **Snapshots must stay clones.** `History.state` hands out a deep copy and `commit()` clones again. If a caller mutates the object it committed, the stored present must not move — there is a test for exactly this.
- **A new edit after undo kills the redo branch.** That is deliberate, not a bug: `commit()` clears `future`.
- **`base: './'` in `vite.config.js` is load-bearing.** GitHub Pages serves the project under `/gridforge/`; an absolute base would 404 every asset there while looking fine in dev.
- **Keyboard shortcuts defer to form fields.** Cmd/Ctrl+Z inside the name input or a select keeps native text undo; the app handler only fires outside inputs. Delete likewise only deletes an area when not typing.
- **Area colors cycle by creation order**, not by selection. `createArea` derives the color from `state.nextId`; do not "fix" the offset without updating the tests' expectations about nothing in particular — just know the cycle advances even for areas deleted later.
- **`@monos/ui` comes from GitHub**, as in `pixel-font-lab`: `"@monos/ui": "github:aa-blinov/monos-ui"`. `npm ci` fetches it in CI without credentials (the sibling projects prove the workflow), but a local npm configured with `allow-git: none` refuses git dependencies; install with `npm install --allow-git all` there.
- **Reach for a kit component before hand-rolling.** Custom markup stays for canvas cells and swatches (product, not chrome); a second lookalike button or field next to a kit one is a defect.

## Style / safety rails

- **Comments explain *why*, never *what*.**
- **No emojis**, in any file. The house style bans them and the checker fails the build.
- **Keep the lib modules DOM-free and dependency-free** so `npm test` runs under plain Node.
- **Every user-visible edit goes through `apply()`** in `App.svelte`, which prunes orphan areas, commits one snapshot, and re-renders. A control that mutates state behind `apply()`'s back will desync history.
