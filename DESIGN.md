---
name: GridForge
description: Visual system for the GridForge CSS Grid builder — a light, bordered workbench in slate ink with saturated area colours on the canvas.
colors:
  primary: "#2563eb"
  ink: "#1e293b"
  neutral-bg: "#f6f7f9"
  surface: "#ffffff"
  line: "#d9dee6"
  muted: "#64748b"
  danger: "#b91c1c"
typography:
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "18px"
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

**Creative North Star: "The drafting table"**

GridForge is a workbench, not a landing page: three bordered panels (controls, canvas and preview, generated code) around the one object the user came for, the grid. The chrome stays quiet — white surfaces, hairline borders, slate text — so the saturated area colors on the canvas are the loudest thing on screen, which is correct: they are the product. Nothing is decorative; every pixel either paints, previews, or prints code.

Key characteristics:

- Light theme only, slate ink on near-white ground.
- One blue accent reserved for the primary action (download).
- Area colors come from a fixed 8-color palette in `src/lib/grid.js` and mean nothing beyond "different area".
- Uppercase micro-labels for panel headings, sentence case everywhere else.

## Colors

Grouped by role. The frontmatter carries the values; the names here are how the stylesheet talks about them.

### Primary

- **Action Blue** (`#2563eb`): the single primary button (Download) and nothing else. Scarcity is what makes it read as primary.
- **Selection Ink** (`#1e293b`): text, the pressed segment of a segmented control, and the outline that marks the selected area.

### Neutral

- **Drafting Ground** (`#f6f7f9`): the page background and the wells behind the canvas, preview and code output — the places work happens sit on the ground, not on the surface.
- **Panel Surface** (`#ffffff`): panels and inputs.
- **Hairline** (`#d9dee6`): every border. One weight, everywhere.
- **Muted Slate** (`#64748b`): secondary text, hints, disabled states at reduced opacity.
- **Danger** (`#b91c1c`): destructive actions only (delete area, clear areas).

### Area palette

Eight saturated fills (`#f6c453`, `#7fc8a9`, `#6fb1fc`, `#f28b82`, `#c3a6e8`, `#f4a261`, `#81b29a`, `#90be6d`) assigned cyclically as areas are created and changed from the inspector swatches. The draft rectangle during a drag uses flat `#cbd5e1` so a work-in-progress never masquerades as a committed color.

### Named rules

**The One Blue Rule.** Only the download button is blue. If a second element wants to be primary, it has to take the role, not share the color.

**The Ground Rule.** Canvas, preview and output sit on the drafting ground inside their panels. A bordered box never sits inside another bordered box.

## Typography

**Display Font:** system-ui (the brand wordmark is just bold system text, tightened tracking)
**Body Font:** system-ui, -apple-system, "Segoe UI", sans-serif

Hierarchy, real values:

- **Brand / title:** 18px, 700, letter-spacing -0.02em — the wordmark only.
- **Panel heading:** 12px, 600, uppercase, 0.08em tracking, muted slate — Grid, Canvas, Preview.
- **Body:** 15px/1.5 regular — controls, hints, inspector.
- **Control label:** 13px — buttons, inputs, swatch row.
- **Cell label:** 12px, 600 — the area name on its first cell.
- **Code output:** 12px monospace (ua default), 1.55 line-height, horizontally scrollable, never wrapped.

## Layout

A three-column app grid: 250px controls, flexible stage (canvas panel above preview panel), 390px output. Viewport frames the preview inside its panel: full width on desktop, 720px on tablet, 375px stacked on mobile, with a 160ms width transition so the change reads as resizing rather than replacing. Below 1100px the app grid collapses to one column — controls, stage, output — in that order. Canvas cells keep a 4:3 aspect so rectangles stay readable from 1×1 to 12×12; the canvas itself never scrolls, it shrinks.

Spacing rhythm: 16px panel padding and gaps, 8px inside control groups, 20px page padding. The top bar wraps its action groups rather than squeezing them.

## Elevation & Depth

Flat. There are no shadows anywhere in the product. Depth is conveyed by the surface/ground contrast (white panels on the grey ground, grey wells inside panels) and by the 3px ink outline inset on the selected area and preview box.

## Shapes

One radius: 8px on panels, buttons, inputs and segmented controls; 6px on swatches and preview boxes; 4px on canvas cells. Borders are 1px hairlines except the selection outline. Nothing is pill-shaped except nothing at all — the segmented control is square-cornered groups of its 8px radius.

## Components

### Buttons

- **Shape:** 8px radius, 1px hairline border, 6px/12px padding, 13px text.
- **Primary:** Action Blue fill, white text — Download only.
- **Default / danger:** white fill; danger variant swaps text to Danger red, used for Delete area and Clear areas.
- **Hover / Focus:** border darkens to ink on hover; disabled buttons drop to 45% opacity (Undo/Redo at the ends of history).

### Segmented controls

Viewport (Desktop/Tablet/Mobile) and output tabs (CSS/HTML) share one pattern: a bordered group, the active segment filled with Selection Ink. State is `aria-pressed` / `aria-selected`, never color alone.

### Canvas cells

Buttons with dashed hairline borders on the drafting ground, filled with the area color when owned, the area name in 12px semibold on the area's first cell (reading order) only. The selected area's cells carry the inset ink outline. Cursor is crosshair; touch dragging is captured (`touch-action: none`) so a finger cannot scroll mid-paint.

### Inspector

A single wrapping row under the canvas: name input (140px), tag select, 8 color swatches (22px, active ringed), Delete button. With nothing selected it collapses to one muted hint line — the space is reserved so the canvas does not jump when selection changes.

### Inputs / Fields

Native range (gap), native text and select, all 13px with hairline borders on white. The gap slider commits on `change`, not on every `input` tick, so one adjustment is one undo step.

## Do's and Don'ts

### Do:

- **Do** keep the generated-code pane visually subordinate (ground well, 12px) — it is output, not the tool.
- **Do** show the area name as text on the canvas and in the preview; color is never the only carrier of identity.
- **Do** announce history depth as a number (`3 / 20`) next to Undo/Redo.

### Don't:

- **Don't** use Action Blue anywhere except the download button.
- **Don't** add shadows, gradients or rounded pills; depth is border + ground contrast.
- **Don't** animate the canvas cells themselves — the only transition in the product is the preview width, because that one mirrors a real resize.
- **Don't** let the output pane wrap code; long `grid-template-areas` rows scroll horizontally instead.
