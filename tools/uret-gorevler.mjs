// Gorev JSON'larini uretir: node tools/uret-gorevler.mjs
// Her gorev sabit tohum + elle belirlenen parametrelerle uretilir; sonuc
// validateLevel ile dogrulanir (tum hedeflere baslangictan yol olmali).
// Uretilen dosyalari dogrudan duzenleyebilirsiniz; test ayni kurallari denetler.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRng } from '../src/core/rng.js';
import { validateLevel } from '../src/core/level.js';
import { COLS, ROWS } from '../src/config/balance.js';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'levels');
mkdirSync(outDir, { recursive: true });

const LEVELS = [
  { id: 1, ad: 'Kuzey Vadisi',     zorluk: 1, seed: 101, mud: 3, rocks: 10, bags: 3, roads: 1, enemies: { gozcu: 2 },                     pickups: ['tamir', 'sis'] },
  { id: 2, ad: 'Kum Tepeleri',   zorluk: 1, seed: 202, mud: 4, rocks: 12, bags: 4, roads: 1, enemies: { gozcu: 2, avci: 1 },            pickups: ['tamir', 'hizli'] },
  { id: 3, ad: 'Çamur Geçidi',   zorluk: 2, seed: 303, mud: 7, rocks: 14, bags: 4, roads: 1, enemies: { gozcu: 2, avci: 2 },            pickups: ['tamir', 'sis', 'hizli'] },
  { id: 4, ad: 'Asfalt Hattı',   zorluk: 2, seed: 404, mud: 3, rocks: 14, bags: 5, roads: 3, enemies: { avci: 2, gozcu: 2, taret: 1 },  pickups: ['tamir', 'sis'] },
  { id: 5, ad: 'Taş Ocağı',      zorluk: 3, seed: 505, mud: 4, rocks: 20, bags: 5, roads: 2, enemies: { avci: 3, taret: 1 },            pickups: ['tamir', 'hizli', 'sis'] },
  { id: 6, ad: 'Demir Geçit',    zorluk: 3, seed: 606, mud: 5, rocks: 20, bags: 6, roads: 2, enemies: { avci: 3, taret: 2, agir: 1 },   pickups: ['tamir', 'sis', 'tamir'] },
  { id: 7, ad: 'Gece Sırtı',     zorluk: 4, seed: 707, mud: 6, rocks: 22, bags: 6, roads: 2, enemies: { gozcu: 3, avci: 2, taret: 2, agir: 1 }, pickups: ['tamir', 'hizli', 'sis'] },
  { id: 8, ad: 'Son Siper',      zorluk: 5, seed: 808, mud: 7, rocks: 24, bags: 7, roads: 2, enemies: { gozcu: 3, avci: 3, taret: 2, agir: 2 }, pickups: ['tamir', 'sis', 'hizli'] },
];

function emptyGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
}

function blob(g, rng, cx, cy, rad, ch, overwrite = (cur) => cur !== '#') {
  for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
    if (dc * dc + dr * dr > rad * rad + rng.int(0, 2)) continue;
    const c = cx + dc, r = cy + dr;
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
    if (overwrite(g[r][c])) g[r][c] = ch;
  }
}

function road(g, rng) {
  let c = rng.int(5, COLS - 6), r = ROWS - 1;
  const steps = rng.int(55, 80);
  for (let i = 0; i < steps && r > 0; i++) {
    blob(g, rng, c, r, 1, '=', (cur) => cur === '.' || cur === ',');
    if (rng.next() < 0.6) r--;
    else c = Math.max(1, Math.min(COLS - 2, c + rng.int(-1, 1)));
  }
}

function generate(def, seed) {
  const rng = createRng(seed);
  const g = emptyGrid();
  for (let i = 0; i < def.mud; i++) {
    blob(g, rng, rng.int(2, COLS - 3), rng.int(2, ROWS - 3), rng.int(2, 5), ',', (cur) => cur === '.');
  }
  for (let i = 0; i < def.roads; i++) road(g, rng);
  for (let i = 0; i < def.rocks; i++) {
    blob(g, rng, rng.int(2, COLS - 3), rng.int(4, ROWS - 6), rng.int(1, 3), '#', (cur) => cur !== '=');
  }
  for (let i = 0; i < def.bags; i++) {
    const cx = rng.int(3, COLS - 4), cy = rng.int(8, ROWS - 10);
    for (let k = 0; k < rng.int(2, 4); k++) {
      const c = cx + rng.int(-1, 1), r = cy + rng.int(-1, 1);
      if (g[r]?.[c] === '.') g[r][c] = 'S';
    }
  }
  const clear = (cx, cy, rad) => {
    for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
      const c = cx + dc, r = cy + dr;
      if (c >= 0 && r >= 0 && c < COLS && r < ROWS && (g[r][c] === '#' || g[r][c] === 'S')) g[r][c] = '.';
    }
  };
  const start = { x: rng.int(24, 36), y: ROWS - 5 };
  clear(start.x, start.y, 3);

  // Kuleler: alt, orta ve ust bolgelerde uc yer; birbirine uzak.
  const towers = [];
  const bands = [[ROWS - 22, ROWS - 12], [ROWS / 2 - 6, ROWS / 2 + 6], [14, 30]];
  for (const [r0, r1] of bands) {
    for (let t = 0; t < 40; t++) {
      const p = { x: rng.int(4, COLS - 5), y: rng.int(r0, r1) };
      if (towers.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 14)) { towers.push(p); break; }
    }
  }
  for (const t of towers) clear(t.x, t.y, 2);
  const exit = { x: rng.int(6, COLS - 7), y: rng.int(2, 8) };
  clear(exit.x, exit.y, 2);

  const passable = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && (g[r][c] === '.' || g[r][c] === ',' || g[r][c] === '=');
  const freeTile = (minDistStart) => {
    for (let t = 0; t < 2000; t++) {
      const c = rng.int(1, COLS - 2), r = rng.int(1, ROWS - 2);
      if (!passable(c, r)) continue;
      if (Math.hypot(c - start.x, r - start.y) < minDistStart) continue;
      if (towers.some((q) => Math.hypot(q.x - c, q.y - r) < 4)) continue;
      if (Math.hypot(exit.x - c, exit.y - r) < 4) continue;
      return { x: c, y: r };
    }
    return null;
  };

  const dusmanlar = [];
  for (const [tur, n] of Object.entries(def.enemies)) {
    for (let k = 0; k < n; k++) {
      const p = freeTile(16);
      if (!p) continue;
      const d = { tur, x: p.x, y: p.y };
      if (tur !== 'taret') {
        const q = [];
        for (let t = 0; t < 40 && q.length < 2; t++) {
          const c = p.x + rng.int(-5, 5), r = p.y + rng.int(-5, 5);
          if (passable(c, r) && (q.length === 0 || Math.hypot(q[0][0] - c, q[0][1] - r) > 3)) q.push([c, r]);
        }
        d.devriye = [[p.x, p.y], ...q];
      }
      dusmanlar.push(d);
    }
  }
  const takviyeler = def.pickups.map((tur) => {
    const p = freeTile(8) ?? { x: start.x, y: start.y - 4 };
    return { tur, x: p.x, y: p.y };
  });

  const harita = g.map((row) => row.join(''));
  return {
    id: def.id,
    ad: def.ad,
    zorluk: def.zorluk,
    harita,
    baslangic: start,
    kuleler: towers,
    tahliye: exit,
    dusmanlar,
    takviyeler,
    rozet: { sureSn: 360 - def.id * 20, zirhYuzde: 50 },
  };
}

let hata = 0;
for (const def of LEVELS) {
  let lv = null;
  let s = def.seed;
  for (let tryN = 0; tryN < 300; tryN++) {
    const cand = generate(def, s + tryN * 7919);
    const v = validateLevel(cand);
    if (v.ok) { lv = cand; break; }
    if (tryN === 299) console.error(def.id, v.hatalar);
  }
  if (!lv) { hata++; continue; }
  const file = join(outDir, `gorev-${String(def.id).padStart(2, '0')}.json`);
  writeFileSync(file, JSON.stringify(lv, null, 1) + '\n', 'utf8');
  console.log(`gorev-${String(def.id).padStart(2, '0')}.json  ${lv.ad}  dusman=${lv.dusmanlar.length}`);
}
if (hata) { console.error(`${hata} gorev uretilemedi`); process.exit(1); }
