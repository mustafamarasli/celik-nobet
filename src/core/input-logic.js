// Girdi semalarinin saf hesaplari (Phaser'dan bagimsiz). Hepsi InputState parcasi uretir.

// Sanal kumanda kolu: merkez (cx,cy), sürükleme noktasi (px,py), maks. mesafe R.
// Donus: { moveX, moveY } (|v| <= 1). Olu bolge (deadzone) altinda 0.
export function stickVector(cx, cy, px, py, R, deadzone = 0.12) {
  const dx = px - cx;
  const dy = py - cy;
  const d = Math.hypot(dx, dy);
  if (d < R * deadzone || R <= 0) return { moveX: 0, moveY: 0 };
  const m = Math.min(1, d / R);
  return { moveX: (dx / d) * m, moveY: (dy / d) * m };
}

// Tuslu 8 yon: merkez-dokunma vektorunu 8 yone yuvarlar (kayarak yon degisimi icin surekli cagrilir).
export function dpadVector(cx, cy, px, py, R, deadzone = 0.2) {
  const dx = px - cx;
  const dy = py - cy;
  const d = Math.hypot(dx, dy);
  if (d < R * deadzone) return { moveX: 0, moveY: 0 };
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const x = Math.round(Math.cos(a) * 1000) / 1000;
  const y = Math.round(Math.sin(a) * 1000) / 1000;
  return { moveX: x, moveY: y };
}

// Klavye (WASD/oklar) -> { moveX, moveY }; kosegende normalize edilir.
export function keysVector(left, right, up, down) {
  let x = (right ? 1 : 0) - (left ? 1 : 0);
  let y = (down ? 1 : 0) - (up ? 1 : 0);
  if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { moveX: x, moveY: y };
}

// Dokunulan dunya noktasi icin ne oldugunu belirler:
// once kendi tank -> 'dur'; sonra gorunur dusman -> 'hedef'; yoksa 'git'.
export function classifyTap(wx, wy, tank, enemies, tankRadius = 28, enemyRadius = 30) {
  if (Math.hypot(wx - tank.x, wy - tank.y) <= tankRadius) return { kind: 'dur' };
  let best = null;
  let bestD = enemyRadius;
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(wx - e.x, wy - e.y);
    if (d <= bestD) { bestD = d; best = e; }
  }
  if (best) return { kind: 'hedef', id: best.id };
  return { kind: 'git' };
}

// Girdi durumu fabrigi: tum semalar bu bicimi uretir.
export function emptyInput() {
  return { moveX: 0, moveY: 0, fire: false, targetId: null, destination: null };
}
