/**
 * Regression guards for security, contract, and reliability fixes.
 * Runs database-free under `npm run test:unit`.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';
process.env.DB_HOST = process.env.DB_HOST || 'localhost';
process.env.DB_USER = process.env.DB_USER || 'root';
process.env.DB_NAME = process.env.DB_NAME || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || '012345678901234567890123456789012';

const ROOT = path.resolve(__dirname, '..', '..');

test('legacy /assets/:file route blocks path traversal', async () => {
  const app = require('../../backend/src/app.js');
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();

  try {
    const res = await new Promise((resolve, reject) => {
      http
        .get(`http://127.0.0.1:${port}/assets/..%2F..%2F..%2Fpackage.json`, (r) => {
          let body = '';
          r.on('data', (c) => {
            body += c;
          });
          r.on('end', () => resolve({ status: r.statusCode, body }));
        })
        .on('error', reject);
    });
    assert.equal(res.status, 404);
    assert.doesNotMatch(res.body, /"kabuyo"/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('admin routes module loads with valid reservation repository import', () => {
  const adminRouter = require('../../backend/src/modules/admin/admin.routes.js');
  assert.equal(typeof adminRouter, 'function');
});

test('auth login dummy bcrypt hash uses full cost-10 60-char hash', async () => {
  const authSrc = fs.readFileSync(
    path.join(ROOT, 'backend/src/modules/users/auth.routes.js'),
    'utf8'
  );
  const match = authSrc.match(/DUMMY_PASSWORD_HASH\s*=\s*'([^']+)'/);
  assert.ok(match, 'DUMMY_PASSWORD_HASH must be defined');
  const dummyHash = match[1];
  assert.equal(dummyHash.length, 60);
  const ok = await bcrypt.compare('any-password', dummyHash);
  assert.equal(ok, false);
});

test('reserve.html associates #terms checkbox with #reserve-form', () => {
  const html = fs.readFileSync(path.join(ROOT, 'frontend/reserve.html'), 'utf8');
  assert.match(html, /id="terms"[^>]*form="reserve-form"/);
});

test('buyer-dashboard.js unwraps reservations.items and reads user.fullName', () => {
  const src = fs.readFileSync(path.join(ROOT, 'frontend/js/pages/buyer-dashboard.js'), 'utf8');
  assert.match(src, /res\s*&&\s*res\.items/);
  assert.match(src, /user\.fullName/);
});

test('signin.js and signup.js restrict ?next= redirects to same origin', () => {
  for (const file of ['frontend/js/pages/signin.js', 'frontend/js/pages/signup.js']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.match(src, /function safeNext/);
    assert.match(src, /url\.origin !== window\.location\.origin/);
  }
});

test('forbidden window.confirm() fallbacks are removed from page scripts', () => {
  for (const file of [
    'frontend/js/components/main.js',
    'frontend/js/pages/admin.js',
    'frontend/js/pages/my-reservations.js',
  ]) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.doesNotMatch(src, /window\.confirm\s*\(/, `${file} must not call window.confirm()`);
  }
});
