import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateLevel } from '../src/core/level.js';
import { Grid } from '../src/core/grid.js';
import { reachableSet } from '../src/core/astar.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'levels');
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

test('8 gorev dosyasi var', () => {
  assert.equal(files.length, 8);
});

for (const f of files) {
  const lv = JSON.parse(readFileSync(join(dir, f), 'utf8'));

  test(`${f}: sema dogrulamasi gecer`, () => {
    const v = validateLevel(lv);
    assert.deepEqual(v.hatalar, []);
    assert.equal(v.ok, true);
  });

  test(`${f}: baslangictan 3 kuleye ve tahliyeye yol var`, () => {
    const g = new Grid(lv.harita);
    const can = reachableSet(g, { c: lv.baslangic.x, r: lv.baslangic.y });
    for (const k of lv.kuleler) assert.ok(can(k.x, k.y), `kule (${k.x},${k.y}) erisilemez`);
    assert.ok(can(lv.tahliye.x, lv.tahliye.y), 'tahliye erisilemez');
  });

  test(`${f}: dusmanlar ve takviyeler gecilebilir karolarda`, () => {
    const g = new Grid(lv.harita);
    for (const d of lv.dusmanlar) assert.ok(g.isWalkable(d.x, d.y), `dusman (${d.x},${d.y})`);
    for (const p of lv.takviyeler) assert.ok(g.isWalkable(p.x, p.y), `takviye (${p.x},${p.y})`);
  });
}

test('zorluk artar: son gorev ilkinden fazla dusman icerir', () => {
  const first = JSON.parse(readFileSync(join(dir, files[0]), 'utf8'));
  const last = JSON.parse(readFileSync(join(dir, files.at(-1)), 'utf8'));
  assert.ok(last.dusmanlar.length > first.dusmanlar.length);
});

test('validateLevel: gecersiz veriyi yakalar', () => {
  assert.equal(validateLevel({}).ok, false);
  const lv = JSON.parse(readFileSync(join(dir, files[0]), 'utf8'));
  lv.harita[5] = lv.harita[5].slice(0, 10);
  assert.equal(validateLevel(lv).ok, false);
});
