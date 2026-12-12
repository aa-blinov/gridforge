---
name: GridForge
description: Visual system for the GridForge CSS Grid builder, built on the @monos/ui kit with the gruvbox theme in light and dark modes.
colors:
  canvas: "#282828"
  surface: "#3c3836"
  ink: "#ebdbb2"
  ink-soft: "#b1a491"
  line: "#504945"
  accent: "#83a598"
  danger: "#fb4934"
typography:
  body:
    fontFamily: "\"Medeo Mono\", ui-monospace, SFMono-Regular, monospace"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  title:
    fontFamily: "\"Medeo Mono\", ui-monospace, SFMono-Regular, monospace"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
rounded:
  md: "8px"
spacing:
  sm: "8px"
  md: "16px"
---

# Design system: GridForge

## Overview

**Creative North Star: "The drafting table, in the house kit"**

GridForge is a workbench built entirely from the owner's `@monos/ui` kit, in the gruvbox theme, dark by default with a persisted light mode, exactly like its sibling `pixel-font-lab`. The kit owns the look: warm paper surfaces, one radius (8px, `rounded-ui`), semantic tokens (`bg-canvas`, `bg-surface`, `border-line`, `text-ink`), monospace type everywhere, and uppercase micro-labels. GridForge only adds the saturated area fills on the canvas, because the colored rectangles are the product and everything around them should stay quiet.

Key characteristics:

- Built from kit components: Button, SegmentedControl, SelectField, TextField, Slider, Badge and Toaster.
- Bordered `bg-surface` panels on the `bg-canvas` ground; wells inside panels drop back to `bg-canvas`, never a bordered box inside a bordered box.
- Area colors come from a fixed 8-color palette in `src/lib/grid.js`; the drag draft uses neutral stone so work in progress never looks committed.
- Flat: no shadows. Depth is the canvas/surface contrast plus the ink outline on the selected area.

## Colors

The kit's gruvbox tokens carry the values (frontmatter shows the dark set; light mode swaps to the warm paper ramp). Grouped here by role, named as the stylesheet names them.

### Semantic tokens

- **Canvas** (`#282828` dark): the page ground and the wells behind canvas, preview and code.
- **Surface** (`#3c3836` dark): panels and wells' frames.
- **Ink scale** (`#ebdbb2`, `#b1a491` dark): text, soft text, faint hints.
- **Line** (`#504945` dark): every 1px border.
- **Accent** (`#83a598` dark): kit states, badge dots, focus. Monos buttons are text-led, so there is no filled primary wash except where the kit itself defines one.

### Area palette

Eight saturated fills (`#f6c453`, `#7fc8a9`, `#6fb1fc`, `#f28b82`, `#c3a6e8`, `#f4a261`, `#81b29a`, `#90be6d`) assigned cyclically at creation and changed from inspector swatches. Area labels always render in near-black (`#1e293b`) on top of these fills, in both color modes, because the mode's ink can be pale there.

### Named rules

**The kit rule.** If a control exists in `@monos/ui`, GridForge uses it instead of hand-rolling a lookalike. Custom markup stays for the canvas cells and swatches, which are product, not chrome.

**The ground rule.** Canvas, preview and code sit on `bg-canvas` wells inside `bg-surface` panels.

## Typography

**Display Font:** Medeo Mono (the kit's monospace), bold for the wordmark
**Body Font:** Medeo Mono, ui-monospace fallback stack from the kit preset

Hierarchy, real values:

- **Wordmark:** 16-18px semibold — `gridforge` plus a faint descriptor.
- **Panel heading:** 12px semibold uppercase, tracked — Grid, Canvas, Preview.
- **Body and controls:** kit sizes via components (sm 12px, md 14px), tabular numbers for counters and steppers.
- **Cell label:** 12px semibold near-black on the area fill, first cell of each area only.
- **Code output:** 12px, relaxed leading, horizontal scroll, never wrapped.

## Layout

A three-column app grid matching the sibling workbench: 250px controls, flexible stage (canvas panel above preview panel), 390px output, inside a `max-w-7xl` container. The left column is not sticky here (unlike pixel-font-lab) because the canvas is the center column and the page is short enough to keep in view. Preview width follows the viewport toggle: full, 720px, or 375px stacked. Below the large breakpoint everything stacks to one column: controls, stage, output.

Canvas cells keep a 4:3 aspect from 1x1 to 12x12 and never scroll the page: the grid rectifies down. State is announced through the inspector's live region and cell aria-labels.

## Elevation & Depth

Flat, per the kit. No shadows anywhere. Separation is border plus surface contrast; selection is an inset ink outline (2px, offset -2px) on cells and preview boxes.

## Shapes

One radius strategy, the kit's: `rounded-ui` (8px) on panels and controls, small radii (4px cells, 6px boxes and swatches) inside. Borders are 1px `border-line` except the selection outline. No pills, no gradients.

## Components

### Buttons

Kit `Button`, mostly `variant="secondary" size="sm"`: Undo, Redo, steppers, Copy, theme toggle. `variant="primary"` for Download, `variant="danger"` for Clear areas and Delete area. Disabled Undo/Redo sit at the ends of history and read faint by design; the Badge next to them always shows the depth as `n / 20`.

### Controls

Kit components throughout: `SegmentedControl` for viewport and CSS/HTML output, `Slider` for gap (live while sliding, committed on release so one adjustment is one undo step), `SelectField` (boxed) for the area tag, `TextField` (boxed) for the area name, committed on change. Toasts confirm copy and download through the kit `Toaster`.

### Canvas cells and swatches

The two hand-built pieces: cells are real buttons with dashed hairline borders, filled by area color, crosshair cursor, touch capture so a finger cannot scroll mid-paint. Swatches are 22px buttons with an ink ring when active; the selected cell row keeps the row of controls at a stable height so the canvas never jumps on selection change.

## Do's and Don'ts

### Do:

- **Do** reach for a kit component first; hand-rolled controls need a reason the kit cannot cover.
- **Do** keep area identity in text (canvas label, preview label) on top of color.
- **Do** keep the code pane subordinate: ground well, small type, no border of its own inside the panel.

### Don't:

- **Don't** introduce a second visual system beside the kit tokens; custom CSS is layout glue only.
- **Don't** use the mode's ink color on saturated area fills; labels there are fixed near-black.
- **Don't** wrap long `grid-template-areas` rows in the output pane; they scroll horizontally.
- **Don't** add shadows or gradients; the kit is flat by doctrine.
