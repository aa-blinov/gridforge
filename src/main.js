import './style.css';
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
} from './lib/grid.js';
import { History } from './lib/history.js';
import { generateCSS, generateHTML, generateDocument, stackedOrder } from './lib/generator.js';

const DRAFT_ID = '__draft__';
const DRAFT_COLOR = '#cbd5e1';

const el = (id) => document.getElementById(id);
const canvasEl = el('canvas');
const inspectorEl = el('inspector');
const previewEl = el('preview');
const outputEl = el('output');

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

const history = new History(buildPreset('classic'));
let selectedId = null;
let outputTab = 'css';
let viewport = 'desktop';
let drag = null; // { anchorR, anchorC, row, col, moved }
let gapDraft = null;

function currentState() {
  return history.state;
}

function draftState() {
  if (!drag || !drag.moved) return null;
  const draft = currentState();
  if (!draft.areas[DRAFT_ID]) {
    draft.areas[DRAFT_ID] = { id: DRAFT_ID, name: 'new area', tag: 'div', color: DRAFT_COLOR };
  }
  paintRect(draft, drag.anchorR, drag.anchorC, drag.row, drag.col, DRAFT_ID);
  return draft;
}

function apply(next, { select = selectedId } = {}) {
  pruneAreas(next);
  history.commit(next);
  selectedId = select && next.areas[select] ? select : null;
  gapDraft = null;
  render();
}

function renderCanvas(state) {
  const gap = gapDraft ?? state.gap;
  canvasEl.style.gridTemplateColumns = `repeat(${state.cols}, 1fr)`;
  canvasEl.style.gap = `${gap}px`;
  canvasEl.textContent = '';
  const names = uniqueNames(state);
  const labeled = new Set();
  for (let r = 0; r < state.rows; r += 1) {
    for (let c = 0; c < state.cols; c += 1) {
      const id = state.cells[r * state.cols + c];
      const area = id ? state.areas[id] : null;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell' + (id === selectedId && id ? ' cell-selected' : '');
      cell.dataset.r = String(r);
      cell.dataset.c = String(c);
      if (area) cell.style.background = area.color;
      const label = area && id && !labeled.has(id) ? names.get(id) : null;
      if (label) {
        labeled.add(id);
        const span = document.createElement('span');
        span.className = 'cell-label';
        span.textContent = label;
        cell.append(span);
      }
      cell.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}${area ? `, area ${names.get(id) ?? area.name}` : ', empty'}`);
      canvasEl.append(cell);
    }
  }
}

function renderInspector(state) {
  const area = selectedId ? state.areas[selectedId] : null;
  inspectorEl.textContent = '';
  if (!area) {
    const hint = document.createElement('p');
    hint.className = 'muted';
    hint.textContent = 'No area selected. Click an area on the canvas to rename, retag or recolor it.';
    inspectorEl.append(hint);
    return;
  }

  const nameLabel = document.createElement('label');
  nameLabel.textContent = 'Name ';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.value = area.name;
  nameInput.setAttribute('aria-label', 'Area name');
  nameInput.addEventListener('change', () => {
    const next = currentState();
    const target = next.areas[selectedId];
    const value = nameInput.value.trim();
    if (target && value && value !== target.name) {
      target.name = value;
      apply(next);
    } else if (target) {
      nameInput.value = target.name;
    }
  });
  nameLabel.append(nameInput);

  const tagLabel = document.createElement('label');
  tagLabel.textContent = 'Tag ';
  const tagSelect = document.createElement('select');
  tagSelect.setAttribute('aria-label', 'HTML tag');
  for (const tag of SEMANTIC_TAGS) {
    const option = document.createElement('option');
    option.value = tag;
    option.textContent = `<${tag}>`;
    if (tag === area.tag) option.selected = true;
    tagSelect.append(option);
  }
  tagSelect.addEventListener('change', () => {
    const next = currentState();
    if (next.areas[selectedId]) {
      next.areas[selectedId].tag = tagSelect.value;
      apply(next);
    }
  });
  tagLabel.append(tagSelect);

  const swatches = document.createElement('span');
  swatches.className = 'swatches';
  swatches.setAttribute('role', 'group');
  swatches.setAttribute('aria-label', 'Area color');
  for (const color of AREA_COLORS) {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.className = 'swatch' + (color === area.color ? ' swatch-active' : '');
    swatch.style.background = color;
    swatch.setAttribute('aria-label', `Color ${color}`);
    swatch.setAttribute('aria-pressed', String(color === area.color));
    swatch.addEventListener('click', () => {
      const next = currentState();
      if (next.areas[selectedId]) {
        next.areas[selectedId].color = color;
        apply(next);
      }
    });
    swatches.append(swatch);
  }

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'btn btn-danger';
  del.textContent = 'Delete area';
  del.addEventListener('click', deleteSelected);

  inspectorEl.append(nameLabel, tagLabel, swatches, del);
}

function deleteSelected() {
  if (!selectedId) return;
  const next = currentState();
  deleteArea(next, selectedId);
  apply(next, { select: null });
}

function renderPreview(state) {
  const names = uniqueNames(state);
  previewEl.textContent = '';
  const byId = new Map(Object.keys(state.areas).map((id) => [id, state.areas[id]]));

  if (viewport === 'mobile') {
    previewEl.className = 'preview preview-stacked';
    previewEl.style.gridTemplateAreas = '';
    previewEl.style.gridTemplateColumns = '';
    for (const name of stackedOrder(state)) {
      const area = [...byId.values()].find((a) => names.get(a.id) === name);
      const box = document.createElement('div');
      box.className = 'preview-box';
      box.style.background = area?.color ?? DRAFT_COLOR;
      box.textContent = name;
      previewEl.append(box);
    }
    el('preview-note').textContent = 'Mobile width, stacked';
    return;
  }

  previewEl.className = 'preview';
  const rows = [];
  for (let r = 0; r < state.rows; r += 1) {
    const row = [];
    for (let rem = 0; rem < state.cols; rem += 1) {
      const id = state.cells[r * state.cols + rem];
      row.push(id && names.has(id) ? `"${names.get(id)}"` : '.');
    }
    rows.push(row.join(' '));
  }
  previewEl.style.gridTemplateColumns = `repeat(${state.cols}, 1fr)`;
  previewEl.style.gap = `${gapDraft ?? state.gap}px`;
  previewEl.style.gridTemplateAreas = rows.map((row) => `"${row.replace(/"/g, '')}"`).join(' ');

  const seen = new Set();
  for (const id of state.cells) {
    if (!id || seen.has(id) || !byId.has(id)) continue;
    seen.add(id);
    const box = document.createElement('div');
    box.className = 'preview-box' + (id === selectedId ? ' preview-box-selected' : '');
    box.style.background = byId.get(id).color;
    box.style.gridArea = names.get(id);
    box.textContent = names.get(id);
    previewEl.append(box);
  }
  el('preview-note').textContent = viewport === 'tablet' ? 'Tablet width (720px)' : 'Desktop width';
}

function renderOutput(state) {
  outputEl.textContent = outputTab === 'css' ? generateCSS(state) : generateHTML(state);
}

function render() {
  const state = draftState() ?? currentState();
  if (selectedId && !history.state.areas[selectedId]) selectedId = null;
  renderCanvas(state);
  renderPreview(state);
  renderOutput(state);
  renderInspector(currentState());

  el('cols-value').textContent = String(state.cols);
  el('rows-value').textContent = String(state.rows);
  el('canvas-size').textContent = `${state.cols} × ${state.rows}`;
  const gap = gapDraft ?? state.gap;
  el('gap-value').textContent = `${gap}px`;
  const gapInput = el('gap-input');
  if (document.activeElement !== gapInput) gapInput.value = String(gap);

  el('undo-btn').disabled = !history.canUndo;
  el('redo-btn').disabled = !history.canRedo;
  el('history-count').textContent = `${history.undoCount} / ${history.limit}`;
}

function cellFromEvent(event) {
  const node = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('[data-r]');
  if (!node || !canvasEl.contains(node)) return null;
  return { row: Number(node.dataset.r), col: Number(node.dataset.c) };
}

canvasEl.addEventListener('pointerdown', (event) => {
  const cell = cellFromEvent(event);
  if (!cell) return;
  event.preventDefault();
  try {
    canvasEl.setPointerCapture?.(event.pointerId);
  } catch {
    // A synthetic or already-released pointer needs no capture.
  }
  drag = { anchorR: cell.row, anchorC: cell.col, row: cell.row, col: cell.col, moved: false };
});

canvasEl.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const cell = cellFromEvent(event);
  if (!cell) return;
  if (cell.row !== drag.row || cell.col !== drag.col) {
    drag.row = cell.row;
    drag.col = cell.col;
    drag.moved = true;
    render();
  }
});

canvasEl.addEventListener('pointerup', () => {
  if (!drag) return;
  const { anchorR, anchorC, row, col, moved } = drag;
  drag = null;
  if (!moved) {
    const state = currentState();
    selectedId = state.cells[anchorR * state.cols + anchorC];
    render();
    return;
  }
  const next = currentState();
  const id = createArea(next, {});
  paintRect(next, anchorR, anchorC, row, col, id);
  apply(next, { select: id });
});

canvasEl.addEventListener('pointercancel', () => {
  drag = null;
  render();
});

function stepSize(kind, delta) {
  const state = currentState();
  const cols = Math.min(12, Math.max(1, state.cols + (kind === 'cols' ? delta : 0)));
  const rows = Math.min(12, Math.max(1, state.rows + (kind === 'rows' ? delta : 0)));
  if (cols === state.cols && rows === state.rows) return;
  const next = currentState();
  resize(next, cols, rows);
  apply(next);
}

el('cols-minus').addEventListener('click', () => stepSize('cols', -1));
el('cols-plus').addEventListener('click', () => stepSize('cols', 1));
el('rows-minus').addEventListener('click', () => stepSize('rows', -1));
el('rows-plus').addEventListener('click', () => stepSize('rows', 1));

el('gap-input').addEventListener('input', (event) => {
  gapDraft = Number(event.target.value);
  renderCanvas(currentState());
  renderPreview(currentState());
  el('gap-value').textContent = `${gapDraft}px`;
});
el('gap-input').addEventListener('change', (event) => {
  const next = currentState();
  next.gap = Number(event.target.value);
  apply(next);
});

document.querySelectorAll('[data-preset]').forEach((button) => {
  button.addEventListener('click', () => apply(buildPreset(button.dataset.preset), { select: null }));
});

el('clear-btn').addEventListener('click', () => {
  const state = currentState();
  apply(createState({ cols: state.cols, rows: state.rows, gap: state.gap }), { select: null });
});

el('undo-btn').addEventListener('click', () => {
  history.undo();
  gapDraft = null;
  render();
});
el('redo-btn').addEventListener('click', () => {
  history.redo();
  gapDraft = null;
  render();
});

el('viewport-toggle').addEventListener('click', (event) => {
  const button = event.target.closest('[data-viewport]');
  if (!button) return;
  viewport = button.dataset.viewport;
  document.querySelectorAll('#viewport-toggle [data-viewport]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b === button));
  });
  previewEl.style.width = viewport === 'tablet' ? '720px' : viewport === 'mobile' ? '375px' : '';
  render();
});

el('output-tabs').addEventListener('click', (event) => {
  const button = event.target.closest('[data-tab]');
  if (!button) return;
  outputTab = button.dataset.tab;
  document.querySelectorAll('#output-tabs [data-tab]').forEach((b) => {
    b.setAttribute('aria-selected', String(b === button));
  });
  renderOutput(currentState());
});

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

el('copy-btn').addEventListener('click', async () => {
  const state = currentState();
  const ok = await copyText(outputTab === 'css' ? generateCSS(state) : generateHTML(state));
  el('copy-status').textContent = ok ? `Copied ${outputTab.toUpperCase()}.` : 'Copy failed in this browser.';
});

el('download-btn').addEventListener('click', () => {
  const blob = new Blob([generateDocument(currentState())], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'gridforge-layout.html';
  link.click();
  URL.revokeObjectURL(url);
});

window.addEventListener('keydown', (event) => {
  const target = event.target;
  const typing = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
  const mod = event.metaKey || event.ctrlKey;
  if (mod && event.key.toLowerCase() === 'z') {
    if (typing) return;
    event.preventDefault();
    if (event.shiftKey) history.redo();
    else history.undo();
    gapDraft = null;
    render();
    return;
  }
  if (mod && event.key.toLowerCase() === 'y' && !typing) {
    event.preventDefault();
    history.redo();
    gapDraft = null;
    render();
    return;
  }
  if ((event.key === 'Delete' || event.key === 'Backspace') && !typing && selectedId) {
    event.preventDefault();
    deleteSelected();
  }
});

render();
