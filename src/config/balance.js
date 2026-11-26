// Tum denge degerleri burada. Kod icine sayi dagitma.

export const TILE = 32;            // piksel / karo
export const COLS = 60;            // harita genisligi (karo)
export const ROWS = 90;            // harita yuksekligi (karo)

// Arazi karakterleri (levels/*.json "harita" satirlari)
export const TILE_CHARS = {
  '.': 'kum',
  ',': 'camur',
  '=': 'asfalt',
  '#': 'kaya',
  'S': 'torba',
};

export const TERRAIN_SPEED = {
  kum: 1,
  camur: 0.55,   // %45 yavaslama
  asfalt: 1.2,   // %20 hizlanma
  torba: 0,
  kaya: 0,
};

export const PLAYER = {
  armor: 100,
  maxSpeed: 120,          // px/sn
  accel: 5,               // hizlanma katsayisi (1/sn)
  decel: 7,               // yavaslama katsayisi (1/sn)
  hullTurnRate: 5,        // rad/sn
  turretTurnRate: 7,      // rad/sn
  radius: 11,             // carpisma yaricapi (px)
  reloadSec: 1.2,
  shellDamage: 25,
  shellSpeed: 420,        // px/sn
  shellRangeTiles: 9,
  revealTiles: 4,         // kesif sisi: tank cevresi acilir
  fastReloadMult: 0.5,
  fastReloadSec: 10,
  smokeSec: 6,
  repairAmount: 35,
  pickupRadiusTiles: 1,
};

export const TOWER = {
  captureSec: 3,          // etkide kalma suresi
  decayMult: 0.5,         // alandan cikinca ilerleme azalma hizi
  radiusTiles: 2.5,
};

export const EXIT = { radiusTiles: 2 };

export const SANDBAG_HITS = 3;
export const ALERT_SEC = 0.5;          // ates oncesi uyari isigi
export const SEARCH_SEC = 4;           // ARAMA durumunda bekleme
export const LOST_SEC = 2;             // takipte kayip sayilma suresi
export const ALERT_SHARE_TILES = 8;    // gozcu uyarisi yaricapi

export const ENEMY_TYPES = {
  gozcu: {
    name: 'Gözcü', armor: 30, maxSpeed: 95, turnRate: 4, visionTiles: 7,
    rangeTiles: 7, damage: 8, cooldown: 1.8, rearMult: 1, turret: false, alerts: true,
    color: 0xff8a3d,
  },
  avci: {
    name: 'Avcı', armor: 50, maxSpeed: 75, turnRate: 3.2, visionTiles: 7,
    rangeTiles: 7, damage: 12, cooldown: 2.0, rearMult: 1, turret: false, alerts: false,
    color: 0xc8b44a,
  },
  taret: {
    name: 'Sabit taret', armor: 70, maxSpeed: 0, turnRate: 2.5, visionTiles: 8,
    rangeTiles: 8, damage: 15, cooldown: 2.4, rearMult: 1, turret: true, alerts: false,
    arcRad: Math.PI * 2 / 3,  // dönüs acisi siniri (+/- 60 derece)
    color: 0x9a9a9a,
  },
  agir: {
    name: 'Ağır araç', armor: 120, maxSpeed: 45, turnRate: 1.6, visionTiles: 6,
    rangeTiles: 6, damage: 20, cooldown: 3.0, rearMult: 2, turret: false, alerts: false,
    color: 0x6b7a3a,
  },
};

export const DIFFICULTY = {
  kolay:  { label: 'Kolay',  enemyDamage: 0.7, enemyVision: 0.85 },
  normal: { label: 'Normal', enemyDamage: 1,   enemyVision: 1 },
  zor:    { label: 'Zor',    enemyDamage: 1.4, enemyVision: 1.15 },
};

export const PICKUP_KINDS = ['tamir', 'sis', 'hizli'];

export const SAVE_VERSION = 1;
