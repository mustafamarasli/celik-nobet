// Dusman yapay zekasi. Durumlar: DEVRIYE -> ALARM -> TAKIP -> ARAMA -> DEVRIYE.
import { ENEMY_TYPES, ALERT_SEC, SEARCH_SEC, LOST_SEC, TILE } from '../config/balance.js';
import { turnToward, normalizeAngle } from './tank.js';
import { findPath } from './astar.js';

export const STATE = { DEVRIYE: 'DEVRIYE', ALARM: 'ALARM', TAKIP: 'TAKIP', ARAMA: 'ARAMA' };

export function createEnemy(id, typeKey, x, y, patrol = []) {
  const t = ENEMY_TYPES[typeKey];
  if (!t) throw new Error(`Bilinmeyen dusman turu: ${typeKey}`);
  return {
    id, type: typeKey,
    x: x * TILE + TILE / 2,
    y: y * TILE + TILE / 2,
    hull: 0,
    turret: 0,
    armor: t.armor,
    maxArmor: t.armor,
    state: STATE.DEVRIYE,
    stateTimer: 0,
    cooldown: 0,
    warn: 0,              // ates oncesi uyari (sn kalan)
    lastSeen: null,       // {x, y}
    lostTimer: 0,
    patrol: patrol.map(([pc, pr]) => ({ x: pc * TILE + TILE / 2, y: pr * TILE + TILE / 2 })),
    patrolIdx: 0,
    waitTimer: 0,
    sweepDir: 1,
    path: [],             // A* yolu (karo merkezleri, dunya px)
    pathGoalKey: null,
    repath: 0,
    alive: true,
  };
}

// ctx: { grid, player:{x,y}, canSee(e): bool, alertNear(e): void, fire(e, angle): void, difficulty }
// Dusman, oyuncuyu gorunce ALARM'a gecer; 0.5 sn sonra ates eder.
export function updateEnemy(e, dt, ctx) {
  if (!e.alive) return;
  const t = ENEMY_TYPES[e.type];
  e.cooldown = Math.max(0, e.cooldown - dt);
  e.stateTimer += dt;
  const seesPlayer = ctx.canSee(e);

  if (seesPlayer) {
    e.lastSeen = { x: ctx.player.x, y: ctx.player.y };
    e.lostTimer = 0;
  }

  switch (e.state) {
    case STATE.DEVRIYE: {
      if (seesPlayer) {
        setState(e, STATE.ALARM);
        if (t.alerts && ctx.alertNear) ctx.alertNear(e);
        break;
      }
      patrolMove(e, dt, ctx.grid, t);
      if (t.turret) sweep(e, dt, t);
      break;
    }
    case STATE.ALARM: {
      faceTarget(e, ctx.player, t, dt);
      if (e.stateTimer >= ALERT_SEC) {
        setState(e, seesPlayer ? STATE.TAKIP : STATE.ARAMA);
      }
      break;
    }
    case STATE.TAKIP: {
      if (!seesPlayer) {
        e.lostTimer += dt;
        if (e.lostTimer > LOST_SEC) setState(e, STATE.ARAMA);
      }
      const goal = seesPlayer ? ctx.player : e.lastSeen;
      if (goal) {
        faceTarget(e, goal, t, dt);
        if (!t.turret && !reached(e, goal)) pathMove(e, goal, dt, ctx.grid, t.maxSpeed);
      }
      if (seesPlayer && inRange(e, ctx.player, t) && e.cooldown <= 0) {
        if (e.warn <= 0) e.warn = ALERT_SEC;
      }
      break;
    }
    case STATE.ARAMA: {
      if (e.lastSeen && !reached(e, e.lastSeen) && e.stateTimer < SEARCH_SEC) {
        faceTarget(e, e.lastSeen, t, dt);
        if (!t.turret) pathMove(e, e.lastSeen, dt, ctx.grid, t.maxSpeed * 0.8);
      } else if (e.stateTimer < SEARCH_SEC) {
        if (t.turret) sweep(e, dt, t);
      } else {
        e.lastSeen = null;
        setState(e, STATE.DEVRIYE);
      }
      break;
    }
  }

  // Uyari suresi bitince ates (yalniz hala gorunuyorsa).
  if (e.warn > 0) {
    e.warn -= dt;
    if (e.warn <= 0 && seesPlayer && inRange(e, ctx.player, t) && e.cooldown <= 0) {
      e.cooldown = t.cooldown;
      ctx.fire(e, e.turret);
    }
  }
}

// Diger bir dusmani (ornegin gozcu uyarisi veya vurulma) takibe sok.
export function alertTo(e, pos) {
  if (!e.alive || e.state === STATE.TAKIP) return;
  e.lastSeen = { x: pos.x, y: pos.y };
  e.lostTimer = 0;
  setState(e, STATE.TAKIP);
}

function setState(e, s) {
  e.state = s;
  e.stateTimer = 0;
}

function inRange(e, p, t) {
  return Math.hypot(p.x - e.x, p.y - e.y) <= t.rangeTiles * TILE;
}

function reached(e, p) {
  return Math.hypot(p.x - e.x, p.y - e.y) < TILE * 0.5;
}

// Taret/gövde hedefe doner. Taret arc siniri varsa ona uyar.
function faceTarget(e, p, t, dt) {
  const want = Math.atan2(p.y - e.y, p.x - e.x);
  e.turret = turnToward(e.turret, want, t.turnRate * dt * 1.5);
  if (!t.turret) e.hull = turnToward(e.hull, want, t.turnRate * dt);
  else {
    // Sabit tarette donus sinirli: taret hull (sabit) etrafinda +/- arc.
    const off = normalizeAngle(e.turret - e.hull);
    const lim = t.arcRad / 2;
    if (Math.abs(off) > lim) e.turret = normalizeAngle(e.hull + Math.sign(off) * lim);
  }
}

function sweep(e, dt, t) {
  const lim = t.arcRad / 2;
  e.turret += e.sweepDir * 0.8 * dt;
  const off = normalizeAngle(e.turret - e.hull);
  if (off > lim) { e.sweepDir = -1; e.turret = normalizeAngle(e.hull + lim); }
  if (off < -lim) { e.sweepDir = 1; e.turret = normalizeAngle(e.hull - lim); }
}

function patrolMove(e, dt, grid, t) {
  if (!e.patrol.length || t.turret) return;
  if (e.waitTimer > 0) { e.waitTimer -= dt; return; }
  const goal = e.patrol[e.patrolIdx];
  if (reached(e, goal)) {
    e.patrolIdx = (e.patrolIdx + 1) % e.patrol.length;
    e.waitTimer = 1.5;
    return;
  }
  faceTarget(e, goal, t, dt);
  moveToward(e, goal, dt, grid, t.maxSpeed * 0.6);
}

// Takip/arama: A* yolunu ~0.5 sn'de bir yeniler; yol yoksa duz cizgi.
function pathMove(e, goal, dt, grid, speed) {
  const gt = grid.tileOf(goal.x, goal.y);
  const key = `${gt.c},${gt.r}`;
  e.repath -= dt;
  if (e.repath <= 0 || key !== e.pathGoalKey) {
    e.repath = 0.5;
    e.pathGoalKey = key;
    const from = grid.tileOf(e.x, e.y);
    const path = findPath(grid, from, gt) ?? [];
    e.path = path.slice(1).map((n) => ({ x: n.c * TILE + TILE / 2, y: n.r * TILE + TILE / 2 }));
  }
  while (e.path.length && reached(e, e.path[0])) e.path.shift();
  if (e.path.length) moveToward(e, e.path[0], dt, grid, speed);
  else moveToward(e, goal, dt, grid, speed);
}

// Duz cizgi ilerleme; engele girerse durur.
function moveToward(e, p, dt, grid, speed) {
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const step = Math.min(d, speed * dt);
  const nx = e.x + (dx / d) * step;
  const ny = e.y + (dy / d) * step;
  if (!grid.isSolidAt(nx, e.y)) e.x = nx;
  if (!grid.isSolidAt(e.x, ny)) e.y = ny;
}
