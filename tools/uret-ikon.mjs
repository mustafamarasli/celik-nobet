// PWA ikonlarini uretir (bagimliliksiz, node:zlib ile PNG): node tools/uret-ikon.mjs
// Tasarim 32x32 piksel izgarasinda cizilir ve istenen boyuta olceklenir.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'assets', 'icons');
mkdirSync(outDir, { recursive: true });

const NIGHT = [15, 26, 46];
const SAND = [216, 192, 138];
const KHAKI = [107, 122, 58];
const KHAKI_D = [63, 74, 34];
const TURQ = [46, 230, 200];
const BLACK = [10, 13, 20];
const ORANGE = [255, 122, 26];

// [x, y, w, h, renk] - 32x32 izgarada
const RECTS = [
  [0, 0, 32, 32, NIGHT],
  [5, 8, 22, 18, KHAKI_D],   // govde golgesi
  [3, 6, 26, 4, BLACK],      // ust palet
  [3, 22, 26, 4, BLACK],     // alt palet
  [4, 10, 24, 12, KHAKI],    // govde
  [9, 13, 14, 6, SAND],      // gövde ortasi
  [22, 13, 6, 6, KHAKI_D],   // on
  [12, 14, 8, 4, KHAKI],     // taret tabani
  [16, 14, 12, 4, KHAKI_D],  // namlu
  [26, 14, 3, 4, BLACK],     // namlu agzi
  [10, 0, 12, 4, TURQ],      // sinyal kulesi isigi
  [14, -1, 4, 2, ORANGE],
];

function render(size) {
  const s = size / 32;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = (x + 0.5) / s;
      const gy = (y + 0.5) / s;
      let col = NIGHT;
      for (const [rx, ry, rw, rh, c] of RECTS) {
        if (gx >= rx && gx < rx + rw && gy >= ry && gy < ry + rh) col = c;
      }
      // Yuvarlatilmis kose (iOS maske icin degil; sade kare)
      const i = (y * size + x) * 4;
      buf[i] = col[0];
      buf[i + 1] = col[1];
      buf[i + 2] = col[2];
      buf[i + 3] = 255;
    }
  }
  return buf;
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit derinligi
  ihdr[9] = 6;  // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
];
for (const [name, size] of targets) {
  writeFileSync(join(outDir, name), png(size, render(size)));
  console.log(name, size);
}
