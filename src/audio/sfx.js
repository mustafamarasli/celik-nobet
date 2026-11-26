// Web Audio ile sentezlenen sesler (harici ses dosyasi yok).
// Ses, ilk kullanici dokunusundan sonra unlock() ile baslatilir (iOS kurali).
export function createSfx() {
  let ctx = null;
  let master = null;
  const state = { efekt: true, muzik: false };

  // Ses hatasi oyunu durdurmasin: her hata sessizce efektleri kapatir.
  let broken = false;
  const ensure = () => {
    if (ctx || broken) return ctx;
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) { broken = true; return null; }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return ctx;
    } catch (err) {
      broken = true;
      ctx = null;
      console.warn('Ses baslatilamadi:', err);
      return null;
    }
  };

  const safe = (fn) => (...args) => {
    try { fn(...args); } catch (err) { console.warn('Ses efekti hatasi:', err); }
  };

  const noise = (dur, gain, freq = 900, type = 'lowpass') => {
    const c = ensure();
    if (!c || !state.efekt) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(master);
    src.start();
  };

  const tone = (freq, dur, gain, type = 'square', slideTo = null, delay = 0) => {
    const c = ensure();
    if (!c || !state.efekt) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    const t0 = c.currentTime + delay;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  };

  return {
    unlock: safe(() => {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    }),
    setOptions(o) {
      state.efekt = o.sesEfekt !== false;
    },
    shot: safe(() => { noise(0.12, 0.6, 1800); tone(180, 0.12, 0.25, 'sawtooth', 60); }),
    hit: safe(() => { noise(0.08, 0.4, 700); tone(320, 0.06, 0.15, 'square', 120); }),
    explode: safe(() => { noise(0.6, 0.9, 500); tone(90, 0.5, 0.3, 'sawtooth', 30); }),
    impact: safe(() => { noise(0.1, 0.35, 1200, 'bandpass'); }),
    sandbag: safe(() => { noise(0.25, 0.5, 400); }),
    alert: safe(() => { tone(880, 0.08, 0.12, 'square'); }),
    tower: safe(() => { tone(330, 0.15, 0.2, 'triangle', 990); tone(660, 0.2, 0.15, 'triangle', 1320, 0.12); }),
    pickup: safe(() => { tone(523, 0.1, 0.15, 'triangle'); tone(784, 0.14, 0.15, 'triangle', null, 0.09); }),
    win: safe(() => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 0.2, 'triangle', null, i * 0.14));
    }),
    lose: safe(() => { tone(330, 0.6, 0.3, 'sawtooth', 55); noise(0.6, 0.25, 300); }),
  };
}
