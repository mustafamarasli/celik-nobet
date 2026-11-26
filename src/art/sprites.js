// Ozgun piksel sanat: tum sprite'lar kodla uretilir (harici gorsel yok).
// Palet: gece lacivertı, kum beji, haki, sinyal turkuazı, uyari turuncusu.
export const PALETTE = {
  night: 0x0f1a2e,
  sand: 0xd8c08a,
  sandDark: 0xa8905a,
  khaki: 0x6b7a3a,
  khakiDark: 0x3f4a22,
  mud: 0x4a4424,
  mudDark: 0x2e2a16,
  asphalt: 0x3a3f4d,
  asphaltLine: 0xd8c08a,
  rock: 0x6e6a64,
  rockLight: 0x98928a,
  rockDark: 0x3b3834,
  bag: 0xc9b07a,
  bagDark: 0x7d6a3e,
  turquoise: 0x2ee6c8,
  orange: 0xff7a1a,
  steel: 0x9aa3ad,
  white: 0xf2f4f7,
  black: 0x0a0d14,
  green: 0x5fd068,
};

const T = 32;

// Yardimci: 1 piksel = 1 birim cizimi.
function px(g, x, y, w, h, color) {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, h);
}

function gen(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

// Tum dokular: karolar, tank parcalari, dusmanlar, mermi, nesneler.
export function makeTextures(scene) {
  // --- Zemin karolari ---
  gen(scene, 'tile_kum', T, T, (g) => {
    px(g, 0, 0, T, T, PALETTE.sand);
    for (let i = 0; i < 14; i++) px(g, (i * 11) % 29 + 1, (i * 7) % 29 + 1, 2, 1, PALETTE.sandDark);
  });
  gen(scene, 'tile_camur', T, T, (g) => {
    px(g, 0, 0, T, T, PALETTE.mud);
    for (let i = 0; i < 10; i++) px(g, (i * 13) % 27 + 2, (i * 5) % 27 + 2, 3, 2, PALETTE.mudDark);
  });
  gen(scene, 'tile_asfalt', T, T, (g) => {
    px(g, 0, 0, T, T, PALETTE.asphalt);
    px(g, 0, 15, T, 2, PALETTE.asphaltLine);
    px(g, 4, 15, 8, 2, PALETTE.asphalt);
  });
  gen(scene, 'tile_kaya', T, T, (g) => {
    px(g, 0, 0, T, T, PALETTE.rockDark);
    px(g, 2, 2, 26, 26, PALETTE.rock);
    px(g, 4, 4, 8, 4, PALETTE.rockLight);
    px(g, 18, 16, 6, 3, PALETTE.rockLight);
  });
  gen(scene, 'tile_torba', T, T, (g) => {
    px(g, 0, 0, T, T, PALETTE.sand);
    for (let r = 0; r < 4; r++) px(g, 2, 3 + r * 7, 28, 5, PALETTE.bag);
    for (let r = 0; r < 4; r++) px(g, 2, 7 + r * 7, 28, 1, PALETTE.bagDark);
  });

  // --- Tank govdesi (+x yonune bakar) ---
  gen(scene, 'hull', T, T, (g) => {
    px(g, 0, 2, T, 28, PALETTE.khakiDark);          // paletler
    px(g, 0, 5, T, 22, PALETTE.khakiDark);
    px(g, 2, 6, 28, 20, PALETTE.khaki);
    px(g, 4, 9, 22, 14, PALETTE.sand);
    px(g, 22, 11, 6, 10, PALETTE.sandDark);         // on
    px(g, 6, 15, 12, 2, PALETTE.sandDark);
    px(g, 0, 2, 6, 2, PALETTE.black);               // palet dislari
    px(g, 0, 28, 6, 2, PALETTE.black);
  });

  // --- Taret (merkezde) ---
  gen(scene, 'turret', T, T, (g) => {
    px(g, 16, 14, 16, 4, PALETTE.khakiDark);        // namlu
    px(g, 26, 13, 4, 6, PALETTE.black);             // namlu agzi
    g.fillStyle(PALETTE.khaki, 1);
    g.fillCircle(16, 16, 8);
    g.fillStyle(PALETTE.sand, 1);
    g.fillCircle(16, 16, 4);
  });

  // --- Sabit taret tabani ---
  gen(scene, 'base', 28, 28, (g) => {
    px(g, 0, 0, 28, 28, PALETTE.steel);
    px(g, 3, 3, 22, 22, PALETTE.rockDark);
    px(g, 9, 9, 10, 10, PALETTE.steel);
  });

  // --- Mermi ve efektler ---
  gen(scene, 'shell', 6, 4, (g) => {
    px(g, 0, 0, 6, 4, PALETTE.sand);
    px(g, 4, 1, 2, 2, PALETTE.orange);
  });
  gen(scene, 'puff', 16, 16, (g) => {
    g.fillStyle(PALETTE.white, 1);
    g.fillCircle(8, 8, 8);
  });
  gen(scene, 'spark', 6, 6, (g) => {
    px(g, 0, 0, 6, 6, PALETTE.orange);
  });
  gen(scene, 'clear', T, T, (g) => {
    px(g, 0, 0, T, T, 0xffffff);
  });
  gen(scene, 'clear16', 16, 16, (g) => {
    px(g, 0, 0, 16, 16, 0xffffff);
  });
  gen(scene, 'fogblack', T, T, (g) => {
    px(g, 0, 0, T, T, PALETTE.night);
  });

  // --- Nesneler ---
  gen(scene, 'tower_off', T, T, (g) => {
    px(g, 8, 20, 16, 10, PALETTE.rockDark);
    px(g, 15, 4, 2, 18, PALETTE.steel);
    px(g, 11, 4, 10, 2, PALETTE.steel);
  });
  gen(scene, 'tower_on', T, T, (g) => {
    px(g, 8, 20, 16, 10, PALETTE.rockDark);
    px(g, 15, 4, 2, 18, PALETTE.turquoise);
    px(g, 11, 4, 10, 2, PALETTE.turquoise);
    g.fillStyle(PALETTE.turquoise, 0.35);
    g.fillCircle(16, 8, 7);
  });
  gen(scene, 'exit_closed', T, T, (g) => {
    px(g, 15, 4, 2, 24, PALETTE.steel);
    px(g, 17, 4, 10, 6, PALETTE.rockDark);
  });
  gen(scene, 'exit_open', T, T, (g) => {
    px(g, 15, 4, 2, 24, PALETTE.steel);
    px(g, 17, 4, 10, 6, PALETTE.green);
  });
  gen(scene, 'pk_tamir', 24, 24, (g) => {
    g.fillStyle(PALETTE.green, 1); g.fillCircle(12, 12, 11);
    px(g, 10, 5, 4, 14, PALETTE.white); px(g, 5, 10, 14, 4, PALETTE.white);
  });
  gen(scene, 'pk_sis', 24, 24, (g) => {
    g.fillStyle(PALETTE.steel, 1); g.fillCircle(12, 12, 11);
    g.fillStyle(PALETTE.white, 1); g.fillCircle(9, 12, 4); g.fillCircle(15, 11, 5);
  });
  gen(scene, 'pk_hizli', 24, 24, (g) => {
    g.fillStyle(PALETTE.turquoise, 1); g.fillCircle(12, 12, 11);
    px(g, 10, 5, 4, 8, PALETTE.night); px(g, 9, 13, 6, 6, PALETTE.night);
  });
}

// Dusman turune gore doku anahtari
export function enemyHullKey(type) {
  return type === 'taret' ? 'base' : 'hull';
}

// Dusman rengi: govde tint'i
export function enemyTint(type) {
  return { gozcu: 0xff9a5a, avci: 0xe6d060, taret: 0xbfc7d1, agir: 0x9ad068 }[type] ?? 0xffffff;
}

// Tile anahtari: arazi adi -> doku
export function tileKey(terrain) {
  return { kum: 'tile_kum', camur: 'tile_camur', asfalt: 'tile_asfalt', kaya: 'tile_kaya', torba: 'tile_torba' }[terrain] ?? 'tile_kum';
}

// Karo, 2D canvas uzerine cizilir (tek tek GPU cizimi yerine): harita olusumu milisaniyeler surer.
export function hex(n) {
  return '#' + n.toString(16).padStart(6, '0');
}

export function paintTile(ctx, terrain, x, y, T = 32) {
  const base = {
    kum: PALETTE.sand, camur: PALETTE.mud, asfalt: PALETTE.asphalt, kaya: PALETTE.rock, torba: PALETTE.bag,
  }[terrain] ?? PALETTE.sand;
  ctx.fillStyle = hex(base);
  ctx.fillRect(x, y, T, T);
  // Sabit (konumdan turetilen) benekler: her yenilemede ayni desen
  const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const speck = { camur: PALETTE.mudDark, kaya: PALETTE.rockDark, torba: PALETTE.bagDark }[terrain] ?? PALETTE.sandDark;
  ctx.fillStyle = hex(speck);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + ((h >> (i * 5)) % 26) + 3, y + ((h >> (i * 5 + 2)) % 26) + 3, 2, 1);
  }
  if (terrain === 'asfalt') {
    ctx.fillStyle = hex(PALETTE.asphaltLine);
    for (let i = 0; i < T; i += 16) ctx.fillRect(x + i + 4, y + 15, 8, 2);
  } else if (terrain === 'kaya') {
    ctx.fillStyle = hex(PALETTE.rockDark);
    ctx.fillRect(x, y, T, 2);
    ctx.fillRect(x, y, 2, T);
    ctx.fillStyle = hex(PALETTE.rockLight);
    ctx.fillRect(x + 5, y + 5, 8, 3);
  } else if (terrain === 'torba') {
    ctx.fillStyle = hex(PALETTE.bagDark);
    for (let i = 0; i < T; i += 8) ctx.fillRect(x + 2, y + i + 2, T - 4, 1);
  }
}
