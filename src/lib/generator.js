// Pure state → CSS / HTML generation. No DOM in here: the same functions
// feed the live output panes, the download, and the unit tests.

import { areaOrder, templateRows, uniqueNames } from './grid.js';

export function generateCSS(state) {
  const container = state.container || 'layout';
  const names = uniqueNames(state);
  const rows = templateRows(state);
  const order = areaOrder(state);

  const areas = rows.map((row) => `    "${row.join(' ')}"`).join('\n');
  const lines = [
    `.${container} {`,
    '  display: grid;',
    `  grid-template-columns: repeat(${state.cols}, 1fr);`,
    `  grid-template-rows: repeat(${state.rows}, auto);`,
    `  gap: ${state.gap}px;`,
    '  grid-template-areas:',
    areas + ';',
    '}',
    '',
  ];

  for (const id of order) {
    lines.push(`.${names.get(id)} {`, `  grid-area: ${names.get(id)};`, '}', '');
  }

  if (order.length) {
    lines.push('@media (max-width: 640px) {', `  .${container} {`, '    grid-template-columns: 1fr;', '    grid-template-areas:');
    lines.push(order.map((id) => `      "${names.get(id)}"`).join('\n') + ';');
    lines.push('  }', '}', '');
  }

  return lines.join('\n').trimEnd() + '\n';
}

export function generateHTML(state) {
  const container = state.container || 'layout';
  const names = uniqueNames(state);
  const order = areaOrder(state);
  const items = order.map((id) => {
    const area = state.areas[id];
    const tag = area.tag || 'div';
    const name = names.get(id);
    return `  <${tag} class="${name}">${name}</${tag}>`;
  });
  return [`<div class="${container}">`, ...items, '</div>', ''].join('\n');
}

// A single self-contained file for download: the generated stylesheet in a
// style block above the markup, so the result works opened straight from
// disk with no build step of its own.
export function generateDocument(state) {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>Layout</title>',
    '<style>',
    generateCSS(state).trimEnd(),
    '</style>',
    '</head>',
    '<body>',
    generateHTML(state).trimEnd(),
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

// The layout as a flat list for narrow viewports: the same reading order
// the generated media query falls back to.
export function stackedOrder(state) {
  const names = uniqueNames(state);
  return areaOrder(state).map((id) => names.get(id));
}
