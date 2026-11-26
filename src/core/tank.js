// Oyuncu tanki: ivmeli hareket, gövde/taret donusu, carpisma.
import { PLAYER, TILE } from '../config/balance.js';

export function createTank(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    hull: -Math.PI / 2,      // govde acisi (rad), yukari bakar
    turret: -Math.PI / 2,    // taret acisi (rad)
    armor: PLAYER.armor,
    reload: 0,               // kalan dolum suresi (sn)
  };
}

// Girdi (moveX, moveY) -> hiz hedefi; arazi carpani uygulanir.
// grid: Grid, dt: sn. Carpisma: eksen bazli kaydirma (duvar boyunca kayar).
export function stepTank(tank, input, grid, dt) {
  const mx = clamp(input.moveX ?? 0, -1, 1);
  const my = clamp(input.moveY ?? 0, -1, 1);
  const mag = Math.min(1, Math.hypot(mx, my));

  const { c, r } = grid.tileOf(tank.x, tank.y);
  const terrain = grid.speedAt(c, r);
  const maxV = PLAYER.maxSpeed * terrain;

  let tvx = 0;
  let tvy = 0;
  if (mag > 0.01) {
    const len = Math.hypot(mx, my);
    tvx = (mx / len) * maxV * mag;
    tvy = (my / len) * maxV * mag;
  }

  // Hizlanma/yavaslama: hedefe dogru yumusak gecis.
  const rate = mag > 0.01 ? PLAYER.accel : PLAYER.decel;
  const k = Math.min(1, rate * dt);
  tank.vx += (tvx - tank.vx) * k;
  tank.vy += (tvy - tank.vy) * k;

  // Govde hareket yonune doner.
  if (Math.hypot(tank.vx, tank.vy) > 4) {
    const want = Math.atan2(tank.vy, tank.vx);
    tank.hull = turnToward(tank.hull, want, PLAYER.hullTurnRate * dt);
  }

  moveWithCollision(tank, tank.vx * dt, tank.vy * dt, grid);
  if (tank.reload > 0) tank.reload = Math.max(0, tank.reload - dt);
  return tank;
}

// Carpisma: once x sonra y ekseninde ilerle; engelde dur (kayarak).
export function moveWithCollision(tank, dx, dy, grid) {
  const R = PLAYER.radius;
  const blocked = (x, y) =>
    grid.isSolidAt(x - R, y - R) || grid.isSolidAt(x + R, y - R) ||
    grid.isSolidAt(x - R, y + R) || grid.isSolidAt(x + R, y + R);

  const nx = tank.x + dx;
  if (!blocked(nx, tank.y)) tank.x = nx;
  else tank.vx = 0;

  const ny = tank.y + dy;
  if (!blocked(tank.x, ny)) tank.y = ny;
  else tank.vy = 0;

  // Harita sinirlari
  tank.x = clamp(tank.x, R, grid.cols * TILE - R);
  tank.y = clamp(tank.y, R, grid.rows * TILE - R);
}

// Taret, verilen hedef acisina doner (tank.hull'dan bagimsiz).
export function aimTurret(tank, targetAngle, dt) {
  tank.turret = turnToward(tank.turret, targetAngle, PLAYER.turretTurnRate * dt);
  return tank.turret;
}

// Acisal yumusak donus (en kisa yoldan).
export function turnToward(current, target, maxStep) {
  let d = normalizeAngle(target - current);
  if (Math.abs(d) <= maxStep) return normalizeAngle(target);
  return normalizeAngle(current + Math.sign(d) * maxStep);
}

export function normalizeAngle(a) {
  let x = a % (Math.PI * 2);
  if (x > Math.PI) x -= Math.PI * 2;
  if (x < -Math.PI) x += Math.PI * 2;
  return x;
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
