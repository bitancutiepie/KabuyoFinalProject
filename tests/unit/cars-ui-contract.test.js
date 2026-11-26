const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const carsGlassCss = fs.readFileSync(
  path.join(__dirname, '../../frontend/css/pages/cars-glass.css'),
  'utf8'
);

test('spec-pill-option styles both radio and checkbox inputs cleanly without native overlap', () => {
  assert.match(
    carsGlassCss,
    /\.spec-pill-option\s+input\[type='radio'\],\s*\.spec-pill-option\s+input\[type='checkbox'\]/,
    'cars-glass.css must hide both radio and checkbox inputs inside .spec-pill-option'
  );
  assert.match(
    carsGlassCss,
    /\.spec-pill-option:has\(input:checked\)/,
    'cars-glass.css must style checked state for both radio and checkbox'
  );
  assert.match(
    carsGlassCss,
    /\.spec-pill-option:has\(input:focus-visible\)/,
    'cars-glass.css must style focus-visible state for both radio and checkbox'
  );
});

test('cars page has bottom clearance so docked-compare-drawer does not overlap pagination-bar or filters', () => {
  assert.match(
    carsGlassCss,
    /#pagination-bar\s*\{[^}]*margin-bottom:\s*(9[6-9]|1[0-9]{2})px/,
    '#pagination-bar must have >= 96px margin-bottom to clear .docked-compare-drawer'
  );
  assert.match(
    carsGlassCss,
    /\.filters-sidebar\s*\{[^}]*max-height:\s*calc\(100vh\s*-\s*2[0-9]{2}px\)/,
    '.filters-sidebar must reserve bottom viewport height for .docked-compare-drawer'
  );
  assert.match(
    carsGlassCss,
    /\.filters-sidebar\s*\{[^}]*padding-bottom:\s*(2[0-9]|3[0-9]|[4-9][0-9]|1[0-9]{2})px/,
    '.filters-sidebar must have bottom padding'
  );
});

test('renderPagination binds click handlers to the rendered button[data-page] elements', () => {
  const carsJs = fs.readFileSync(
    path.join(__dirname, '../../frontend/js/pages/cars.js'),
    'utf8'
  );
  assert.match(
    carsJs,
    /host\.querySelectorAll\(['"]button\[data-page\]['"]\)/,
    'renderPagination must bind click listeners to button[data-page] (matching .page-arrow and .page-num)'
  );
});
