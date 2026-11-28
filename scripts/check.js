#!/usr/bin/env node
/**
 * Syntax check every JavaScript file we ship (server, scripts, browser).
 *
 * `node --check` parses without running, so it catches a stray bracket in a
 * browser file that no test would otherwise load. Used by CI and runnable
 * locally with `npm run check`.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set([
  'node_modules',
  '.git',
  'uploads',
  '.opencode',
  '.agents',
  '.claude',
  '.obsidian',
  '.gemini',
  '.codex',
  'dist',
  'build',
]);
const EXT = new Set(['.js', '.cjs', '.mjs']);

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXT.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

const files = walk(ROOT, []).filter((file) => !file.includes(`${path.sep}node_modules${path.sep}`));
const failed = [];

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed.push({
      file: path.relative(ROOT, file),
      message: String(err.stderr || err.message).split('\n')[0],
    });
  }
}

console.log(`Checked ${files.length} JavaScript file(s).`);
failed.forEach((item) => console.log(`  FAILED ${item.file}\n         ${item.message}`));

if (failed.length) {
  console.log(`\n${failed.length} file(s) do not parse.\n`);
  process.exit(1);
}

console.log('All files parse.\n');
