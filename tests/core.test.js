import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { Grid } from '../src/core/grid.js';
import { findPath, reachableSet } from '../src/core/astar.js';
import { hasLineOfSight, revealAround } from '../src/core/vision.js';
import { createTank, stepTank, normalizeAngle } from '../src/core/tank.js';
import { createEnemy, updateEnemy, STATE } from '../src/core/enemy.js';
import { createGame, step } from '../src/core/game.js';
import { classifyTap, stickVector, dpadVector, keysVector } from '../src/core/input-logic.js';
import { loadSave, sanitizeSave, recordResult, defaultSave, writeSave, SAVE_KEY } from '../src/storage/save.js';
import { TILE, PLAYER, ENEMY_TYPES, SANDBAG_HITS, TOWER } from '../src/config/balance.js';

// Yardimcilar: bos harita, sinir kayaliklari, ortasi kum
function mapRows(cols, rows, fn) {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => fn(c, r)).join(''));
}
const px = (karo) => karo * TILE + TILE / 2;

test('rng ayni tohumla ayni sirayi uretir', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 20; i++) assert.equal(a.next(), b.next());
});

test('arazi: karakter -> ad ve hiz carpani', () => {
  const g = new Grid(['.,=#S']);
  assert.equal(g.terrainAt(0, 0), 'kum');
  assert.equal(g.speedAt(1, 0), 0.55);
  assert.equal(g.speedAt(2, 0), 1.2);
  assert.equal(g.isSolid(3, 0), true);
  assert.equal(g.isSolid(4, 0), true);
  assert.equal(g.isSolid(99, 99), true, 'harita disi engel');
});

test('A*: engel etrafindan yol bulur, yoksa null', () => {
  const g = new Grid(mapRows(10, 10, (c, r) => (c === 5 && r < 9 ? '#' : '.')));
  const p = findPath(g, { c: 0, r: 0 }, { c: 9, r: 0 });
  assert.ok(p && p.length > 0);
  assert.deepEqual(p[0], { c: 0, r: 0 });
  assert.deepEqual(p.at(-1), { c: 9, r: 0 });
  assert.ok(p.every((n) => g.isWalkable(n.c, n.r)));
  const wall = new Grid(mapRows(10, 10, (c) => (c === 5 ? '#' : '.')));
  assert.equal(findPath(wall, { c: 0, r: 0 }, { c: 9, r: 9 }), null);
});

test('reachableSet: kapali bolge erisilemez', () => {
  const g = new Grid(mapRows(7, 7, (c, r) => (c === 3 || r === 3 ? '#' : '.')));
  const can = reachableSet(g, { c: 0, r: 0 });
  assert.equal(can(1, 1), true);
  assert.equal(can(5, 5), false);
});

test('gorus hatti: kaya arkasi gorunmez, acik alan gorunur', () => {
  const g = new Grid(mapRows(12, 12, (c, r) => (c === 6 && r === 6 ? '#' : '.')));
  assert.equal(hasLineOfSight(g, px(2), px(6), px(10), px(6)), false);
  assert.equal(hasLineOfSight(g, px(2), px(2), px(10), px(2)), true);
});

test('kesif sisi: tank cevresi acilir ve tekrar acilmaz', () => {
  const g = new Grid(mapRows(20, 20, () => '.'));
  const v = new Uint8Array(400);
  const first = revealAround(g, v, px(10), px(10), 2);
  assert.ok(first.length > 0);
  assert.equal(revealAround(g, v, px(10), px(10), 2).length, 0);
});

test('tank: camurda hiz %45 duser, asfaltta artar', () => {
  const g = new Grid(mapRows(40, 3, (c) => (c < 10 ? '.' : c < 20 ? ',' : '=')));
  const run = (startC) => {
    const t = createTank(px(startC), px(1));
    for (let i = 0; i < 60; i++) stepTank(t, { moveX: 1, moveY: 0 }, g, 1 / 60);
    return t.vx;
  };
  const vKum = run(2), vCamur = run(11), vAsfalt = run(21);
  assert.ok(vCamur < vKum * 0.6, `camur ${vCamur} kum ${vKum}`);
  assert.ok(vAsfalt > vKum * 1.1, `asfalt ${vAsfalt} kum ${vKum}`);
});

test('tank: kayaya girmez (eksen bazli kayma)', () => {
  const g = new Grid(mapRows(20, 20, (c, r) => (c === 8 ? '#' : '.')));
  const t = createTank(px(5), px(10));
  for (let i = 0; i < 200; i++) stepTank(t, { moveX: 1, moveY: 0 }, g, 1 / 60);
  assert.ok(t.x + PLAYER.radius < px(8) + 1, 'kaya icine girmemeli');
});

test('taret: acisal donus en kisa yoldan, +-pi sarmali', () => {
  assert.ok(Math.abs(normalizeAngle(Math.PI + 0.1) - (-Math.PI + 0.1)) < 1e-9);
});

test('dusman: gorunce ALARM -> 0.5 sn sonra TAKIP', () => {
  const g = new Grid(mapRows(40, 40, () => '.'));
  const e = createEnemy(0, 'avci', 5, 5, []);
  const player = { x: px(10), y: px(5) };
  const ctx = { grid: g, player, canSee: () => true, fire: () => {}, alertNear: () => {} };
  updateEnemy(e, 0.016, ctx);
  assert.equal(e.state, STATE.ALARM);
  for (let i = 0; i < 40; i++) updateEnemy(e, 0.016, ctx);
  assert.equal(e.state, STATE.TAKIP);
});

test('dusman: duvar arkasindayken devriyede kalir', () => {
  const g = new Grid(mapRows(40, 40, (c) => (c === 7 ? '#' : '.')));
  const e = createEnemy(0, 'gozcu', 5, 5, [[5, 5], [5, 8]]);
  const player = { x: px(10), y: px(5) };
  const ctx = { grid: g, player, canSee: (en) => hasLineOfSight(g, en.x, en.y, player.x, player.y), fire: () => {} };
  for (let i = 0; i < 60; i++) updateEnemy(e, 0.05, ctx);
  assert.equal(e.state, STATE.DEVRIYE);
});

test('dusman: gozcu uyarisi yakindaki devriye dusmanini takibe sokar', () => {
  const g = new Grid(mapRows(40, 40, () => '.'));
  const scout = createEnemy(0, 'gozcu', 5, 5, []);
  const other = createEnemy(1, 'avci', 7, 5, []);
  const player = { x: px(10), y: px(5) };
  const ctx = {
    grid: g, player, canSee: (en) => en === scout,
    fire: () => {}, alertNear: (src) => { if (src === scout) other.state = STATE.TAKIP; },
  };
  updateEnemy(scout, 0.016, ctx);
  assert.equal(scout.state, STATE.ALARM);
  assert.equal(other.state, STATE.TAKIP);
});

test('sabit taret: donus acisi siniri asilmaz', () => {
  const g = new Grid(mapRows(40, 40, () => '.'));
  const e = createEnemy(0, 'taret', 5, 5, []);
  e.hull = 0;
  const ctx = { grid: g, player: { x: px(5), y: px(15) }, canSee: () => false, fire: () => {} };
  for (let i = 0; i < 2000; i++) updateEnemy(e, 0.02, ctx);
  const lim = ENEMY_TYPES.taret.arcRad / 2;
  assert.ok(Math.abs(normalizeAngle(e.turret - e.hull)) <= lim + 1e-6);
});

// Oyun simulasyonu: kucuk sentetik seviye
function tinyLevel(extra = {}) {
  const harita = mapRows(20, 30, (c, r) => (c === 0 || r === 0 || c === 19 || r === 29 ? '#' : '.'));
  return {
    id: 99, ad: 'test', zorluk: 1, harita,
    baslangic: { x: 3, y: 26 },
    kuleler: [{ x: 5, y: 20 }, { x: 10, y: 15 }, { x: 15, y: 10 }],
    tahliye: { x: 16, y: 3 },
    dusmanlar: [], takviyeler: [], rozet: { sureSn: 500, zirhYuzde: 50 },
    ...extra,
  };
}

test('kule: 3 sn etkide kalinca devreye girer, cikinca ilerleme azalir', () => {
  const lv = tinyLevel({ kuleler: [{ x: 3, y: 25 }, { x: 15, y: 25 }, { x: 16, y: 5 }] });
  const g = createGame(lv, { difficulty: 'normal' });
  const t = g.towers[0];
  for (let i = 0; i < 200; i++) step(g, 0.02, {});
  assert.equal(t.active, true, 'tank kule icinde (baslangic noktasi)');
  const g2 = createGame(lv);
  const t2 = g2.towers[0];
  for (let i = 0; i < 50; i++) step(g2, 0.02, {});
  const before = t2.progress;
  assert.ok(before > 0 && before < TOWER.captureSec);
  // alandan cik: sag tarafa git (hiz harca) - ilerleme dusmeli
  g2.tank.x = px(12); g2.tank.y = px(25);
  for (let i = 0; i < 20; i++) step(g2, 0.02, {});
  assert.ok(t2.progress < before, 'alan disinda ilerleme azalmali');
});

test('tahliye: 3 kule aktif olmadan acilmaz, tum kuleler sonra acilir', () => {
  const lv = tinyLevel();
  const g = createGame(lv);
  g.towers[0].active = true; g.towers[1].active = true;
  step(g, 0.02, {});
  assert.equal(g.exit.open, false);
  g.towers[2].active = true;
  step(g, 0.02, {});
  assert.equal(g.exit.open, true);
});

test('kazanma: tahliye acikken tanki iterse won', () => {
  const lv = tinyLevel();
  const g = createGame(lv);
  g.towers.forEach((t) => { t.active = true; });
  g.exit.open = true;
  g.tank.x = px(16); g.tank.y = px(4);
  step(g, 0.02, {});
  assert.equal(g.status, 'won');
  assert.equal(g.result.won, true);
  assert.equal(g.result.badges.tamamlama, true);
});

test('kaybetme: zirh sifirlanirsa lost', () => {
  const g = createGame(tinyLevel());
  g.tank.armor = 0;
  step(g, 0.02, {});
  assert.equal(g.status, 'lost');
});

test('kum torbasi 3 isabette yikilir', () => {
  const lv = tinyLevel();
  lv.harita[10] = '.'.repeat(5) + 'S' + '.'.repeat(14);
  const g = createGame(lv);
  for (let i = 0; i < SANDBAG_HITS; i++) {
    g.shells.push({ x: 158, y: 336, dx: 1, dy: 0, speed: 1000, traveled: 0, range: 999, owner: 'player', dmg: 25 });
    step(g, 0.01, {});
  }
  assert.equal(g.grid.terrainAt(5, 10), 'kum');
  assert.equal(g.stats.sandbagsDestroyed, 1);
});

test('zirh: arkadan vurus agir araca 2 kat hasar', () => {
  const lv = tinyLevel();
  const g = createGame(lv);
  const e = createEnemy(0, 'agir', 10, 10, []);
  e.hull = 0; // +x yonune bakiyor; mermi +x yonunde gider -> arkadan
  g.enemies.push(e);
  g.shells.push({ x: e.x - 4, y: e.y, dx: 1, dy: 0, speed: 1, traveled: 0, range: 999, owner: 'player', dmg: 25 });
  step(g, 0.001, {});
  assert.equal(e.armor, ENEMY_TYPES.agir.armor - 50);
});

test('girdi: manuel hareket hedef yolunu iptal eder', () => {
  const g = createGame(tinyLevel());
  step(g, 0.02, { destination: { x: px(10), y: px(10) } });
  assert.ok(g.navKey !== null);
  step(g, 0.02, { moveX: 1, moveY: 0, destination: { x: px(10), y: px(10) } });
  assert.equal(g.navPath, null);
});

test('girdi: tanka dokunma (dur) hareketi keser', () => {
  const g = createGame(tinyLevel());
  g.tank.vx = 100; g.tank.vy = 0;
  for (let i = 0; i < 60; i++) step(g, 0.02, { destination: { x: g.tank.x, y: g.tank.y } });
  assert.ok(Math.abs(g.tank.vx) < 5);
});

test('girdi: sema yardimcilari', () => {
  assert.deepEqual(keysVector(true, false, false, false), { moveX: -1, moveY: 0 });
  const d = keysVector(true, false, true, false);
  assert.ok(Math.abs(d.moveX + Math.SQRT1_2) < 1e-9);
  const s = stickVector(0, 0, 100, 0, 50);
  assert.equal(s.moveX, 1);
  assert.equal(stickVector(0, 0, 2, 0, 50).moveX, 0, 'olu bolge');
  const p = dpadVector(0, 0, 10, 10, 50);
  assert.equal(p.moveX, Math.SQRT1_2 > 0.7 ? Math.round(Math.cos(Math.PI / 4) * 1000) / 1000 : 0);
  const tap = classifyTap(0, 0, { x: 0, y: 0 }, []);
  assert.equal(tap.kind, 'dur');
  assert.equal(classifyTap(500, 500, { x: 0, y: 0 }, []).kind, 'git');
  assert.equal(classifyTap(100, 100, { x: 0, y: 0 }, [{ id: 3, x: 100, y: 100, alive: true }]).id, 3);
});

test('kayit: bozuk JSON varsayilana doner, bilinmeyen alanlar atilir', () => {
  const bad = { getItem: () => '{bozuk', setItem: () => {} };
  assert.deepEqual(loadSave(bad), defaultSave());
  const weird = sanitizeSave({ ayarlar: { sema: 'hack', tusBoyutu: 9 }, ilerleme: { acik: 99 } });
  assert.equal(weird.ayarlar.sema, 'tuslu');
  assert.equal(weird.ayarlar.tusBoyutu, 1);
  assert.equal(weird.ilerleme.acik, 1);
});

test('kayit: yazma sonrasi okuma ayar ve ilerlemeyi korur', () => {
  const mem = new Map();
  const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const d = defaultSave();
  d.ayarlar.sema = 'kaydirma';
  recordResult(d, 1, { won: true, time: 200, badges: { hedefSure: true, zirh: false } });
  assert.ok(writeSave(st, d));
  assert.ok(mem.has(SAVE_KEY));
  const back = loadSave(st);
  assert.equal(back.ayarlar.sema, 'kaydirma');
  assert.equal(back.ilerleme.acik, 2, 'sonraki gorev acilir');
  assert.equal(back.ilerleme.gorevler[1].rozetler.hedefSure, true);
});

test('dusman: takipte duvarin etrafindan dolanarak oyuncuya ulasir', () => {
  // 20x20 harita; x=10 sutununda 18 satirlik duvar, en altta gecit
  const g = new Grid(mapRows(20, 20, (c, r) => (c === 10 && r < 18 ? '#' : '.')));
  const e = createEnemy(0, 'avci', 5, 5, []);
  const player = { x: px(15), y: px(5) };
  const ctx = { grid: g, player, canSee: () => true, fire: () => {} };
  for (let i = 0; i < 60 * 40; i++) updateEnemy(e, 1 / 60, ctx);
  const d = Math.hypot(e.x - player.x, e.y - player.y) / TILE;
  assert.ok(d < 3, `dusman oyuncuya ulasamadi (uzaklik ${d.toFixed(1)} karo)`);
});
