// Oyun simulasyonu (Phaser'dan bagimsiz). Her kare: step(game, dt, input).
// input = { moveX, moveY, fire, targetId, destination } (bkz. input/ katmani)
import {
  PLAYER, TOWER, EXIT, SANDBAG_HITS, ENEMY_TYPES, DIFFICULTY, ALERT_SHARE_TILES, TILE, COLS, ROWS,
} from '../config/balance.js';
import { Grid } from './grid.js';
import { findPath } from './astar.js';
import { createTank, stepTank, aimTurret, normalizeAngle } from './tank.js';
import { createEnemy, updateEnemy, alertTo } from './enemy.js';
import { hasLineOfSight, revealAround } from './vision.js';

const AIM_TOLERANCE = 0.12; // rad: taret bu acidaysa ates edilebilir (otomatik hedef)

// level: levels/*.json icerigi (dogrulanmis). opts: { difficulty: 'kolay'|'normal'|'zor' }
export function createGame(level, opts = {}) {
  const grid = new Grid(level.harita);
  const diff = DIFFICULTY[opts.difficulty] ?? DIFFICULTY.normal;
  const start = level.baslangic;
  const game = {
    level,
    grid,
    diff,
    time: 0,
    status: 'playing',          // playing | won | lost
    tank: createTank(start.x * TILE + TILE / 2, start.y * TILE + TILE / 2),
    enemies: level.dusmanlar.map((d, i) => createEnemy(i, d.tur, d.x, d.y, d.devriye)),
    towers: level.kuleler.map((t) => ({ c: t.x, r: t.y, x: t.x * TILE + TILE / 2, y: t.y * TILE + TILE / 2, progress: 0, active: false })),
    exit: { c: level.tahliye.x, r: level.tahliye.y, x: level.tahliye.x * TILE + TILE / 2, y: level.tahliye.y * TILE + TILE / 2, open: false },
    pickups: (level.takviyeler ?? []).map((p, i) => ({ id: i, kind: p.tur, c: p.x, r: p.y, taken: false })),
    shells: [],
    visited: new Uint8Array(COLS * ROWS),
    sandbagHits: new Map(),
    smokeTimer: 0,
    fastTimer: 0,
    navPath: null,
    navKey: null,
    events: [],
    stats: { shots: 0, hits: 0, kills: 0, sandbagsDestroyed: 0, towersOn: 0, pickups: 0 },
    result: null,
  };
  revealAround(grid, game.visited, game.tank.x, game.tank.y, PLAYER.revealTiles);
  return game;
}

export function step(game, dt, input = {}) {
  if (game.status !== 'playing') return game;
  game.events.length = 0;
  game.time += dt;
  const { grid, tank } = game;

  // 1) Hareket girdisi: manuel yon > hedef nokta (A* yolu).
  const manual = Math.hypot(input.moveX ?? 0, input.moveY ?? 0) > 0.05;
  let move = { moveX: input.moveX ?? 0, moveY: input.moveY ?? 0 };
  if (manual) {
    game.navPath = null;
    game.navKey = null;
  } else if (input.destination) {
    const key = `${Math.round(input.destination.x)},${Math.round(input.destination.y)}`;
    if (key !== game.navKey) {
      game.navKey = key;
      const from = grid.tileOf(tank.x, tank.y);
      const to = grid.tileOf(input.destination.x, input.destination.y);
      const path = findPath(grid, from, to);
      game.navPath = path ? path.slice(1) : null;
    }
    move = followPath(game, tank) ?? { moveX: 0, moveY: 0 };
  } else {
    game.navPath = null;
    game.navKey = null;
  }

  // 2) Tank hareketi ve dolum.
  stepTank(tank, move, grid, dt);
  revealAround(grid, game.visited, tank.x, tank.y, PLAYER.revealTiles);

  // 3) Zamanlayicilar.
  game.smokeTimer = Math.max(0, game.smokeTimer - dt);
  game.fastTimer = Math.max(0, game.fastTimer - dt);

  // 4) Kuleler ve tahliye.
  updateTowers(game, dt);

  // 5) Takviyeler.
  for (const p of game.pickups) {
    if (p.taken) continue;
    if (Math.hypot(tank.x - (p.c * TILE + TILE / 2), tank.y - (p.r * TILE + TILE / 2)) <= PLAYER.pickupRadiusTiles * TILE) {
      applyPickup(game, p);
    }
  }

  // 6) Nisan ve ates.
  const target = pickTarget(game, input.targetId);
  if (target) {
    const desired = Math.atan2(target.y - tank.y, target.x - tank.x);
    aimTurret(tank, desired, dt);
  }
  if (input.fire && tank.reload <= 0) {
    const aligned = target
      ? Math.abs(normalizeAngle(Math.atan2(target.y - tank.y, target.x - tank.x) - tank.turret)) < AIM_TOLERANCE * 3
      : true;
    if (aligned) fireShell(game, tank.x, tank.y, tank.turret, 'player');
  }

  // 7) Mermiler.
  updateShells(game, dt);

  // 8) Dusmanlar.
  const ctx = makeEnemyCtx(game);
  for (const e of game.enemies) {
    if (!e.alive) continue;
    updateEnemy(e, dt, ctx);
  }

  // 9) Sonuc kontrolu.
  if (tank.armor <= 0) finish(game, 'lost');
  else if (game.exit.open && Math.hypot(tank.x - game.exit.x, tank.y - game.exit.y) <= EXIT.radiusTiles * TILE) {
    finish(game, 'won');
  }
  return game;
}

function followPath(game, tank) {
  const path = game.navPath;
  if (!path || path.length === 0) return null;
  const wp = path[0];
  const wx = wp.c * TILE + TILE / 2;
  const wy = wp.r * TILE + TILE / 2;
  const dx = wx - tank.x;
  const dy = wy - tank.y;
  const d = Math.hypot(dx, dy);
  if (d < 5) {
    path.shift();
    if (path.length === 0) return null;
    return followPath(game, tank);
  }
  return { moveX: dx / d, moveY: dy / d };
}

function updateTowers(game, dt) {
  const { tank } = game;
  for (const t of game.towers) {
    if (t.active) continue;
    const inside = Math.hypot(tank.x - t.x, tank.y - t.y) <= TOWER.radiusTiles * TILE;
    if (inside) t.progress += dt;
    else t.progress = Math.max(0, t.progress - dt * TOWER.decayMult);
    if (t.progress >= TOWER.captureSec) {
      t.active = true;
      game.stats.towersOn++;
      game.events.push({ type: 'towerOn', c: t.c, r: t.r });
    }
  }
  game.exit.open = game.towers.every((t) => t.active);
}

function applyPickup(game, p) {
  p.taken = true;
  game.stats.pickups++;
  if (p.kind === 'tamir') game.tank.armor = Math.min(PLAYER.armor, game.tank.armor + PLAYER.repairAmount);
  else if (p.kind === 'sis') game.smokeTimer = PLAYER.smokeSec;
  else if (p.kind === 'hizli') game.fastTimer = PLAYER.fastReloadSec;
  game.events.push({ type: 'pickup', kind: p.kind });
}

// Gorunur en yakin dusman (duvar arkasi secilmez) ya da kullanicinin sectigi hedef.
function pickTarget(game, targetId) {
  const { tank } = game;
  const range = PLAYER.shellRangeTiles * TILE;
  const visible = (e) => e.alive &&
    Math.hypot(e.x - tank.x, e.y - tank.y) <= range &&
    hasLineOfSight(game.grid, tank.x, tank.y, e.x, e.y);
  if (targetId !== undefined && targetId !== null) {
    const chosen = game.enemies.find((e) => e.id === targetId);
    if (chosen && visible(chosen)) return chosen;
  }
  let best = null;
  let bestD = Infinity;
  for (const e of game.enemies) {
    if (!visible(e)) continue;
    const d = Math.hypot(e.x - tank.x, e.y - tank.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

function fireShell(game, x, y, angle, owner, dmg = PLAYER.shellDamage) {
  const { tank } = game;
  if (owner === 'player') {
    tank.reload = PLAYER.reloadSec * (game.fastTimer > 0 ? PLAYER.fastReloadMult : 1);
    game.stats.shots++;
  }
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  game.shells.push({
    x: x + dx * (PLAYER.radius + 4),
    y: y + dy * (PLAYER.radius + 4),
    dx, dy,
    speed: PLAYER.shellSpeed,
    traveled: 0,
    range: owner === 'player' ? PLAYER.shellRangeTiles * TILE : 8 * TILE,
    owner,
    dmg,
  });
  game.events.push({ type: owner === 'player' ? 'shot' : 'enemyShot', x, y });
}

function updateShells(game, dt) {
  const { grid, tank } = game;
  const keep = [];
  for (const s of game.shells) {
    const dist = s.speed * dt;
    s.x += s.dx * dist;
    s.y += s.dy * dist;
    s.traveled += dist;
    let alive = s.traveled <= s.range;

    // Harita carpismasi
    const { c, r } = grid.tileOf(s.x, s.y);
    const t = grid.terrainAt(c, r);
    if (t === 'kaya') {
      alive = false;
      game.events.push({ type: 'impact', x: s.x, y: s.y });
    } else if (t === 'torba') {
      const k = `${c},${r}`;
      const hits = (game.sandbagHits.get(k) ?? 0) + 1;
      game.sandbagHits.set(k, hits);
      alive = false;
      game.events.push({ type: 'impact', x: s.x, y: s.y });
      if (hits >= SANDBAG_HITS) {
        grid.clearTile(c, r);
        game.sandbagHits.delete(k);
        game.stats.sandbagsDestroyed++;
        game.events.push({ type: 'sandbag', c, r });
      }
    }

    if (alive && s.owner === 'player') {
      for (const e of game.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - s.x, e.y - s.y) < 12) {
          const t2 = ENEMY_TYPES[e.type];
          // Arkadan vurus: mermi yonu govde yonuyle ayni ise (dot > 0.5)
          const rear = Math.cos(Math.atan2(s.dy, s.dx) - e.hull) > 0.5;
          const mult = rear ? t2.rearMult : 1;
          e.armor -= s.dmg * mult;
          game.stats.hits++;
          alive = false;
          game.events.push({ type: 'hit', x: e.x, y: e.y });
          alertTo(e, { x: tank.x, y: tank.y });
          if (e.armor <= 0) {
            e.alive = false;
            game.stats.kills++;
            game.events.push({ type: 'kill', x: e.x, y: e.y, enemy: e.type });
          }
          break;
        }
      }
    } else if (alive && s.owner === 'enemy') {
      if (Math.hypot(tank.x - s.x, tank.y - s.y) < PLAYER.radius + 3) {
        tank.armor = Math.max(0, tank.armor - s.dmg);
        alive = false;
        game.events.push({ type: 'damaged', x: tank.x, y: tank.y });
      }
    }
    if (alive) keep.push(s);
  }
  game.shells = keep;
}

function makeEnemyCtx(game) {
  const { grid, tank } = game;
  return {
    grid,
    player: tank,
    canSee: (e) => {
      if (game.smokeTimer > 0) return false;
      const t = ENEMY_TYPES[e.type];
      const range = t.visionTiles * TILE * game.diff.enemyVision;
      if (Math.hypot(tank.x - e.x, tank.y - e.y) > range) return false;
      return hasLineOfSight(grid, e.x, e.y, tank.x, tank.y);
    },
    alertNear: (src) => {
      for (const o of game.enemies) {
        if (o === src || !o.alive) continue;
        if (Math.hypot(o.x - src.x, o.y - src.y) <= ALERT_SHARE_TILES * TILE) {
          alertTo(o, { x: tank.x, y: tank.y });
        }
      }
    },
    fire: (e, angle) => {
      const dmg = ENEMY_TYPES[e.type].damage * game.diff.enemyDamage;
      fireShell(game, e.x, e.y, angle, 'enemy', dmg);
    },
  };
}

function finish(game, status) {
  game.status = status;
  const won = status === 'won';
  const armorPct = Math.round((game.tank.armor / PLAYER.armor) * 100);
  const limitSec = game.level.rozet?.sureSn ?? 0;
  const zirhHedef = game.level.rozet?.zirhYuzde ?? 50;
  game.result = {
    won,
    time: Math.round(game.time),
    armorPct,
    badges: {
      tamamlama: won,
      hedefSure: won && limitSec > 0 && game.time <= limitSec,
      zirh: won && armorPct > zirhHedef,
    },
  };
  game.events.push({ type: status });
}
