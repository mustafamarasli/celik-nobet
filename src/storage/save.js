// Surumlu kayit (localStorage). Bozuk veya eksik kayitta varsayilana doner.
import { SAVE_VERSION } from '../config/balance.js';

export const SAVE_KEY = 'celik-nobet-kayit';

export function defaultSave() {
  return {
    v: SAVE_VERSION,
    ayarlar: {
      sema: 'tuslu',           // 'tuslu' | 'kaydirma' | 'dokunma'
      solak: false,
      tusBoyutu: 1,            // 0.85 | 1 | 1.2 (carpan)
      tusSaydamlik: 0.6,
      sesEfekt: true,
      sesMuzik: false,
      sarsinti: true,
      zorluk: 'normal',
    },
    ilerleme: {
      // gorevId: { tamamlandi, enIyiSure, rozetler: {tamamlama,hedefSure,zirh} }
      acik: 1,                 // acik gorev sayisi (1..8)
      gorevler: {},
      egitimGoruldu: {},       // semaKey: true
    },
  };
}

// Gelen veriyi temizle: bilinmeyen alanlar atilir, eksikler varsayilanla dolar.
export function sanitizeSave(raw) {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const a = raw.ayarlar ?? {};
  const i = raw.ilerleme ?? {};
  const semalar = ['tuslu', 'kaydirma', 'dokunma'];
  const zorluklar = ['kolay', 'normal', 'zor'];
  d.ayarlar.sema = semalar.includes(a.sema) ? a.sema : d.ayarlar.sema;
  d.ayarlar.solak = a.solak === true;
  d.ayarlar.tusBoyutu = [0.85, 1, 1.2].includes(a.tusBoyutu) ? a.tusBoyutu : 1;
  d.ayarlar.tusSaydamlik = typeof a.tusSaydamlik === 'number' && a.tusSaydamlik >= 0.2 && a.tusSaydamlik <= 1
    ? a.tusSaydamlik : d.ayarlar.tusSaydamlik;
  d.ayarlar.sesEfekt = a.sesEfekt !== false;
  d.ayarlar.sesMuzik = a.sesMuzik === true;
  d.ayarlar.sarsinti = a.sarsinti !== false;
  d.ayarlar.zorluk = zorluklar.includes(a.zorluk) ? a.zorluk : 'normal';
  d.ilerleme.acik = Number.isInteger(i.acik) && i.acik >= 1 && i.acik <= 8 ? i.acik : 1;
  if (i.gorevler && typeof i.gorevler === 'object') {
    for (const [k, v] of Object.entries(i.gorevler)) {
      if (!v || typeof v !== 'object') continue;
      d.ilerleme.gorevler[k] = {
        tamamlandi: v.tamamlandi === true,
        enIyiSure: Number.isFinite(v.enIyiSure) ? v.enIyiSure : null,
        rozetler: {
          tamamlama: v.rozetler?.tamamlama === true,
          hedefSure: v.rozetler?.hedefSure === true,
          zirh: v.rozetler?.zirh === true,
        },
      };
    }
  }
  if (i.egitimGoruldu && typeof i.egitimGoruldu === 'object') {
    for (const s of semalar) d.ilerleme.egitimGoruldu[s] = i.egitimGoruldu[s] === true;
  }
  return d;
}

// storage: localStorage benzeri { getItem, setItem }
export function loadSave(storage) {
  try {
    const txt = storage.getItem(SAVE_KEY);
    if (!txt) return defaultSave();
    return sanitizeSave(JSON.parse(txt));
  } catch {
    return defaultSave();
  }
}

export function writeSave(storage, data) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ ...data, v: SAVE_VERSION }));
    return true;
  } catch {
    return false; // kota dolu ya da gizli sekme
  }
}

// Gorev sonucunu ilerlemeye isle; sonraki gorevi ac.
export function recordResult(data, gorevId, result, toplamGorev = 8) {
  const prev = data.ilerleme.gorevler[gorevId] ?? {
    tamamlandi: false, enIyiSure: null, rozetler: { tamamlama: false, hedefSure: false, zirh: false },
  };
  if (result.won) {
    const sure = result.time;
    const next = {
      tamamlandi: true,
      enIyiSure: prev.enIyiSure == null ? sure : Math.min(prev.enIyiSure, sure),
      rozetler: {
        tamamlama: true,
        hedefSure: prev.rozetler.hedefSure || result.badges.hedefSure,
        zirh: prev.rozetler.zirh || result.badges.zirh,
      },
    };
    data.ilerleme.gorevler[gorevId] = next;
    if (gorevId >= data.ilerleme.acik && gorevId < toplamGorev) data.ilerleme.acik = gorevId + 1;
  }
  return data;
}
