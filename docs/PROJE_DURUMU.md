# Çelik Nöbet – Proje Durumu

Sürüm: 0.1.0 · Tarih: 2026-11-26

Durum sözlüğü: **Bekliyor** · **Devam** · **Test edildi** (otomatik ve/veya tarayıcıda doğrulandı) · **Kısmen** (bir kısmı doğrulandı) · **Yapılmadı**

| Görev | İş | Durum | Kanıt / not |
|---|---|---|---|
| TASK-001 | İskelet, ölçekleme, sahneler | Test edildi | Menü ve görev listesi 440×956'da taşma olmadan açıldı. Oyun ekranı masaüstü önizlemede çalıştı; 440×956'da oyun ekranı ayrıca ölçülmedi. |
| TASK-002 | Harita, kamera, çarpışma, arazi | Test edildi | Birim testleri (arazi hızları, kaya çarpışması, kamera takibi tarayıcıda). |
| TASK-003 | 3 kontrol şeması + klavye | Kısmen | Klavye (WASD/ok/boşluk) tarayıcıda doğrulandı. Dokunmatik şemalar (tuşlu, kaydırmalı, dokunmatik) yalnızca yardımcı fonksiyon testleriyle doğrulandı; gerçek iPhone'da denenmedi. |
| TASK-004 | Taret, mermi, hasar, takviyeler | Test edildi | Arkadan vuruş (2×), kum torbası (3 isabet), ateş/dolum tarayıcıda. Takviye etkileri (tamir/sis/hızlı dolum) için ayrı birim testi yok. |
| TASK-005 | Düşman yapay zekâsı, A* | Test edildi | Duvar arkasını görmeme, ALARM→TAKİP geçişi, gözcü uyarısı, taret yay sınırı, duvar etrafından dolanma. |
| TASK-006 | Kuleler, tahliye, sis, mini harita, 8 görev | Test edildi | Kule etkinleşme/azalma, tahliye kilidi, kazanma, 8 görevde tüm hedeflere yol (otomatik test). Mini harita tarayıcıda çiziliyor. |
| TASK-007 | Menüler, ayarlar, kayıt, görsel, ses | Kısmen | Kayıt (bozuk veri, sürüm, ilerleme) birim testli. Menüler tarayıcıda açıldı. Ses sentezi kodlandı ama kulakla doğrulanmadı. Müzik yok (yalnızca efekt). |
| TASK-008 | PWA, performans, son testler | Kısmen | Service worker ve manifest yazıldı; dosya listesi testle doğrulandı. Çevrimdışı açılış denenmedi. **60 FPS ölçülmedi** (önizleme ortamında kare hızı kısıtlı). |
| TASK-009 | GitHub Pages yayını | Test edildi | https://mustafamarasli.github.io/celik-nobet/ açılıyor; 10 dosya (sayfa, CSS, Phaser, kod, görevler, ikonlar, sw, manifest) 200 döndü; canlı sitede menü → görev → oyun akışı çalıştı. |

## Test sonuçları

- `node --test tests/` → 76/76 geçti (çekirdek mantık, harita ulaşılabilirliği, dosya tutarlılığı).
- Tarayıcı (yerel sunucu): menü akışı, görev başlatma, klavye hareketi, ateş, duraklatma, Türkçe karakterler: doğrulandı.

## Bilinen sınırlar

- Görev haritaları `tools/uret-gorevler.mjs` ile sabit tohumlarla üretildi ve her biri ulaşılabilirlik testinden geçti. "Elle çizilmiş" değil; JSON'lar doğrudan düzenlenebilir.
- Düşman devriyeleri düz çizgiyle yürür; takip/arama A* ile yapılır.
- Ses yalnızca efekt; müzik yok.
- Gerçek iPhone 17 Pro Max / Safari'de dokunma ve kare hızı henüz denenmedi.
- Ana disk (`MUSTAFA MARAŞLI\PROJELER\AKTIF`) bağlı değil; proje şimdilik `CLAUDE PROJELER\celik-nobet` altında. Disk bağlanınca taşınmalı.

## Sonraki adımlar

1. Gerçek iPhone'da üç şemanın testi (dokunma, çoklu parmak, Ana Ekrana Ekle, çevrimdışı açılış).
2. 60 FPS ölçümü (cihazda) ve gerekirse atış sprite'larının havuzlanması (şu an her karede yeniden oluşturuluyor).
3. Müzik (isteğe bağlı) ve ses dengesinin kulakla ayarlanması.
4. Gerçek iPhone testi (yayın adresinden: Safari → Paylaş → Ana Ekrana Ekle).

## 2026-11-26 – 0.1.5

- Kök neden bulundu: HUD katmanı dokunuşları yutuyordu; önceki "kontroller test edildi" kayıtları kontrolcüyü doğrudan çağırdığı için geçersizdi.
- Telefon boyutunda tarayıcıda doğrulandı (üç kontrol şeması, ateş, duraklat). Gerçek iPhone testi ve ses kontrolü bekliyor.
