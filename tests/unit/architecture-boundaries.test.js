const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'backend', 'src');

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else if (e.name.endsWith('.js')) out.push(full);
  }
  return out;
}

test('domain and application layers do not import adapters or infrastructure', () => {
  const forbidden = [
    /adapters\//,
    /infrastructure\//,
    /shared\/presentation/,
    /mysql2/,
    /pg'/,
    /express/,
    /fs'/,
    /multer/,
  ];
  const files = walk(SRC).filter((f) => /\/(domain|application)\//.test(f.replace(/\\/g, '/')));
  const violations = [];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    const reqs = content.match(/require\([^)]*\)/g) || [];
    for (const r of reqs) {
      for (const pat of forbidden) {
        if (pat.test(r)) violations.push(`${path.relative(ROOT, f)}: ${r}`);
      }
    }
  }
  assert.deepEqual(violations, [], violations.join('\n'));
});
