// Pure grid model: a state is plain JSON data, so history snapshots are
// deep clones and the tests can run under Node without a DOM.

export const MAX_HISTORY = 20;

export const AREA_COLORS = [
  '#f6c453',
  '#7fc8a9',
  '#6fb1fc',
  '#f28b82',
  '#c3a6e8',
  '#f4a261',
  '#81b29a',
  '#90be6d',
];

export const SEMANTIC_TAGS = ['header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'div'];

// Names suggested for freshly painted areas, in the order a page usually
// gets them. Once exhausted the builder falls back to area-N.
export const SUGGESTED_NAMES = ['header', 'nav', 'main', 'aside', 'footer', 'section', 'article'];

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function createState({ cols = 4, rows = 3, gap = 16, container = 'layout' } = {}) {
  return {
    cols,
    rows,
    gap,
    container,
    nextId: 1,
    cells: Array.from({ length: cols * rows }, () => null),
    areas: {},
  };
}

export function cellIndex(state, row, col) {
  return row * state.cols + col;
}

export function areaAt(state, row, col) {
  if (row < 0 || col < 0 || row >= state.rows || col >= state.cols) return null;
  return state.cells[cellIndex(state, row, col)];
}

export function createArea(state, { name, tag = 'div', color } = {}) {
  const id = `a${state.nextId}`;
  state.nextId += 1;
  const colorIndex = color === undefined ? (state.nextId - 2) % AREA_COLORS.length : color;
  state.areas[id] = {
    id,
    name: name || suggestName(state),
    tag: SEMANTIC_TAGS.includes(tag) ? tag : 'div',
    color: AREA_COLORS[((colorIndex % AREA_COLORS.length) + AREA_COLORS.length) % AREA_COLORS.length],
  };
  return id;
}

export function suggestName(state) {
  const taken = new Set(Object.values(state.areas).map((area) => sanitizeName(area.name, '')));
  for (const candidate of SUGGESTED_NAMES) {
    if (!taken.has(candidate)) return candidate;
  }
  let n = 1;
  while (taken.has(`area-${n}`)) n += 1;
  return `area-${n}`;
}

// Paints the rectangle between the two corners (inclusive) with an area id,
// overwriting whatever was there. Mutates the given state: callers clone
// first and commit the clone, which is what keeps snapshots clean.
export function paintRect(state, rowA, colA, rowB, colB, areaId) {
  const r1 = Math.max(0, Math.min(rowA, rowB));
  const r2 = Math.min(state.rows - 1, Math.max(rowA, rowB));
  const c1 = Math.max(0, Math.min(colA, colB));
  const c2 = Math.min(state.cols - 1, Math.max(colA, colB));
  for (let r = r1; r <= r2; r += 1) {
    for (let c = c1; c <= c2; c += 1) {
      state.cells[cellIndex(state, r, c)] = areaId;
    }
  }
  return state;
}

export function deleteArea(state, areaId) {
  delete state.areas[areaId];
  state.cells = state.cells.map((cell) => (cell === areaId ? null : cell));
  return state;
}

export function resize(state, cols, rows) {
  const next = createState({ cols, rows, gap: state.gap, container: state.container });
  next.areas = cloneState(state.areas);
  next.nextId = state.nextId;
  for (let r = 0; r < Math.min(rows, state.rows); r += 1) {
    for (let c = 0; c < Math.min(cols, state.cols); c += 1) {
      next.cells[cellIndex(next, r, c)] = areaAt(state, r, c);
    }
  }
  state.cols = next.cols;
  state.rows = next.rows;
  state.cells = next.cells;
  return state;
}

// Turns any user typed name into a CSS identifier fragment. The builder
// renames by the cell, the stylesheet renames by this, so the two can never
// disagree about what class an area gets.
export function sanitizeName(name, fallback = 'area') {
  const cleaned = String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1');
  return cleaned || fallback;
}

// Final class names for every area: sanitized, then made unique with a
// numeric suffix so a stylesheet never gets two areas claiming one class.
export function uniqueNames(state) {
  const used = new Map();
  const result = new Map();
  for (const id of areaOrder(state)) {
    const base = sanitizeName(state.areas[id]?.name, 'area');
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    result.set(id, count === 1 ? base : `${base}-${count}`);
  }
  // Areas that own no cells (deleted from the grid but not yet cleaned up)
  // still take part so their output stays stable.
  for (const id of Object.keys(state.areas)) {
    if (result.has(id)) continue;
    const base = sanitizeName(state.areas[id].name, 'area');
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    result.set(id, count === 1 ? base : `${base}-${count}`);
  }
  return result;
}

// Area ids in reading order: first appearance scanning top to bottom, left
// to right. This is the order the responsive single-column fallback uses.
export function areaOrder(state) {
  const seen = new Set();
  const order = [];
  for (const cell of state.cells) {
    if (cell && state.areas[cell] && !seen.has(cell)) {
      seen.add(cell);
      order.push(cell);
    }
  }
  return order;
}

export function templateRows(state) {
  const names = uniqueNames(state);
  const rows = [];
  for (let r = 0; r < state.rows; r += 1) {
    const row = [];
    for (let c = 0; c < state.cols; c += 1) {
      const id = areaAt(state, r, c);
      row.push(id && names.has(id) ? names.get(id) : '.');
    }
    rows.push(row);
  }
  return rows;
}

// Removes areas that no longer own a cell, returning a new state. The
// canvas never leaves orphans behind, but a state loaded from elsewhere
// might, and orphan areas would otherwise emit dead CSS rules.
export function pruneAreas(state) {
  const owned = new Set(state.cells.filter(Boolean));
  for (const id of Object.keys(state.areas)) {
    if (!owned.has(id)) delete state.areas[id];
  }
  return state;
}
