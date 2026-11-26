# Çelik Nöbet

iPhone için retro piksel tarzında bir tank keşif oyunu. Haritayı keşfet, 3 sinyal kulesini etkinleştir, tahliye noktasına ulaş.

Tamamen özgün: görseller kodla üretilir, sesler Web Audio ile sentezlenir, harici dosya yoktur.

## Çalıştırma

Derleme adımı yoktur. Herhangi bir statik sunucu yeterli (ES modülleri için `file://` yerine sunucu kullanın):

```powershell
cd celik-nobet
python -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` açın.

## Testler

```powershell
npm test
```

Çekirdek kurallar, harita ulaşılabilirliği, dosya tutarlılığı. Bağımlılık gerekmez (Node 18+ `node:test`).

## Görev haritalarını yeniden üretme

```powershell
npm run levels
```

Bu komut `levels/gorev-XX.json` dosyalarını yeniden yazar ve her birini doğrular.

## İkonları yeniden üretme

```powershell
npm run icons
```

## Klasör yapısı

```
index.html, css/, src/
  config/   denge değerleri (balance.js)
  core/     Phaser'dan bağımsız kurallar (test edilir)
  scenes/   Phaser oyun sahnesi
  input/    üç kontrol şeması + klavye
  ui/       menüler, HUD, ayarlar
  art/      piksel sprite üretimi
  audio/    Web Audio sesleri
  storage/  sürümlü kayıt
levels/     görev JSON'ları
tools/      görev ve ikon üreticileri
tests/      node --test
vendor/     Phaser 3.90.0 (MIT, lisans dosyasıyla)
docs/       durum, değişiklik günlüğü, kararlar
sw.js       çevrimdışı önbellek
```

## iPhone'a ekleme

Safari'de adresi açın → Paylaş → **Ana Ekrana Ekle**. İlk açılıştan sonra internet olmadan da çalışır.

## Lisans

Oyun kodu ve varlıkları: özel (UNLICENSED). Phaser: MIT (`vendor/PHASER_LICENSE.md`).
