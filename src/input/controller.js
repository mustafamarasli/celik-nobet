// Uc kontrol semasi (tuslu / kaydirmali / dokunmatik) + klavye.
// Hepsi ayni InputState'i uretir: { moveX, moveY, fire, targetId, destination }.
// Oyun mantigi semayi bilmez.
import { stickVector, dpadVector, keysVector, classifyTap, emptyInput } from '../core/input-logic.js';

const MIN_TOUCH = 56; // px, en kucuk dokunma hedefi

export class InputController {
  // scene: Phaser sahnesi; opts: { sema, solak, boyut(0.85|1|1.2), saydamlik }
  constructor(scene, opts) {
    this.scene = scene;
    this.opts = { sema: 'tuslu', solak: false, boyut: 1, saydamlik: 0.6, ...opts };
    this.pad = { id: null, moveX: 0, moveY: 0 };
    this.stick = { id: null, ox: 0, oy: 0, moveX: 0, moveY: 0 };
    this.firePointers = new Set();
    this.targetId = null;
    this.destination = null;
    this.reloadFrac = 0;
    this.fireLayer = null;
    this.game = null;
  }

  attach(game) {
    this.game = game;
    const s = this.scene;
    s.input.addPointer(3);
    this.gfx = s.add.graphics().setScrollFactor(0).setDepth(1000);
    this.keys = s.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE');
    s.input.on('pointerdown', this.onDown, this);
    s.input.on('pointermove', this.onMove, this);
    s.input.on('pointerup', this.onUp, this);
    s.input.on('pointerupoutside', this.onUp, this);
    this.onResize = () => this.layout();
    s.scale.on('resize', this.onResize);
    this.layout();
  }

  detach() {
    const s = this.scene;
    s.input.off('pointerdown', this.onDown, this);
    s.input.off('pointermove', this.onMove, this);
    s.input.off('pointerup', this.onUp, this);
    s.input.off('pointerupoutside', this.onUp, this);
    s.scale.off('resize', this.onResize);
    this.gfx?.destroy();
    this.reset();
  }

  // Pointer iptali / uygulama arka plana: basili kalan tum girdiler sifirlanir.
  reset() {
    this.pad = { id: null, moveX: 0, moveY: 0 };
    this.stick = { id: null, ox: 0, oy: 0, moveX: 0, moveY: 0 };
    this.firePointers.clear();
    this.destination = null;
    this.targetId = null;
  }

  setOptions(opts) {
    this.opts = { ...this.opts, ...opts };
    this.reset();
    this.layout();
  }

  get size() {
    return this.scene.scale.gameSize;
  }

  // Ekran (piksel) koordinatlarina gore duzen: solak aynalanir.
  layout() {
    const { width: w, height: h } = this.size;
    const m = this.opts.solak ? -1 : 1;
    const base = Math.max(MIN_TOUCH, 64 * this.opts.boyut);
    this.padR = Math.max(MIN_TOUCH * 1.1, base * 1.15);
    this.padC = { x: this.opts.solak ? w - 110 : 110, y: h - 180 };
    this.fireR = Math.max(MIN_TOUCH * 0.9, base * 0.85);
    this.fireC = { x: this.opts.solak ? 110 : w - 110, y: h - 180 };
    this.stickZone = { x0: this.opts.solak ? w / 2 : 0, x1: this.opts.solak ? w : w / 2, y0: h * 0.35 };
    this.mirror = m;
    this.draw();
  }

  inFire(x, y) {
    return Math.hypot(x - this.fireC.x, y - this.fireC.y) <= this.fireR * 1.25;
  }

  inPad(x, y) {
    return Math.hypot(x - this.padC.x, y - this.padC.y) <= this.padR * 1.35;
  }

  inStickZone(x, y) {
    const z = this.stickZone;
    return x >= z.x0 && x < z.x1 && y >= z.y0 && y < this.size.height - 10;
  }

  onDown(p) {
    const x = p.x;
    const y = p.y;
    if (this.inFire(x, y)) {
      this.firePointers.add(p.id);
      this.draw();
      return;
    }
    const sema = this.opts.sema;
    if (sema === 'tuslu' && this.inPad(x, y) && this.pad.id === null) {
      this.pad.id = p.id;
      this.updatePad(x, y);
      return;
    }
    if (sema === 'kaydirma' && this.inStickZone(x, y) && this.stick.id === null) {
      this.stick.id = p.id;
      this.stick.ox = x;
      this.stick.oy = y;
      this.stick.moveX = 0;
      this.stick.moveY = 0;
      return;
    }
    this.tapMap(p);
  }

  onMove(p) {
    if (p.id === this.pad.id) this.updatePad(p.x, p.y);
    if (p.id === this.stick.id) {
      const v = stickVector(this.stick.ox, this.stick.oy, p.x, p.y, 70);
      this.stick.moveX = v.moveX;
      this.stick.moveY = v.moveY;
    }
  }

  onUp(p) {
    if (p.id === this.pad.id) { this.pad = { id: null, moveX: 0, moveY: 0 }; }
    if (p.id === this.stick.id) { this.stick = { id: null, ox: 0, oy: 0, moveX: 0, moveY: 0 }; }
    if (this.firePointers.delete(p.id)) this.draw();
    this.draw();
  }

  // Tuslu: parmak tuslar arasinda kayarak yon degistirir (surekli guncelleme).
  updatePad(x, y) {
    const d = dpadVector(this.padC.x, this.padC.y, x, y, this.padR);
    this.pad.moveX = d.moveX;
    this.pad.moveY = d.moveY;
  }

  tapMap(p) {
    if (!this.game) return;
    const cam = this.scene.cameras.main;
    const wp = cam.getWorldPoint(p.x, p.y);
    const tap = classifyTap(wp.x, wp.y, this.game.tank, this.game.enemies);
    if (tap.kind === 'hedef') {
      this.targetId = tap.id;
      return;
    }
    if (this.opts.sema === 'dokunma') {
      if (tap.kind === 'dur') {
        this.destination = { x: this.game.tank.x, y: this.game.tank.y };
      } else {
        this.destination = { x: wp.x, y: wp.y };
      }
      this.targetId = null;
    } else {
      this.targetId = null;
    }
  }

  // Oyun icin InputState
  getInput() {
    const k = this.keys;
    const kv = k
      ? keysVector(k.A.isDown || k.LEFT.isDown, k.D.isDown || k.RIGHT.isDown, k.W.isDown || k.UP.isDown, k.S.isDown || k.DOWN.isDown)
      : { moveX: 0, moveY: 0 };
    const pad = this.pad;
    const stk = this.stick;
    let moveX = kv.moveX || pad.moveX || stk.moveX;
    let moveY = kv.moveY || pad.moveY || stk.moveY;
    const fire = this.firePointers.size > 0 || (k?.SPACE?.isDown ?? false);
    const out = emptyInput();
    out.moveX = moveX;
    out.moveY = moveY;
    out.fire = fire;
    out.targetId = this.targetId;
    out.destination = this.opts.sema === 'dokunma' ? this.destination : null;
    return out;
  }

  setReloadFrac(f) {
    if (Math.abs(f - this.reloadFrac) > 0.01) {
      this.reloadFrac = f;
      this.draw();
    }
  }

  draw() {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const a = this.opts.saydamlik;
    const sema = this.opts.sema;

    if (sema === 'tuslu') {
      // Yon tusu: 4 kol + merkez (kosegenler yorumlanir)
      g.fillStyle(0x0f1a2e, a * 0.6);
      g.fillCircle(this.padC.x, this.padC.y, this.padR);
      g.lineStyle(2, 0xd8c08a, a);
      g.strokeCircle(this.padC.x, this.padC.y, this.padR);
      const ang = (this.pad.moveX || this.pad.moveY) ? Math.atan2(this.pad.moveY, this.pad.moveX) : null;
      if (ang !== null) {
        g.fillStyle(0x2ee6c8, a);
        g.fillCircle(this.padC.x + Math.cos(ang) * this.padR * 0.6, this.padC.y + Math.sin(ang) * this.padR * 0.6, 12);
      }
    } else if (sema === 'kaydirma' && this.stick.id !== null) {
      g.fillStyle(0x0f1a2e, a * 0.5);
      g.fillCircle(this.stick.ox, this.stick.oy, 70);
      g.fillStyle(0x2ee6c8, a);
      g.fillCircle(this.stick.ox + this.stick.moveX * 70, this.stick.oy + this.stick.moveY * 70, 22);
    }

    // Ates tusu + dolum halkasi (ates tusunda gorunur)
    g.fillStyle(0xff7a1a, a * 0.7);
    g.fillCircle(this.fireC.x, this.fireC.y, this.fireR);
    g.lineStyle(3, 0xf2f4f7, a);
    g.strokeCircle(this.fireC.x, this.fireC.y, this.fireR);
    // Dolum halkasi: ates tusu basiliyken gorunur; dolan oran kadar yay cizer.
    if (this.firePointers.size > 0) {
      g.lineStyle(5, 0x2ee6c8, Math.max(a, 0.8));
      g.beginPath();
      g.arc(this.fireC.x, this.fireC.y, this.fireR + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.reloadFrac, false);
      g.strokePath();
    }
  }
}
