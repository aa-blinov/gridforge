<script>
  import { Badge, Button, SegmentedControl, SelectField, Slider, TextField, Toaster, toast } from '@monos/ui';
  import { Check, Copy, Download, Moon, Plus, Minus, Sun, Trash2 } from 'lucide-svelte';
  import {
    AREA_COLORS,
    SEMANTIC_TAGS,
    createArea,
    createState,
    deleteArea,
    paintRect,
    pruneAreas,
    resize,
    uniqueNames,
    areaOrder,
    templateRows,
  } from './lib/grid.js';
  import { History } from './lib/history.js';
  import { generateCSS, generateHTML, generateDocument, stackedOrder } from './lib/generator.js';

  const DRAFT_ID = '__draft__';
  const DRAFT_COLOR = '#78716c';
  const MODE_KEY = 'gridforge:mode';

  function paint(state, name, tag, r1, c1, r2, c2) {
    const id = createArea(state, { name, tag });
    paintRect(state, r1, c1, r2, c2, id);
    return id;
  }

  function buildPreset(name) {
    if (name === 'sidebar') {
      const s = createState({ cols: 3, rows: 3, gap: 12 });
      paint(s, 'nav', 'nav', 0, 0, 2, 0);
      paint(s, 'header', 'header', 0, 1, 0, 2);
      paint(s, 'main', 'main', 1, 1, 1, 2);
      paint(s, 'footer', 'footer', 2, 1, 2, 2);
      return s;
    }
    if (name === 'cards') {
      const s = createState({ cols: 3, rows: 2, gap: 12 });
      let n = 0;
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          n += 1;
          paint(s, `card-${n}`, 'section', r, c, r, c);
        }
      }
      return s;
    }
    const s = createState({ cols: 3, rows: 3, gap: 12 });
    paint(s, 'header', 'header', 0, 0, 0, 2);
    paint(s, 'nav', 'nav', 1, 0, 1, 0);
    paint(s, 'main', 'main', 1, 1, 1, 1);
    paint(s, 'aside', 'aside', 1, 2, 1, 2);
    paint(s, 'footer', 'footer', 2, 0, 2, 2);
    return s;
  }

  // Colour mode, restored by the inline script in index.html before first paint.
  let mode = typeof document !== 'undefined' ? document.documentElement.getAttribute('data-mode') || 'dark' : 'dark';

  const history = new History(buildPreset('classic'));
  let state = history.state;
  let selectedId = null;
  let undoCount = 0;
  let redoCount = 0;
  let outputTab = 'css';
  let viewport = 'desktop';
  let copied = false;
  let drag = null;
  let draftState = null;

  const viewportOptions = [
    { value: 'desktop', label: 'Desktop' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'mobile', label: 'Mobile' },
  ];
  const outputOptions = [
    { value: 'css', label: 'CSS' },
    { value: 'html', label: 'HTML' },
  ];
  const tagOptions = SEMANTIC_TAGS.map((tag) => ({ value: tag, label: `<${tag}>` }));

  $: viewState = draftState ?? state;
  $: names = uniqueNames(viewState);
  $: outputText = outputTab === 'css' ? generateCSS(viewState) : generateHTML(viewState);
  $: selectedArea = selectedId ? state.areas[selectedId] : null;
  $: previewAreas = areaOrder(viewState).map((id) => ({
    id,
    name: names.get(id),
    color: viewState.areas[id].color,
  }));
  $: previewAreasCss = templateRows(viewState)
    .map((row) => `"${row.join(' ')}"`)
    .join(' ');
  $: stackedNames = viewport === 'mobile' ? stackedOrder(viewState) : [];
  $: firstCellKeys = (() => {
    const seen = new Set();
    const first = new Set();
    viewState.cells.forEach((id, index) => {
      if (!id || seen.has(id)) return;
      seen.add(id);
      first.add(index);
    });
    return first;
  })();

  // Inspector fields mirror the selected area, but only resync when the
  // selection or the committed values change, never while typing.
  let nameDraft = '';
  let tagDraft = 'div';
  let syncedKey = '';
  $: {
    const area = selectedId ? state.areas[selectedId] : null;
    const key = `${selectedId ?? ''}:${area?.name ?? ''}:${area?.tag ?? ''}`;
    if (key !== syncedKey) {
      syncedKey = key;
      nameDraft = area?.name ?? '';
      tagDraft = area?.tag ?? 'div';
    }
  }

  // The gap slider is live while sliding and commits on release, so one
  // adjustment costs one undo step. Resync only when the committed gap
  // changed underneath us (undo, preset).
  let gapValue = state.gap;
  let lastGap = state.gap;
  $: if (state.gap !== lastGap) {
    lastGap = state.gap;
    gapValue = state.gap;
  }

  $: if (selectedId && !state.areas[selectedId]) selectedId = null;

  function syncCounts() {
    undoCount = history.undoCount;
    redoCount = history.redoCount;
  }

  // The single door every edit walks through: prune orphans, commit one
  // snapshot, repair the selection, refresh the counters.
  function apply(next, select = selectedId) {
    pruneAreas(next);
    history.commit(next);
    state = history.state;
    selectedId = select && next.areas[select] ? select : null;
    syncCounts();
  }

  function undo() {
    if (history.undo()) {
      state = history.state;
      syncCounts();
    }
  }

  function redo() {
    if (history.redo()) {
      state = history.state;
      syncCounts();
    }
  }

  function deleteSelected() {
    if (!selectedId) return;
    const next = history.state;
    deleteArea(next, selectedId);
    apply(next, null);
  }

  function stepSize(kind, delta) {
    const cols = Math.min(12, Math.max(1, state.cols + (kind === 'cols' ? delta : 0)));
    const rows = Math.min(12, Math.max(1, state.rows + (kind === 'rows' ? delta : 0)));
    if (cols === state.cols && rows === state.rows) return;
    const next = history.state;
    resize(next, cols, rows);
    apply(next);
  }

  function commitName() {
    if (!selectedId || !selectedArea) return;
    const value = nameDraft.trim();
    if (!value || value === selectedArea.name) return;
    const next = history.state;
    next.areas[selectedId].name = value;
    apply(next);
  }

  function commitTag() {
    if (!selectedId || !selectedArea || tagDraft === selectedArea.tag) return;
    const next = history.state;
    next.areas[selectedId].tag = tagDraft;
    apply(next);
  }

  function commitColor(color) {
    if (!selectedId || !selectedArea || color === selectedArea.color) return;
    const next = history.state;
    next.areas[selectedId].color = color;
    apply(next);
  }

  function cellFromPoint(clientX, clientY) {
    const node = document.elementFromPoint(clientX, clientY)?.closest?.('[data-r]');
    return node ? { row: Number(node.dataset.r), col: Number(node.dataset.c) } : null;
  }

  function onPointerDown(event) {
    const cell = cellFromPoint(event.clientX, event.clientY);
    if (!cell) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // A synthetic or already-released pointer needs no capture.
    }
    drag = { anchorR: cell.row, anchorC: cell.col, row: cell.row, col: cell.col, moved: false };
    draftState = null;
  }

  function onPointerMove(event) {
    if (!drag) return;
    const cell = cellFromPoint(event.clientX, event.clientY);
    if (!cell || (cell.row === drag.row && cell.col === drag.col)) return;
    drag.row = cell.row;
    drag.col = cell.col;
    drag.moved = true;
    // Paint on an uncommitted clone: the gesture becomes one snapshot on
    // pointerup, however many cells it crossed.
    const draft = history.state;
    draft.areas[DRAFT_ID] = { id: DRAFT_ID, name: 'new area', tag: 'div', color: DRAFT_COLOR };
    paintRect(draft, drag.anchorR, drag.anchorC, drag.row, drag.col, DRAFT_ID);
    draftState = draft;
  }

  function onPointerUp() {
    if (!drag) return;
    const { anchorR, anchorC, row, col, moved } = drag;
    drag = null;
    draftState = null;
    if (!moved) {
      selectedId = state.cells[anchorR * state.cols + anchorC];
      return;
    }
    const next = history.state;
    const id = createArea(next, {});
    paintRect(next, anchorR, anchorC, row, col, id);
    apply(next, id);
  }

  function onPointerCancel() {
    drag = null;
    draftState = null;
  }

  function selectCell(row, col) {
    selectedId = state.cells[row * state.cols + col];
  }

  function toggleMode() {
    mode = mode === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-mode', mode);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(outputText);
      copied = true;
      setTimeout(() => (copied = false), 1500);
      toast({ title: `${outputTab.toUpperCase()} copied`, duration: 1600 });
    } catch {
      toast({ title: 'Clipboard blocked', tone: 'danger', duration: 2000 });
    }
  }

  function downloadDocument() {
    const blob = new Blob([generateDocument(state)], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gridforge-layout.html';
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Downloaded layout.html', duration: 1500 });
  }

  function handleKeydown(event) {
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      redo();
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) {
      event.preventDefault();
      deleteSelected();
    }
  }

  $: previewWidth = viewport === 'tablet' ? '720px' : viewport === 'mobile' ? '375px' : '100%';
  $: previewNote = viewport === 'tablet' ? 'Tablet width (720px)' : viewport === 'mobile' ? 'Mobile width, stacked' : 'Desktop width';
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="flex min-h-screen flex-col bg-canvas font-mono text-ink">
  <header class="border-b border-line bg-canvas px-3 py-2.5 sm:px-5">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-2.5">
        <span class="text-sm font-semibold sm:text-base">gridforge</span>
        <span class="hidden text-xs text-ink-faint md:inline">| CSS Grid Visual Builder</span>
      </div>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div class="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" class="px-2" on:click={undo} disabled={undoCount === 0} title="Undo (Cmd/Ctrl+Z)">Undo</Button>
          <Button variant="secondary" size="sm" class="px-2" on:click={redo} disabled={redoCount === 0} title="Redo (Cmd/Ctrl+Shift+Z)">Redo</Button>
          <Badge tone="neutral" class="ml-1">{undoCount} / 20</Badge>
        </div>
        <SegmentedControl options={viewportOptions} bind:value={viewport} label="Preview viewport" size="sm" />
        <Button variant="primary" size="sm" on:click={downloadDocument} title="Download a self-contained layout.html with the stylesheet embedded">
          <Download class="h-3.5 w-3.5" />
          <span>Download</span>
        </Button>
        <Button variant="secondary" size="sm" class="px-2" on:click={toggleMode} aria-label="Toggle color mode" title="Toggle light / dark">
          {#if mode === 'light'}
            <Moon class="h-3.5 w-3.5" />
          {:else}
            <Sun class="h-3.5 w-3.5" />
          {/if}
        </Button>
      </div>
    </div>
  </header>

  <main class="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 px-3 py-4 sm:px-5 lg:grid-cols-[250px_minmax(0,1fr)_390px] lg:items-start">
    <aside class="rounded-ui border border-line bg-surface p-3.5" aria-label="Grid controls">
      <h2 class="mb-2.5 text-xs font-semibold uppercase tracking-wider">Grid</h2>
      <div class="mb-2 flex items-center justify-between gap-2">
        <span class="text-xs text-ink-soft">Columns</span>
        <div class="flex items-center gap-1">
          <Button variant="secondary" size="sm" class="px-2" on:click={() => stepSize('cols', -1)} aria-label="Remove a column"><Minus class="h-3.5 w-3.5" /></Button>
          <output class="min-w-6 text-center text-xs tabular-nums" aria-live="polite">{viewState.cols}</output>
          <Button variant="secondary" size="sm" class="px-2" on:click={() => stepSize('cols', 1)} aria-label="Add a column"><Plus class="h-3.5 w-3.5" /></Button>
        </div>
      </div>
      <div class="mb-3 flex items-center justify-between gap-2">
        <span class="text-xs text-ink-soft">Rows</span>
        <div class="flex items-center gap-1">
          <Button variant="secondary" size="sm" class="px-2" on:click={() => stepSize('rows', -1)} aria-label="Remove a row"><Minus class="h-3.5 w-3.5" /></Button>
          <output class="min-w-6 text-center text-xs tabular-nums" aria-live="polite">{viewState.rows}</output>
          <Button variant="secondary" size="sm" class="px-2" on:click={() => stepSize('rows', 1)} aria-label="Add a row"><Plus class="h-3.5 w-3.5" /></Button>
        </div>
      </div>
      <Slider
        label="Gap"
        bind:value={gapValue}
        min={0}
        max={32}
        step={2}
        format={(v) => `${v}px`}
        on:change={(event) => {
          const next = history.state;
          next.gap = event.detail;
          apply(next);
        }}
      />

      <h2 class="mb-2.5 mt-5 text-xs font-semibold uppercase tracking-wider">Presets</h2>
      <div class="space-y-1.5">
        <Button variant="secondary" size="sm" full on:click={() => apply(buildPreset('classic'), null)}>Classic page</Button>
        <Button variant="secondary" size="sm" full on:click={() => apply(buildPreset('sidebar'), null)}>Sidebar</Button>
        <Button variant="secondary" size="sm" full on:click={() => apply(buildPreset('cards'), null)}>Cards</Button>
      </div>
      <div class="mt-3 border-t border-line pt-3">
        <Button
          variant="danger"
          size="sm"
          full
          on:click={() => apply(createState({ cols: state.cols, rows: state.rows, gap: state.gap }), null)}
        >
          Clear areas
        </Button>
      </div>

      <h2 class="mb-2.5 mt-5 text-xs font-semibold uppercase tracking-wider">How to paint</h2>
      <ul class="list-disc space-y-1.5 pl-4 text-xs text-ink-soft">
        <li>Drag across cells to create an area.</li>
        <li>Click an area to select it, then rename, retag or recolor it.</li>
        <li>Dragging over other areas overwrites them.</li>
        <li>Cmd/Ctrl+Z undo, Cmd/Ctrl+Shift+Z redo, Delete removes the selected area.</li>
      </ul>
    </aside>

    <section class="min-w-0 space-y-4" aria-label="Builder canvas and preview">
      <div class="rounded-ui border border-line bg-surface p-3.5">
        <div class="mb-2.5 flex items-center justify-between gap-2">
          <h2 class="text-xs font-semibold uppercase tracking-wider">Canvas</h2>
          <span class="text-xs text-ink-faint">{viewState.cols} × {viewState.rows}</span>
        </div>
        <div
          class="grid touch-none select-none gap-2 rounded-ui bg-canvas p-2.5"
          style="grid-template-columns: repeat({viewState.cols}, minmax(0, 1fr)); gap: {gapValue}px;"
          role="group"
          aria-label="Grid canvas, {viewState.cols} by {viewState.rows}. Drag across cells to create an area, click an area to select it."
          on:pointerdown={onPointerDown}
          on:pointermove={onPointerMove}
          on:pointerup={onPointerUp}
          on:pointercancel={onPointerCancel}
        >
          {#each Array(viewState.rows) as _, r}
            {#each Array(viewState.cols) as _, c}
              {@const id = viewState.cells[r * viewState.cols + c]}
              {@const area = id ? viewState.areas[id] : null}
              <button
                type="button"
                data-r={r}
                data-c={c}
                on:click={() => selectCell(r, c)}
                aria-label="Row {r + 1}, column {c + 1}{area ? `, area ${names.get(id) ?? area.name}` : ', empty'}"
                aria-pressed={selectedId === id && !!id}
                class="flex aspect-[4/3] min-h-11 items-center justify-start rounded-[4px] border border-dashed border-line bg-surface px-2 py-1 text-left transition-colors duration-fast hover:border-ink-soft {selectedId === id && id
                  ? 'outline outline-2 -outline-offset-2 outline-ink'
                  : ''}"
                style={area ? `background: ${area.color};` : ''}
              >
                {#if area && firstCellKeys.has(r * viewState.cols + c)}
                  <span class="truncate text-xs font-semibold" style="color: #1e293b;">{names.get(id) ?? area.name}</span>
                {/if}
              </button>
            {/each}
          {/each}
        </div>

        <div class="mt-3 flex min-h-9 flex-wrap items-end gap-x-3 gap-y-2" aria-live="polite">
          {#if selectedArea}
            <TextField label="Name" variant="boxed" size="sm" bind:value={nameDraft} on:change={commitName} />
            <SelectField label="Tag" variant="boxed" size="sm" options={tagOptions} bind:value={tagDraft} on:change={commitTag} />
            <div class="flex items-center gap-1 pb-0.5" role="group" aria-label="Area color">
              {#each AREA_COLORS as color}
                <button
                  type="button"
                  class="rounded-[6px] border border-line p-0 {color === selectedArea.color ? 'outline outline-2 outline-offset-1 outline-ink' : ''}"
                  style="background: {color}; width: 22px; height: 22px;"
                  aria-label="Color {color}"
                  aria-pressed={color === selectedArea.color}
                  on:click={() => commitColor(color)}
                ></button>
              {/each}
            </div>
            <Button variant="danger" size="sm" on:click={deleteSelected}>
              <Trash2 class="h-3.5 w-3.5" />
              <span>Delete area</span>
            </Button>
          {:else}
            <p class="text-xs text-ink-faint">No area selected. Click an area on the canvas to rename, retag or recolor it.</p>
          {/if}
        </div>
      </div>

      <div class="rounded-ui border border-line bg-surface p-3.5">
        <div class="mb-2.5 flex items-center justify-between gap-2">
          <h2 class="text-xs font-semibold uppercase tracking-wider">Preview</h2>
          <span class="text-xs text-ink-faint">{previewNote}</span>
        </div>
        <div class="overflow-x-auto rounded-ui bg-canvas p-3">
          {#if viewport === 'mobile'}
            <div class="mx-auto grid grid-cols-1 gap-2" style="width: {previewWidth};">
              {#each stackedNames as name}
                {@const area = previewAreas.find((a) => a.name === name)}
                <div class="flex min-h-11 items-center rounded-[6px] px-2.5 py-2 text-xs font-semibold" style="background: {area?.color ?? DRAFT_COLOR}; color: #1e293b;">
                  {name}
                </div>
              {/each}
            </div>
          {:else}
            <div
              class="mx-auto grid"
              style="width: {previewWidth}; grid-template-columns: repeat({viewState.cols}, minmax(0, 1fr)); gap: {gapValue}px; grid-template-areas: {previewAreasCss};"
            >
              {#each previewAreas as area}
                <div
                  class="flex min-h-11 items-center rounded-[6px] px-2.5 py-2 text-xs font-semibold {area.id === selectedId ? 'outline outline-2 -outline-offset-2 outline-ink' : ''}"
                  style="background: {area.color}; color: #1e293b; grid-area: {area.name};"
                >
                  {area.name}
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    </section>

    <section class="min-w-0 rounded-ui border border-line bg-surface p-3.5" aria-label="Generated code">
      <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl options={outputOptions} bind:value={outputTab} label="Output format" size="sm" />
        <Button variant="secondary" size="sm" on:click={copyOutput} title="Copy to clipboard">
          {#if copied}
            <Check class="h-3.5 w-3.5" />
          {:else}
            <Copy class="h-3.5 w-3.5" />
          {/if}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>
      <pre class="max-h-[560px] overflow-auto whitespace-pre rounded-ui bg-canvas p-3 text-xs leading-relaxed text-ink-soft">{outputText}</pre>
      <p class="mt-2 text-xs text-ink-faint">Every edit is a snapshot: up to 20 steps of undo/redo.</p>
    </section>
  </main>

  <Toaster position="bottom-right" />
</div>
