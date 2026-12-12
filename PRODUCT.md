# Product

<!-- impeccable:product-schema 1 -->

## Platform

Web. A single-page tool that runs entirely in the browser and is published on GitHub Pages. There is no server, no account and no build-time data: the only runtime requirement is a modern browser with JavaScript enabled.

## Users

Front-end developers and designers who are sketching a page layout before writing code. They know CSS Grid exists, they do not want to hand-count `grid-template-areas` strings, and they iterate: drag something, look, undo, drag again.

## Product Purpose

GridForge turns a dragged rectangle into the two artifacts a layout sketch needs: a clean stylesheet (`display: grid`, template areas, one rule per area, a single-column mobile fallback) and matching HTML markup with semantic tags. Success is a layout that can be pasted into a real project as-is, produced faster and with fewer string-counting mistakes than writing it by hand. The 20-step undo history exists because sketching is exploratory: the cost of a wrong drag should be one keyboard shortcut, not a rebuilt layout.

## Positioning

Other grid generators exist. The thing they cannot all truthfully claim is the combination GridForge is built around: semantic tags chosen per area, a responsive fallback generated in reading order, and a 20-step snapshot history where every single edit — rename, recolor, resize included — is undoable, not just area creation.

## Operating Context

The user opens the hosted page or a local dev build, picks a preset or starts from an empty grid, paints areas, checks the preview at desktop and mobile widths, tweaks names and tags in the inspector, then copies the CSS and HTML into their project (or downloads the combined file). Keyboard-driven Cmd/Ctrl+Z undo is part of the normal loop, including mid-drag experiments.

## Capabilities and Constraints

Confirmed capabilities:

- Paint areas by click-and-drag on a 1–12 × 1–12 canvas; dragging over existing areas overwrites them.
- Select an area and edit its name, HTML tag and color; delete it from the inspector or with the Delete key.
- Resize columns/rows, change the gap, load presets (classic page, sidebar, cards) or clear the canvas.
- Live CSS and HTML output with copy buttons, a downloadable self-contained document, and desktop/tablet/mobile previews.
- Undo/redo up to 20 steps over deep-cloned snapshots, with the depth shown in the top bar.

Constraints that future work must preserve:

- Every edit commits exactly one snapshot, on gesture end — never on pointer move, so one drag costs one undo step.
- Snapshots are deep clones; nothing handed to the UI may alias the stored present state.
- The model, history and generators stay DOM-free and dependency-free so plain Node runs the tests.
- The generated CSS stays hand-pasteable: no build step, no framework classes, no JavaScript required.

Explicitly not built, and not to be assumed: accounts or saved projects, server persistence, localStorage drafts, row/column sizing tracks beyond equal fractions, nested grids, and export to formats other than CSS/HTML.

## Brand Commitments

The name GridForge, lowercase in the top bar (`gridforge`) with the descriptor "CSS Grid Visual Builder". The voice is plain and technical: controls say what they do ("Clear areas", not "Start over"). The area color palette in `src/lib/grid.js` is the product's visual identity in output previews; changing it changes what users recognize.

## Evidence on Hand

Real and verifiable in this repository: the running builder (`src/App.svelte` on `@monos/ui`, `src/app.css`, `index.html`), the pure model/history/generator modules and their unit tests (`tests/gridforge.test.mjs`, 14 checks), the production build into `dist/`, the screenshot in `docs/screenshots/main.png`, and the deployed site at <https://aa-blinov.github.io/gridforge/>.

Not on hand, and not to be invented: user counts, testimonials, benchmarks, or any analytics. There is no telemetry in the product.

## Product Principles

1. **The pasted output is the product.** A preview that looks right but generates untidy CSS is a failure; every design decision is measured against the stylesheet.
2. **Undo is part of painting, not a repair tool.** If an edit cannot be undone in one shortcut, the interaction is wrong.
3. **One drag, one snapshot.** Gestures commit once, at the end, so history depth matches the number of decisions the user made.
4. **Built on the house kit.** The interface uses `@monos/ui` components and tokens, so GridForge looks like the rest of the collection in light and dark alike; the pure lib modules underneath stay framework-free either way.
5. **Reading order is the responsive order.** The stacked mobile layout follows first appearance, so the page reads the way it was drawn.

## Accessibility & Inclusion

The canvas is made of real buttons with row/column/area aria-labels, controls are native inputs and selects with labels, undo/redo and delete are fully keyboard reachable, and focus visibility relies on the selected-area outline rather than color alone (names are always shown as text). Known limits, stated honestly: painting an exact rectangle still needs a pointer — keyboard users can select, rename, retag, recolor, delete, resize and undo, but creating a new area by keyboard alone is not supported yet.
