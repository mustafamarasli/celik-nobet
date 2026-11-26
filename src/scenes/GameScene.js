// Oyun sahnesi: simulasyonu (core/game.js) calistirir, Phaser ile cizer.
// Sahne disariya sadece callback'lerle baglidir: onEnd(sonuc), onHud(oyun).
import { TILE, COLS, ROWS, PLAYER, TOWER, TILE_CHARS } from '../config/balance.js';
import { createGame, step } from '../core/game.js';
import { InputController } from '../input/controller.js';
import { makeTextures, enemyHullKey, enemyTint, paintTile } from '../art/sprites.js';

const W = COLS * TILE;
const H = ROWS * TILE;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  // data: { level, zorluk, sema, solak, boyut, saydamlik, sarsinti, sfx, onEnd, onHud, onPause }
  init(data) {
    this.data_ = data;
    this.paused = false;
    this.hudTimer = 0;
    this.erased = null;
  }

  create() {
    const d = this.data_;
    makeTextures(this);
    this.g = createGame(d.level, { difficulty: d.zorluk });
    this.sfx = d.sfx;
    this.sfx.setOptions({ sesEfekt: d.sesEfekt });
    this.shake = d.sarsinti !== false;

    this.cameras.main.setBounds(0, 0, W, H);
    this.cameras.main.setZoom(1.3);
    this.cameras.main.setBackgroundColor(0x0f1a2e);

    // Zemin: tum karolar tek bir canvas dokusuna cizilir (hizli).
    this.buildMap();

    // Sis: dokunulmayan alan karanlik, gezilen alan acik.
    // Sis yari cozunurlukte (bellek ve mobil GPU icin); her karo 16x16 piksel.
    this.fog = this.add.renderTexture(0, 0, W / 2, H / 2).setOrigin(0, 0).setScale(2).setDepth(60);
    this.fog.fill(0x0a0d14, 0.94);
    this.erased = new Uint8Array(COLS * ROWS);
    this.refreshFog();

    // Hedef nesneleri
    this.towerSprites = this.g.towers.map((t) => this.add.image(t.x, t.y, 'tower_off').setDepth(5));
    this.towerRings = this.add.graphics().setDepth(6);
    this.exitSprite = this.add.image(this.g.exit.x, this.g.exit.y, 'exit_closed').setDepth(5);
    this.pickupSprites = this.g.pickups.map((p) =>
      this.add.image(p.c * TILE + TILE / 2, p.r * TILE + TILE / 2, `pk_${p.kind}`).setDepth(4));

    // Tank
    this.hull = this.add.image(this.g.tank.x, this.g.tank.y, 'hull').setDepth(20);
    this.turret = this.add.image(this.g.tank.x, this.g.tank.y, 'turret').setDepth(21);

    // Dusmanlar ve mermiler (ihtiyaca gore olusur)
    this.enemySprites = new Map();
    this.shellGroup = this.add.group();
    this.fx = this.add.group();

    // Kamera tanki takip eder
    this.cameras.main.startFollow(this.hull, true, 0.12, 0.12);

    // Kontroller
    this.controller = new InputController(this, {
      sema: d.sema, solak: d.solak, boyut: d.boyut, saydamlik: d.saydamlik,
    });
    this.controller.attach(this.g);

    this.input.keyboard?.on('keydown-ESC', () => this.requestPause());
    this.events.once('shutdown', () => this.teardown());
    this.onVisibility = () => { if (document.hidden) this.requestPause(); };
    document.addEventListener('visibilitychange', this.onVisibility);

    this.pushHud(true);
  }

  teardown() {
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.controller?.detach();
  }

  requestPause() {
    if (this.g.status === 'playing' && !this.paused) this.data_.onPause?.();
  }

  setPaused(p) {
    this.paused = p;
  }

  buildMap() {
    const grid = this.g.grid;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) paintTile(ctx, grid.terrainAt(c, r), c * TILE, r * TILE, TILE);
    }
    this.mapCanvas = canvas;
    if (this.textures.exists('mapbg')) this.textures.remove('mapbg');
    this.textures.addCanvas('mapbg', canvas);
    this.add.image(0, 0, 'mapbg').setOrigin(0, 0).setDepth(0);
  }

  // Yeni acilan karolari sisten temizle (cift silme yok).
  refreshFog() {
    const v = this.g.visited;
    for (let k = 0; k < v.length; k++) {
      if (v[k] && !this.erased[k]) {
        this.erased[k] = 1;
        const r = Math.floor(k / COLS);
        const c = k - r * COLS;
        this.fog.erase('clear16', c * 16, r * 16);
      }
    }
  }

  // Bir karo kumu/torba degisti: zemini yeniden ciz.
  redrawTile(c, r) {
    const terrain = this.g.grid.terrainAt(c, r);
    paintTile(this.mapCanvas.getContext('2d'), terrain, c * TILE, r * TILE, TILE);
    this.textures.get('mapbg').refresh();
  }

  update(_t, dtMs) {
    if (this.paused || this.g.status !== 'playing') return;
    const dt = Math.min(0.05, dtMs / 1000);
    const input = this.controller.getInput();
    step(this.g, dt, input);
    this.handleEvents();
    this.syncSprites();
    this.refreshFog();

    const mult = this.g.fastTimer > 0 ? PLAYER.fastReloadMult : 1;
    this.controller.setReloadFrac(1 - this.g.tank.reload / (PLAYER.reloadSec * mult));


    this.hudTimer += dt;
    if (this.hudTimer > 0.1) { this.hudTimer = 0; this.pushHud(false); }

    if (this.g.status !== 'playing') this.finish();
  }

  handleEvents() {
    for (const ev of this.g.events) {
      switch (ev.type) {
        case 'shot': this.sfx.shot(); this.puff(ev.x, ev.y, 0xf2f4f7); break;
        case 'enemyShot': this.sfx.shot(); this.puff(ev.x, ev.y, 0xffb070); break;
        case 'hit': this.sfx.hit(); this.spark(ev.x, ev.y); break;
        case 'kill': this.sfx.explode(); this.boom(ev.x, ev.y); break;
        case 'damaged': this.sfx.hit(); this.spark(ev.x, ev.y); if (this.shake) this.cameras.main.shake(120, 0.004); break;
        case 'impact': this.sfx.impact(); this.spark(ev.x, ev.y); break;
        case 'sandbag': this.sfx.sandbag(); this.redrawTile(ev.c, ev.r); break;
        case 'towerOn': this.sfx.tower(); break;
        case 'pickup': this.sfx.pickup(); break;
        default: break;
      }
    }
  }

  syncSprites() {
    const { tank, towers, exit, enemies, shells, visited, grid } = this.g;
    this.hull.setPosition(tank.x, tank.y).setRotation(tank.hull);
    this.turret.setPosition(tank.x, tank.y).setRotation(tank.turret);

    towers.forEach((t, i) => {
      this.towerSprites[i].setTexture(t.active ? 'tower_on' : 'tower_off');
    });
    this.exitSprite.setTexture(exit.open ? 'exit_open' : 'exit_closed');

    this.towerRings.clear();
    towers.forEach((t) => {
      if (t.active || t.progress <= 0) return;
      const f = Math.min(1, t.progress / TOWER.captureSec);
      this.towerRings.lineStyle(3, 0x2ee6c8, 0.9);
      this.towerRings.beginPath();
      this.towerRings.arc(t.x, t.y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, false);
      this.towerRings.strokePath();
    });

    this.g.pickups.forEach((p, i) => { this.pickupSprites[i].setVisible(!p.taken); });

    // Dusmanlar
    const seenIds = new Set();
    for (const e of enemies) {
      if (!e.alive) {
        const sp = this.enemySprites.get(e.id);
        if (sp) { sp.hull.destroy(); sp.turret.destroy(); sp.warn.destroy(); this.enemySprites.delete(e.id); }
        continue;
      }
      let sp = this.enemySprites.get(e.id);
      if (!sp) {
        sp = {
          hull: this.add.image(e.x, e.y, enemyHullKey(e.type)).setTint(enemyTint(e.type)).setDepth(18),
          turret: this.add.image(e.x, e.y, 'turret').setTint(enemyTint(e.type)).setDepth(19),
          warn: this.add.image(e.x, e.y, 'spark').setDepth(30),
        };
        if (e.type === 'agir') { sp.hull.setScale(1.25); sp.turret.setScale(1.25); }
        if (e.type === 'taret') { sp.hull.setScale(1); }
        this.enemySprites.set(e.id, sp);
      }
      const shown = this.isVisible(e.x, e.y);
      sp.hull.setVisible(shown).setPosition(e.x, e.y).setRotation(e.hull);
      sp.turret.setVisible(shown).setPosition(e.x, e.y).setRotation(e.turret);
      sp.warn.setVisible(shown && e.warn > 0).setPosition(e.x, e.y - 22);
      seenIds.add(e.id);
    }

    // Mermiler
    this.shellGroup.clear(true, true);
    for (const s of shells) {
      const img = this.add.image(s.x, s.y, 'shell').setRotation(Math.atan2(s.dy, s.dx)).setDepth(25);
      if (s.owner === 'enemy') img.setTint(0xff8a3d);
      this.shellGroup.add(img);
    }
  }

  isVisible(x, y) {
    const c = Math.floor(x / TILE);
    const r = Math.floor(y / TILE);
    return c >= 0 && r >= 0 && c < COLS && r < ROWS && this.g.visited[r * COLS + c] === 1;
  }

  puff(x, y, color) {
    const p = this.add.image(x, y, 'puff').setTint(color).setDepth(40).setScale(0.6);
    this.tweens.add({ targets: p, scale: 1.4, alpha: 0, duration: 260, onComplete: () => p.destroy() });
  }

  spark(x, y) {
    for (let i = 0; i < 4; i++) {
      const p = this.add.image(x, y, 'spark').setDepth(41);
      this.tweens.add({
        targets: p, x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 40,
        alpha: 0, duration: 300, onComplete: () => p.destroy(),
      });
    }
  }

  boom(x, y) {
    for (let i = 0; i < 8; i++) {
      const p = this.add.image(x, y, 'puff').setTint(i % 2 ? 0xff7a1a : 0xf2d27a).setDepth(41);
      this.tweens.add({
        targets: p, x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 90,
        scale: 1.8, alpha: 0, duration: 420, onComplete: () => p.destroy(),
      });
    }
    if (this.shake) this.cameras.main.shake(200, 0.006);
  }

  pushHud(force) {
    this.data_.onHud?.(this.g, force);
  }

  finish() {
    this.controller.setReloadFrac(0);
    if (this.g.status === 'won') this.sfx.win(); else this.sfx.lose();
    this.time.delayedCall(700, () => this.data_.onEnd?.(this.g.result));
  }

  // Dis cagri: pause ekranindan devam
  resume() { this.setPaused(false); }
}
