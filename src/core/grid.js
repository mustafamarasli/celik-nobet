// Harita: karo karakterlerini sorgulanabilir izgaraya cevirir.
import { TILE, TILE_CHARS, TERRAIN_SPEED } from '../config/balance.js';

export class Grid {
  // rows: string[] (her satir ayni uzunlukta)
  constructor(rows) {
    this.rows = rows.length;
    this.cols = rows[0].length;
    this.chars = rows.map((r) => r.split(''));
  }

  inBounds(c, r) {
    return c >= 0 && r >= 0 && c < this.cols && r < this.rows;
  }

  charAt(c, r) {
    return this.inBounds(c, r) ? this.chars[r][c] : '#';
  }

  // Arazi adi: 'kum' | 'camur' | 'asfalt' | 'kaya' | 'torba'
  terrainAt(c, r) {
    return TILE_CHARS[this.charAt(c, r)] ?? 'kaya';
  }

  // Tankin gecebilecegi karo mu? (kaya ve kum torbasi engel)
  isSolid(c, r) {
    const t = this.terrainAt(c, r);
    return t === 'kaya' || t === 'torba';
  }

  // Yol bulma icin gecilebilir mi? (torba yikilabilir ama engel sayilir)
  isWalkable(c, r) {
    return !this.isSolid(c, r);
  }

  speedAt(c, r) {
    return TERRAIN_SPEED[this.terrainAt(c, r)] ?? 1;
  }

  // Dunya noktasi (px) -> karo
  tileOf(x, y) {
    return { c: Math.floor(x / TILE), r: Math.floor(y / TILE) };
  }

  // Dunya noktasi, gecilemez karo icinde mi?
  isSolidAt(x, y) {
    const { c, r } = this.tileOf(x, y);
    return this.isSolid(c, r);
  }

  // Kum torbasini yok et (karo kumu olur)
  clearTile(c, r) {
    if (this.inBounds(c, r)) this.chars[r][c] = '.';
  }

  toRows() {
    return this.chars.map((r) => r.join(''));
  }
}
