// Gorus hatti (LOS) ve kesif sisi.
import { TILE } from '../config/balance.js';

// (x0,y0) -> (x1,y1) arasinda engel karo var mi? Bresenham ile karo tarar.
export function hasLineOfSight(grid, x0, y0, x1, y1) {
  let c = Math.floor(x0 / TILE);
  let r = Math.floor(y0 / TILE);
  const c1 = Math.floor(x1 / TILE);
  const r1 = Math.floor(y1 / TILE);
  const dc = Math.abs(c1 - c);
  const dr = -Math.abs(r1 - r);
  const sc = c < c1 ? 1 : -1;
  const sr = r < r1 ? 1 : -1;
  let err = dc + dr;
  for (let guard = 0; guard < 400; guard++) {
    // Baslangic ve bitis karolari engel sayilmaz (tank kendi karosundadir).
    const isEnd = (c === c1 && r === r1);
    const isStart = (c === Math.floor(x0 / TILE) && r === Math.floor(y0 / TILE));
    if (!isEnd && !isStart && grid.isSolid(c, r)) return false;
    if (isEnd) return true;
    const e2 = 2 * err;
    if (e2 >= dr) { err += dr; c += sc; }
    if (e2 <= dc) { err += dc; r += sr; }
  }
  return false;
}

// Tank cevresindeki karolari kesfedildi olarak isaretle.
// visited: Uint8Array(cols*rows). Yeni acilan karo listesi dondurur.
export function revealAround(grid, visited, cx, cy, radiusTiles) {
  const { c: tc, r: tr } = grid.tileOf(cx, cy);
  const rad = Math.ceil(radiusTiles);
  const fresh = [];
  for (let dr = -rad; dr <= rad; dr++) {
    for (let dc = -rad; dc <= rad; dc++) {
      if (dc * dc + dr * dr > radiusTiles * radiusTiles) continue;
      const c = tc + dc;
      const r = tr + dr;
      if (!grid.inBounds(c, r)) continue;
      const k = r * grid.cols + c;
      if (!visited[k]) {
        visited[k] = 1;
        fresh.push({ c, r });
      }
    }
  }
  return fresh;
}

export function isVisited(grid, visited, c, r) {
  return grid.inBounds(c, r) && visited[r * grid.cols + c] === 1;
}
