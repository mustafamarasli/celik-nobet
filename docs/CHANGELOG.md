# Değişiklik Günlüğü

## 0.1.5 – güncellemeler hemen gelsin

- Tarayıcının HTTP önbelleği yeni sürümde eski CSS bırakabiliyordu (0.1.4 düzeltmesi 10 dakikaya kadar görünmüyordu). Service worker artık dosyaları sunucudan doğrular; CSS adresi sürümlü.

## 0.1.4 – dokunma düzeltmesi

- Kök neden: oyun içi HUD katmanı tüm ekranı kaplayıp dokunuşları yutuyordu (`#ui .hud { pointer-events: auto }`). Yön tuşları, ateş tuşu ve haritaya dokunma 0.1.0 sürümünden beri çalışmıyordu. Regresyon testi: `tests/hud.test.js`.
- Kullanılmayan Phaser ses sistemi kapatıldı.
- Mini harita duraklat tuşunun altına alındı; ipucu kutusu mini haritanın altında.
- Ana menüde doğru sürüm numarası.

## 0.1.3 – iOS düzeltmeleri

- Oyun motoru WebGL yerine CANVAS ile açılıyor (iOS Safari'de bozuk ekran riski).
- Ses sistemi hatalara karşı korundu: ses başlatma veya efekt hatası oyunu durdurmaz, sessizce devre dışı kalır.
- Hata uyarıları dosya ve satır bilgisi içerir; konsola da yazılır.
- Service worker önbellek sürümü `v0.1.3`.

## 0.1.2 – dağıtım

- Service worker önce ağı dener (eski önbellek kodunun takılmasını önler).

## 0.1.1 – düzeltmeler

- Oyun açılışta donuyordu: harita 5400 ayrı GPU çizimiyle kuruluyordu (≈9 sn). Tek canvas dokusuna çizim yapıldı (≈0,3 sn).
- Sürekli uğultu: idle motor sesi oyun açılır açılmaz çalıyor ve hiç durmuyordu. Motor sesi kaldırıldı; yalnızca olay sesleri (ateş, isabet, patlama, kule, zafer/kayıp) kaldı.
- Sis katmanı yarı çözünürlükte (bellek ve mobil GPU yükü azaldı).
- Takipte ve aramada düşmanlar A* yolunu kullanır (duvar arkasında takılmıyor).
- Beklenmeyen hatalar artık sessizce değil, ekranda kısa uyarı olarak gösterilir.
- Sahne yeniden başlatıldığında birikmiş kontrol dinleyicileri temizleniyor.
- Sözdizimi testi eklendi (tüm kaynak dosyalar); toplam 76 test.

## 0.1.0 – 2026-11-26

İlk çalışan sürüm (TASK-001 … TASK-008 kapsamı; yayın TASK-009 bekliyor).

- Çekirdek kurallar (Phaser'dan bağımsız): harita ve arazi, A*, gorus hatti, tank hareketi ve taret, düşman durum makinesi (DEVRIYE/ALARM/TAKIP/ARAMA), kule ve tahliye, zırh ve hasar, takviyeler, kum torbası.
- 4 düşman türü, 8 görev (tohumlu üretim + ulaşılabilirlik doğrulaması), 3 zorluk.
- Phaser 3.90.0 (`vendor/`, lisans dosyasıyla), derleme adımı yok.
- Üç kontrol şeması (tuşlu, kaydırmalı, dokunmatik) + klavye; solak yerleşimi, tuş boyutu, saydamlık.
- HTML arayüz: açılış, ana menü, görev listesi, görev bilgisi, ayarlar, nasıl oynanır, duraklatma, sonuç; oyun HUD ve mini harita.
- Sürümlü kayıt (localStorage), bozuk kayıtta varsayılana dönüş, görev ilerlemesi ve rozetler.
- Web Audio ile sentezlenen efektler; ses ve sarsıntı ayrı kapatılabilir.
- PWA: manifest, ikonlar (kodla üretilmiş PNG), service worker (cache-first), iOS meta etiketleri.
- Yan çevrilince "Telefonu dik tutun" uyarısı; sekme arka plana gidince oyun duraklar.
- Testler: `npm test` (76 test).
