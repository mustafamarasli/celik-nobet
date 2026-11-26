// Tum kaynak dosyalari sozdizimi acisindan denetlenir (Phaser'a bagli sahneler dahil).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(m?js)$/.test(n)) out.push(p);
  }
  return out;
}

for (const f of [...walk(join(root, 'src')), join(root, 'sw.js'), ...walk(join(root, 'tools'))]) {
  test(`sozdizimi: ${relative(root, f).split(sep).join('/')}`, () => {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  });
}
