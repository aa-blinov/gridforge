# Architecture

GridForge has three layers, and the seam between them is the whole design: a pure state model, a snapshot history, and a DOM shell that is the only layer allowed to touch the browser.

## The state

The entire document is one JSON object: `cols`, `rows`, `gap`, the container class name, a `cells` array of length `cols × rows` holding an area id or `null` per cell, an `areas` table mapping id to `{ name, tag, color }`, and a `nextId` counter. Areas are not stored as rectangles — the cells are the truth. That choice makes overwriting, deleting and resizing trivial operations on the array, and it makes the `grid-template-areas` output a direct transcription (with `.` for empty cells) instead of a second computation that could disagree with what the user sees.

Names are stored raw, exactly as typed. Sanitization to CSS identifiers happens at output time in `uniqueNames()`, which also de-duplicates. Renaming therefore never rewrites cells, and two areas called "Main Content" coexist on the canvas while getting distinct classes (`main-content`, `main-content-2`) in the stylesheet.

## The history

Undo/redo is the classic two-stack design, with one rule that makes it safe in a mutable UI: snapshots are deep clones in both directions. `History.commit()` stores a clone of the outgoing present and clones the incoming state; `History.state` hands the UI a clone to work on. The UI can therefore treat its working copy as scratch paper — every pointer move during a drag paints on such a copy — and the stack is never aliased. Commits happen once per user decision: on `pointerup` after a drag, on `change` events for rename/tag/gap, on button clicks for everything else. The stack is capped at 20 steps by dropping the oldest snapshot, which is also the number shown in the top bar.

## The shell

`src/main.js` renders everything from the current snapshot (or the transient drag draft) and routes every mutation through one `apply()` function: prune orphan areas (areas owning no cells emit no CSS), commit, repair the selection if the selected area vanished, re-render. The canvas is real buttons, one per cell, with pointer capture and `elementFromPoint` lookup so touch drags paint correctly. The preview re-renders the same state as labeled boxes, stacked in reading order at mobile width — the same order the generated media query uses, so preview and stylesheet cannot drift apart.

## Why no framework

The app is one page with a handful of render functions over a small state. A framework would buy component structure the code does not need and cost a dependency the house style asks to justify. Vite remains, but only as a dev server and bundler for `dist/`, which GitHub Pages deploys.
