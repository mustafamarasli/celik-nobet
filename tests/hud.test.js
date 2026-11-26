import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

// HUD tam ekran bir katman: pointer-events alirsa oyun tuslari hic dokunus goremez.
test('HUD kapsayicisi dokunusu yutmaz', () => {
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/pointer-events:\s*auto/.test(body)) continue;
    for (const sel of selectors.split(',').map((s) => s.trim())) {
      assert.ok(!/(\.hud|#hud)$/.test(sel), `"${sel}" HUD katmanina pointer-events: auto veriyor`);
    }
  }
});
