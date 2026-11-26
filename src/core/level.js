// Gorev (level) JSON dogrulama ve erisilebilirlik kontrolu.
import { COLS, ROWS, TILE_CHARS, ENEMY_TYPES } from '../config/balance.js';
import { Grid } from './grid.js';
import { reachableSet } from './astar.js';

// Donen: { ok: boolean, hatalar: string[] }
export function validateLevel(lv) {
  const h = [];
  if (!lv || typeof lv !== 'object') return { ok: false, hatalar: ['Gorev nesnesi degil'] };
  if (!Number.isInteger(lv.id)) h.push('id tam sayi olmali');
  if (typeof lv.ad !== 'string' || !lv.ad) h.push('ad eksik');
  if (!Array.isArray(lv.harita) || lv.harita.length !== ROWS) h.push(`harita ${ROWS} satir olmali`);
  else {
    lv.harita.forEach((row, i) => {
      if (row.length !== COLS) h.push(`harita satir ${i} uzunlugu ${row.length} (beklenen ${COLS})`);
      for (const ch of row) if (!(ch in TILE_CHARS)) { h.push(`satir ${i}: bilinmeyen karakter '${ch}'`); break; }
    });
  }
  const inMap = (p) => p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
    p.x >= 0 && p.y >= 0 && p.x < COLS && p.y < ROWS;
  if (!inMap(lv.baslangic)) h.push('baslangic haritada degil');
  if (!Array.isArray(lv.kuleler) || lv.kuleler.length !== 3) h.push('tam 3 kule gerekli');
  else lv.kuleler.forEach((k, i) => { if (!inMap(k)) h.push(`kule ${i} haritada degil`); });
  if (!inMap(lv.tahliye)) h.push('tahliye haritada degil');
  for (const d of lv.dusmanlar ?? []) {
    if (!ENEMY_TYPES[d.tur]) h.push(`bilinmeyen dusman turu: ${d.tur}`);
    if (!inMap(d)) h.push(`dusman haritada degil (${d.x},${d.y})`);
  }
  for (const p of lv.takviyeler ?? []) {
    if (!['tamir', 'sis', 'hizli'].includes(p.tur)) h.push(`bilinmeyen takviye: ${p.tur}`);
    if (!inMap(p)) h.push(`takviye haritada degil (${p.x},${p.y})`);
  }
  if (h.length === 0) {
    const grid = new Grid(lv.harita);
    const [sc, sr] = [lv.baslangic.x, lv.baslangic.y];
    if (!grid.isWalkable(sc, sr)) h.push('baslangic gecilemez karoda');
    else {
      const can = reachableSet(grid, { c: sc, r: sr });
      const targets = [...lv.kuleler, lv.tahliye];
      targets.forEach((t, i) => {
        if (!grid.isWalkable(t.x, t.y)) h.push(`hedef ${i} gecilemez karoda`);
        else if (!can(t.x, t.y)) h.push(`hedef ${i} baslangictan erisilemiyor`);
      });
    }
  }
  return { ok: h.length === 0, hatalar: h };
}
