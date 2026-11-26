// Arayuz denetleyicisi: ekran gecisleri, ayarlar, gorev secimi, HUD, sonuc.
import { ENEMY_TYPES, DIFFICULTY, TILE_CHARS } from '../config/balance.js';
import { loadSave, writeSave, recordResult } from '../storage/save.js';
import { validateLevel } from '../core/level.js';
import { GameScene } from '../scenes/GameScene.js';
import { createSfx } from '../audio/sfx.js';

const TOTAL = 8;
const $ = (id) => document.getElementById(id);
const SCHEMES = [
  { k: 'tuslu', t: 'Tuşlu' },
  { k: 'kaydirma', t: 'Kaydırmalı' },
  { k: 'dokunma', t: 'Dokunmatik' },
];
const HINTS = {
  tuslu: 'Sol taraftaki tuşlarda parmağını kaydırarak yön değiştir. Sağdaki turuncu tuş ateş eder.',
  kaydirma: 'Sol yarıda parmağını sürükle: yön ve hız buradan gelir. Sağdaki turuncu tuş ateş eder.',
  dokunma: 'Haritaya dokun, tank oraya gitsin. Düşmana dokun, hedef seç. Tanka dokun, dur. Ateş için turuncu tuş.',
};

const sfx = createSfx();
let save = loadSave(localStorage);
let phaser = null;
let current = { id: 1, zorluk: save.ayarlar.zorluk, data: null };
const cache = new Map();
let hudHidden = true;
let toastTimer = null;

// ---------- Ekran yonetimi ----------
export function show(id) {
  for (const s of document.querySelectorAll('#ui .screen')) s.classList.add('hidden');
  $(`s-${id}`).classList.remove('hidden');
}

function bindNav() {
  document.querySelectorAll('[data-go]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.unlock();
      const to = b.dataset.go;
      if (to === 'levels') renderLevels();
      if (to === 'settings') renderSettings();
      show(to);
    });
  });
}

function persist() {
  if (!writeSave(localStorage, save)) toast('Kayıt yazılamadı (depolama dolu olabilir).');
}

// ---------- Gorev listesi ----------
function renderLevels() {
  const list = $('level-list');
  list.innerHTML = '';
  for (let id = 1; id <= TOTAL; id++) {
    const p = save.ilerleme.gorevler[id];
    const locked = id > save.ilerleme.acik;
    const btn = document.createElement('button');
    btn.className = `lvl${locked ? ' locked' : ''}`;
    btn.disabled = locked;
    const stars = p?.rozetler ? [p.rozetler.tamamlama, p.rozetler.hedefSure, p.rozetler.zirh].filter(Boolean).length : 0;
    btn.innerHTML = `<span class="n">${id}</span><span class="t">${locked ? 'Kilitli' : (levelName(id))}<small>${p?.enIyiSure != null ? `En iyi: ${fmt(p.enIyiSure)}` : (locked ? 'Önceki görevi tamamla' : 'Henüz oynanmadı')}</small></span><span class="st">${stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : ''}</span>`;
    btn.addEventListener('click', () => openInfo(id));
    list.appendChild(btn);
  }
}

const NAMES = {
  1: 'Kuzey Vadisi', 2: 'Kum Tepeleri', 3: 'Çamur Geçidi', 4: 'Asfalt Hattı',
  5: 'Taş Ocağı', 6: 'Demir Geçit', 7: 'Gece Sırtı', 8: 'Son Siper',
};
function levelName(id) { return `${id}. ${NAMES[id]}`; }

async function loadLevel(id) {
  if (cache.has(id)) return cache.get(id);
  const r = await fetch(`levels/gorev-${String(id).padStart(2, '0')}.json`);
  if (!r.ok) throw new Error(`Gorev ${id} yuklenemedi (${r.status})`);
  const lv = await r.json();
  const v = validateLevel(lv);
  if (!v.ok) throw new Error(`Gorev ${id} gecersiz: ${v.hatalar.join('; ')}`);
  cache.set(id, lv);
  return lv;
}

// ---------- Gorev bilgisi ----------
function openInfo(id) {
  current.id = id;
  const p = save.ilerleme.gorevler[id];
  $('info-title').textContent = levelName(id);
  const badges = p?.rozetler ?? {};
  const body = $('info-body');
  body.innerHTML = `
    <div class="prose">
      <p><b>Hedef:</b> 3 sinyal kulesini etkinleştir, sonra tahliye noktasına ulaş.</p>
      <p><b>Zorluk:</b> ${'★'.repeat(zorlukOf(id))}${'☆'.repeat(5 - zorlukOf(id))}</p>
      <p><b>En iyi süre:</b> ${p?.enIyiSure != null ? fmt(p.enIyiSure) : '-'}</p>
    </div>
    <div class="badges">
      <span class="badge ${badges.tamamlama ? 'on' : ''}">Tamamla</span>
      <span class="badge ${badges.hedefSure ? 'on' : ''}">Hedef süre</span>
      <span class="badge ${badges.zirh ? 'on' : ''}">Zırh %50+</span>
    </div>`;
  const seg = $('info-diff');
  seg.innerHTML = '';
  for (const [k, d] of Object.entries(DIFFICULTY)) {
    const b = document.createElement('button');
    b.textContent = d.label;
    if (save.ayarlar.zorluk === k) b.classList.add('on');
    b.addEventListener('click', () => {
      save.ayarlar.zorluk = k;
      persist();
      openInfo(id);
    });
    seg.appendChild(b);
  }
  show('info');
}

function zorlukOf(id) {
  return { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 4, 8: 5 }[id];
}

// ---------- Ayarlar ----------
function renderSettings() {
  const a = save.ayarlar;
  const body = $('settings-body');
  body.innerHTML = `
    <div class="row"><label>Kontrol şeması</label></div>
    <div class="seg" id="set-sema"></div>
    <div class="row"><label>Solak yerleşimi</label><button class="switch ${a.solak ? 'on' : ''}" id="set-solak">${a.solak ? 'Açık' : 'Kapalı'}</button></div>
    <div class="row"><label>Tuş boyutu</label></div>
    <div class="seg" id="set-boyut"></div>
    <div class="row"><label>Tuş saydamlığı</label><input type="range" id="set-sayd" min="0.2" max="1" step="0.05" value="${a.tusSaydamlik}"></div>
    <div class="row"><label>Zorluk</label></div>
    <div class="seg" id="set-zorluk"></div>
    <div class="row"><label>Ses efektleri</label><button class="switch ${a.sesEfekt ? 'on' : ''}" id="set-ses">${a.sesEfekt ? 'Açık' : 'Kapalı'}</button></div>
    <div class="row"><label>Ekran sarsıntısı</label><button class="switch ${a.sarsinti ? 'on' : ''}" id="set-sars">${a.sarsinti ? 'Açık' : 'Kapalı'}</button></div>`;

  fillSeg($('set-sema'), SCHEMES.map((s) => [s.k, s.t]), a.sema, (v) => { a.sema = v; persist(); renderSettings(); applyToGame(); });
  fillSeg($('set-boyut'), [[0.85, 'Küçük'], [1, 'Orta'], [1.2, 'Büyük']], a.tusBoyutu, (v) => { a.tusBoyutu = v; persist(); renderSettings(); applyToGame(); });
  fillSeg($('set-zorluk'), Object.entries(DIFFICULTY).map(([k, d]) => [k, d.label]), a.zorluk, (v) => { a.zorluk = v; persist(); renderSettings(); });

  $('set-solak').onclick = () => { a.solak = !a.solak; persist(); renderSettings(); applyToGame(); };
  $('set-ses').onclick = () => { a.sesEfekt = !a.sesEfekt; persist(); renderSettings(); sfx.setOptions(a); };
  $('set-sars').onclick = () => { a.sarsinti = !a.sarsinti; persist(); renderSettings(); };
  $('set-sayd').oninput = (e) => { a.tusSaydamlik = Number(e.target.value); persist(); applyToGame(); };
}

function fillSeg(el, items, current, onPick) {
  el.innerHTML = '';
  for (const [k, label] of items) {
    const b = document.createElement('button');
    b.textContent = label;
    if (k === current) b.classList.add('on');
    b.addEventListener('click', () => { sfx.unlock(); onPick(k); });
    el.appendChild(b);
  }
}

function applyToGame() {
  const sc = phaser?.scene.getScene('game');
  if (sc?.controller) {
    sc.controller.setOptions({
      sema: save.ayarlar.sema, solak: save.ayarlar.solak,
      boyut: save.ayarlar.tusBoyutu, saydamlik: save.ayarlar.tusSaydamlik,
    });
  }
}

// ---------- Oyun ----------
const viewW = () => Math.max(320, Math.round(window.innerWidth || document.documentElement.clientWidth || 390));
const viewH = () => Math.max(480, Math.round(window.innerHeight || document.documentElement.clientHeight || 844));

function ensurePhaser() {
  if (phaser) return phaser;
  window.addEventListener('resize', () => {
    if (phaser?.isBooted) phaser.scale.resize(viewW(), viewH());
  });
  // CANVAS: iOS Safari'de WebGL RenderTexture/tint yollari bozuk cizim verebiliyor.
  // Harita 90x60 karo, CANVAS bu boyutta yeterince hizli.
  phaser = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'game-host',
    width: viewW(),
    height: viewH(),
    backgroundColor: '#0f1a2e',
    pixelArt: true,
    disableContextMenu: true,
    // Sabit boyut + elle yeniden boyutlandirma: RESIZE modunda ilk karede 0x0 olcum riski var.
    scale: { mode: Phaser.Scale.NONE },
    input: { activePointers: 3 },
    // Sesler src/audio/sfx.js ile uretilir; Phaser ikinci bir ses sistemi acmasin.
    audio: { noAudio: true },
    render: { antialias: false, roundPixels: true },
    scene: [GameScene],
  });
  return phaser;
}

async function startLevel(id, zorluk = save.ayarlar.zorluk) {
  sfx.unlock();
  current.id = id;
  let lv;
  try {
    lv = await loadLevel(id);
  } catch (err) {
    toast(String(err.message ?? err));
    return;
  }
  const game = ensurePhaser();
  const data = {
    level: lv,
    zorluk,
    sema: save.ayarlar.sema,
    solak: save.ayarlar.solak,
    boyut: save.ayarlar.tusBoyutu,
    saydamlik: save.ayarlar.tusSaydamlik,
    sarsinti: save.ayarlar.sarsinti,
    sesEfekt: save.ayarlar.sesEfekt,
    sfx,
    onHud: (g) => updateHud(g),
    onPause: () => pause(),
    onEnd: (res) => endLevel(res),
  };
  const boot = () => {
    const sm = game.scene;
    if (sm.isActive('game') || sm.isPaused('game')) sm.stop('game');
    sm.start('game', data);
  };
  // Sahne hazir degilse bekle
  if (game.isBooted) boot(); else game.events.once('ready', boot);
  showHud();
  hintFor(save.ayarlar.sema);
  $('s-pause').classList.add('hidden');
  $('s-result').classList.add('hidden');
  for (const s of ['splash', 'menu', 'levels', 'info', 'settings', 'howto']) $(`s-${s}`).classList.add('hidden');
}

function showHud() {
  $('hud').classList.remove('hidden');
  hudHidden = false;
}

function hideHud() {
  $('hud').classList.add('hidden');
  hudHidden = true;
}

function updateHud(g) {
  if (hudHidden) return;
  const pct = Math.max(0, Math.round((g.tank.armor / 100) * 100));
  const fill = $('armor-fill');
  fill.style.width = `${pct}%`;
  fill.classList.toggle('low', pct <= 30);
  $('armor-txt').textContent = `${pct}`;
  const on = g.towers.filter((t) => t.active).length;
  $('hud-towers').textContent = `Kule ${on}/3${g.exit.open ? ' · Tahliye açık' : ''}`;
  $('hud-time').textContent = fmt(g.time);
  drawMinimap(g);
}

// Mini harita: gezilen alan, kuleler, tahliye, tank.
function drawMinimap(g) {
  const cv = $('minimap');
  const ctx = cv.getContext('2d');
  const sx = cv.width / g.grid.cols;
  const sy = cv.height / g.grid.rows;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cv.width, cv.height);
  const colors = { kum: '#d8c08a', camur: '#4a4424', asfalt: '#3a3f4d', kaya: '#6e6a64', torba: '#c9b07a' };
  for (let r = 0; r < g.grid.rows; r++) {
    for (let c = 0; c < g.grid.cols; c++) {
      if (!g.visited[r * g.grid.cols + c]) continue;
      ctx.fillStyle = colors[g.grid.terrainAt(c, r)] ?? '#444';
      ctx.fillRect(c * sx, r * sy, Math.ceil(sx), Math.ceil(sy));
    }
  }
  for (const t of g.towers) {
    if (!g.visited[t.r * g.grid.cols + t.c]) continue;
    ctx.fillStyle = t.active ? '#2ee6c8' : '#8d97ab';
    ctx.fillRect(t.c * sx - 1, t.r * sy - 1, 3, 3);
  }
  if (g.visited[g.exit.r * g.grid.cols + g.exit.c]) {
    ctx.fillStyle = g.exit.open ? '#5fd068' : '#f2d27a';
    ctx.fillRect(g.exit.c * sx - 1, g.exit.r * sy - 1, 3, 3);
  }
  ctx.fillStyle = '#ffffff';
  const tc = g.tank.x / 32;
  const tr = g.tank.y / 32;
  ctx.fillRect(tc * sx - 1, tr * sy - 1, 3, 3);
}

function pause() {
  const sc = phaser?.scene.getScene('game');
  if (!sc || sc.g?.status !== 'playing') return;
  sc.setPaused(true);
  paintPauseScheme();
  $('s-pause').classList.remove('hidden');
}

function resume() {
  const sc = phaser?.scene.getScene('game');
  sc?.setPaused(false);
  $('s-pause').classList.add('hidden');
}

function paintPauseScheme() {
  fillSeg($('pause-scheme'), SCHEMES.map((s) => [s.k, s.t]), save.ayarlar.sema, (v) => {
    save.ayarlar.sema = v;
    persist();
    applyToGame();
    paintPauseScheme();
    hintFor(v);
  });
}

function quitToMenu() {
  const sc = phaser?.scene.getScene('game');
  if (sc) {
    sc.setPaused(true);
    phaser.scene.stop('game');
  }
  hideHud();
  $('s-pause').classList.add('hidden');
  $('s-result').classList.add('hidden');
  renderLevels();
  show('levels');
}

function endLevel(res) {
  if (!res) return;
  const id = current.id;
  recordResult(save, id, res, TOTAL);
  persist();
  hideHud();
  $('res-title').textContent = res.won ? 'Görev tamamlandı' : 'Görev başarısız';
  $('res-stats').innerHTML = `
    <div>Süre<b>${fmt(res.time)}</b></div>
    <div>Zırh<b>%${res.armorPct}</b></div>`;
  const badges = [
    ['Tamamla', res.badges.tamamlama],
    ['Hedef süre', res.badges.hedefSure],
    ['Zırh %50+', res.badges.zirh],
  ];
  $('res-badges').innerHTML = badges.map(([t, on]) => `<span class="badge ${on ? 'on' : ''}">${t}</span>`).join('');
  const next = $('res-next');
  const hasNext = res.won && id < TOTAL;
  next.classList.toggle('hidden', !hasNext);
  next.onclick = () => { $('s-result').classList.add('hidden'); startLevel(id + 1); };
  $('res-retry').onclick = () => { $('s-result').classList.add('hidden'); startLevel(id); };
  $('res-list').onclick = () => { $('s-result').classList.add('hidden'); quitToMenu(); };
  $('s-result').classList.remove('hidden');
}

function hintFor(sema) {
  if (save.ilerleme.egitimGoruldu[sema]) return;
  save.ilerleme.egitimGoruldu[sema] = true;
  persist();
  toast(HINTS[sema], 6000);
}

function toast(msg, ms = 3000) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
}

function fmt(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// ---------- Baslangic ----------
export function boot() {
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  bindNav();
  $('s-splash').addEventListener('click', () => { sfx.unlock(); show('menu'); });
  $('info-start').addEventListener('click', () => startLevel(current.id));
  $('btn-pause').addEventListener('click', () => pause());
  $('pause-resume').addEventListener('click', () => { sfx.unlock(); resume(); });
  $('pause-restart').addEventListener('click', () => { $('s-pause').classList.add('hidden'); startLevel(current.id); });
  $('pause-menu').addEventListener('click', () => quitToMenu());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !hudHidden) {
      if ($('s-pause').classList.contains('hidden')) pause(); else resume();
    }
  });
  sfx.setOptions(save.ayarlar);
  // Beklenmeyen hatalari oyuncuya goster (sessiz donma yerine)
  window.addEventListener("error", (e) => {
    const yer = e.filename ? ` (${String(e.filename).split('/').pop()}:${e.lineno})` : '';
    console.error('Hata:', e.error || e.message);
    toast("Hata: " + (e.message || "bilinmeyen") + yer, 8000);
  });
  window.addEventListener("unhandledrejection", (e) => {
    console.error('Yakalanmamis:', e.reason);
    toast("Hata: " + String(e.reason?.message ?? e.reason), 8000);
  });
  // Hata ayiklama kancasi (yalniz ?debug ile)
  if (location.search.includes('debug')) window.__celik = { game: () => phaser };
  // Ilk acilis: splash'ten sonra menu
  show('splash');
}
