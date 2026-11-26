// A* yol bulma (4 yon + capraz yok, kucuk ve deterministik).
// Dondurdugu yol: [{c, r}, ...] baslangictan hedefe. Yol yoksa null.
export function findPath(grid, from, to, maxNodes = 20000) {
  if (!grid.isWalkable(to.c, to.r) || !grid.isWalkable(from.c, from.r)) return null;
  if (from.c === to.c && from.r === to.r) return [{ c: from.c, r: from.r }];

  const key = (c, r) => r * grid.cols + c;
  const h = (c, r) => Math.abs(c - to.c) + Math.abs(r - to.r);
  const open = new MinHeap();
  const g = new Map();
  const parent = new Map();
  const closed = new Set();

  g.set(key(from.c, from.r), 0);
  open.push({ c: from.c, r: from.r, f: h(from.c, from.r) });
  let expanded = 0;

  while (open.size > 0) {
    const cur = open.pop();
    const ck = key(cur.c, cur.r);
    if (closed.has(ck)) continue;
    closed.add(ck);
    if (cur.c === to.c && cur.r === to.r) return rebuild(parent, ck, key, grid);
    if (++expanded > maxNodes) return null;

    const gc = g.get(ck);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (!grid.isWalkable(nc, nr)) continue;
      const nk = key(nc, nr);
      if (closed.has(nk)) continue;
      // Camur yavas: gecis maliyeti hiz oranina gore artar.
      const cost = 1 / Math.max(0.3, grid.speedAt(nc, nr) || 0.3);
      const ng = gc + cost;
      if (ng < (g.get(nk) ?? Infinity)) {
        g.set(nk, ng);
        parent.set(nk, ck);
        open.push({ c: nc, r: nr, f: ng + h(nc, nr) });
      }
    }
  }
  return null;
}

function rebuild(parent, endKey, key, grid) {
  const path = [];
  let k = endKey;
  while (k !== undefined) {
    const r = Math.floor(k / grid.cols);
    const c = k - r * grid.cols;
    path.push({ c, r });
    k = parent.get(k);
  }
  return path.reverse();
}

class MinHeap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(v) {
    const a = this.a;
    a.push(v);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

// Tum hedeflere (kuleler, tahliye) baslangictan erisilebilir mi?
export function reachableSet(grid, from) {
  const seen = new Uint8Array(grid.cols * grid.rows);
  const q = [from];
  seen[from.r * grid.cols + from.c] = 1;
  while (q.length) {
    const { c, r } = q.shift();
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      if (!grid.isWalkable(nc, nr)) continue;
      const k = nr * grid.cols + nc;
      if (seen[k]) continue;
      seen[k] = 1;
      q.push({ c: nc, r: nr });
    }
  }
  return (c, r) => grid.inBounds(c, r) && seen[r * grid.cols + c] === 1;
}
