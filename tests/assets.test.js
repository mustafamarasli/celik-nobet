// Cevrimdisi listesi (sw.js) ile dosya agaci tutarli mi? Eksik/404 dosya yok mu?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const block = sw.slice(sw.indexOf('const ASSETS = ['), sw.indexOf('];', sw.indexOf('const ASSETS = [')));
const list = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((p) => p !== './');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(relative(root, p).split(sep).join('/'));
  }
  return out;
}

test('sw.js listedeki her dosya mevcut (404 yok)', () => {
  for (const f of list) assert.ok(existsSync(join(root, f)), `eksik: ${f}`);
});

test('src altindaki her JS modulu cevrimdisi listesinde', () => {
  const js = walk(join(root, 'src')).filter((f) => f.endsWith('.js'));
  for (const f of js) assert.ok(list.includes(f), `sw.js listesinde yok: ${f}`);
});

test('index.html sayfasi referansli yollar mevcut', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((p) => !p.startsWith('http'));
  for (const r of refs) assert.ok(existsSync(join(root, r.split('?')[0])), `eksik referans: ${r}`);
});

test('manifest ikonlari mevcut ve goreli', () => {
  const m = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  for (const i of m.icons) assert.ok(existsSync(join(root, i.src)), i.src);
  assert.ok(!m.start_url.startsWith('/'));
});
