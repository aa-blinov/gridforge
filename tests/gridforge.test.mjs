// Unit tests for the pure model, the history stack, and the generators.
// Run with plain Node: node tests/gridforge.test.mjs

import assert from 'node:assert/strict';
import {
  MAX_HISTORY,
  createState,
  createArea,
  paintRect,
  deleteArea,
  resize,
  sanitizeName,
  templateRows,
  pruneAreas,
  cloneState,
} from '../src/lib/grid.js';
import { History } from '../src/lib/history.js';
import { generateCSS, generateHTML, generateDocument } from '../src/lib/generator.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

function classicPage() {
  const state = createState({ cols: 3, rows: 3, gap: 12 });
  const paint = (name, r1, c1, r2, c2) => {
    const id = createArea(state, { name });
    paintRect(state, r1, c1, r2, c2, id);
    return id;
  };
  paint('header', 0, 0, 0, 2);
  paint('nav', 1, 0, 1, 0);
  paint('main', 1, 1, 1, 1);
  paint('aside', 1, 2, 1, 2);
  paint('footer', 2, 0, 2, 2);
  return state;
}

check('template areas come out in reading order with dots for empty cells', () => {
  const state = classicPage();
  assert.deepEqual(templateRows(state), [
    ['header', 'header', 'header'],
    ['nav', 'main', 'aside'],
    ['footer', 'footer', 'footer'],
  ]);

  const sparse = createState({ cols: 3, rows: 2 });
  const id = createArea(sparse, { name: 'hero' });
  paintRect(sparse, 0, 1, 0, 1, id);
  assert.deepEqual(templateRows(sparse), [
    ['.', 'hero', '.'],
    ['.', '.', '.'],
  ]);
});

check('painting a rectangle overwrites what was there', () => {
  const state = classicPage();
  const id = createArea(state, { name: 'banner' });
  paintRect(state, 0, 0, 1, 0, id);
  assert.equal(templateRows(state)[0][0], 'banner');
  assert.equal(templateRows(state)[1][0], 'banner');
  assert.equal(templateRows(state)[1][1], 'main');
});

check('deleteArea clears cells and resize keeps the overlap', () => {
  const state = classicPage();
  const main = Object.values(state.areas).find((a) => a.name === 'main');
  deleteArea(state, main.id);
  assert.equal(templateRows(state)[1][1], '.');

  resize(state, 2, 2);
  assert.equal(state.cols, 2);
  assert.deepEqual(templateRows(state), [
    ['header', 'header'],
    ['nav', '.'],
  ]);
});

check('names are sanitized and made unique for the stylesheet', () => {
  assert.equal(sanitizeName('My Area!'), 'my-area');
  assert.equal(sanitizeName('  '), 'area');
  assert.equal(sanitizeName('2col'), '_2col');

  const state = createState({ cols: 2, rows: 1 });
  const a = createArea(state, { name: 'Main Content' });
  const b = createArea(state, { name: 'main content' });
  paintRect(state, 0, 0, 0, 0, a);
  paintRect(state, 0, 1, 0, 1, b);
  assert.deepEqual(templateRows(state), [['main-content', 'main-content-2']]);
});

check('pruneAreas drops areas that own no cells', () => {
  const state = createState({ cols: 2, rows: 1 });
  createArea(state, { name: 'orphan' });
  assert.equal(Object.keys(state.areas).length, 1);
  pruneAreas(state);
  assert.equal(Object.keys(state.areas).length, 0);
});

check('suggested names walk the semantic list, then fall back to area-N', () => {
  const state = createState();
  assert.equal(createArea(state, {}), 'a1');
  assert.equal(state.areas.a1.name, 'header');
  assert.equal(state.areas[createArea(state, {})].name, 'nav');
});

check('history commits, undoes and redoes whole snapshots', () => {
  const history = new History(createState({ cols: 2, rows: 1 }));
  assert.equal(history.canUndo, false);
  assert.equal(history.undo(), null);

  const draft = history.state;
  const id = createArea(draft, { name: 'hero' });
  paintRect(draft, 0, 0, 0, 1, id);
  history.commit(draft);
  assert.equal(history.canUndo, true);
  assert.equal(history.undoCount, 1);

  const undone = history.undo();
  assert.deepEqual(templateRows(undone), [['.', '.']]);

  const redone = history.redo();
  assert.deepEqual(templateRows(redone), [['hero', 'hero']]);
  assert.equal(history.canRedo, false);
});

check('a new edit after undo discards the redo branch', () => {
  const history = new History(createState({ cols: 1, rows: 1 }));
  let draft = history.state;
  paintRect(draft, 0, 0, 0, 0, createArea(draft, { name: 'one' }));
  history.commit(draft);
  history.undo();

  draft = history.state;
  paintRect(draft, 0, 0, 0, 0, createArea(draft, { name: 'two' }));
  history.commit(draft);
  assert.equal(history.canRedo, false);
  assert.deepEqual(templateRows(history.state), [['two']]);
});

check('history is capped at 20 steps', () => {
  const history = new History(createState({ cols: 1, rows: 1 }));
  for (let i = 0; i < MAX_HISTORY + 5; i += 1) {
    const draft = history.state;
    draft.gap = i;
    history.commit(draft);
  }
  assert.equal(history.undoCount, MAX_HISTORY);
  for (let i = 0; i < MAX_HISTORY; i += 1) history.undo();
  assert.equal(history.canUndo, false);
  assert.equal(history.undo(), null);
});

check('snapshots are isolated from later mutation of the draft', () => {
  const history = new History(createState({ cols: 1, rows: 1 }));
  const draft = history.state;
  draft.cells[0] = 'tampered';
  // Mutating the handed-out copy before commit is the normal flow; the
  // snapshot it came from must not move.
  assert.equal(history.state.cells[0], null);

  const committed = history.state;
  history.commit(committed);
  committed.cells[0] = 'tampered-again';
  assert.equal(history.state.cells[0], null);
  assert.equal(cloneState(history.state).cells[0], null);
});

check('generated CSS has template areas and a single-column media query', () => {
  const css = generateCSS(classicPage());
  assert.match(css, /\.layout \{/);
  assert.match(css, /grid-template-columns: repeat\(3, 1fr\);/);
  assert.match(css, /"header header header"/);
  assert.match(css, /"nav main aside"/);
  assert.match(css, /\.main \{\n {2}grid-area: main;\n\}/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(css, /"header"\n {6}"nav"/);
  assert.ok(css.endsWith('\n'));
});

check('generated HTML uses the area tags and classes', () => {
  const state = classicPage();
  state.areas[Object.keys(state.areas)[0]].tag = 'header';
  const html = generateHTML(state);
  assert.match(html, /<div class="layout">/);
  assert.match(html, /<header class="header">header<\/header>/);
  assert.match(html, /<\/div>\n$/);
});

check('the downloadable document embeds the CSS above the markup', () => {
  const doc = generateDocument(classicPage());
  assert.match(doc, /<!doctype html>/);
  assert.ok(doc.indexOf('<style>') < doc.indexOf('<div class="layout">'));
  assert.match(doc, /grid-template-areas:/);
});

check('an empty grid still generates valid CSS with dot cells', () => {
  const css = generateCSS(createState({ cols: 2, rows: 2 }));
  assert.match(css, /"\. \."/);
  assert.doesNotMatch(css, /@media/);
});

console.log(`\nAll ${passed} checks passed.`);
