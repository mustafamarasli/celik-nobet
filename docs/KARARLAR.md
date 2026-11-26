# Tasarım Kararları

**K-001 · Mantık ve çizim ayrımı.** Oyun kuralları `src/core/` altında Phaser'dan bağımsız. Sahne yalnızca çizer ve `step()` çağırır. Böylece kurallar `node --test` ile test edilir.

**K-002 · Menüler HTML.** Ekranlar (açılış, menü, ayarlar, duraklatma, sonuç) DOM'da. Türkçe metin ve dokunma hedefleri CSS ile kolay; Phaser yalnızca oyun sahnesi.

**K-003 · Tek girdi yapısı.** Üç şema `{moveX, moveY, fire, targetId, destination}` üretir. Oyun mantığı şemayı bilmez. Dokunmatik şemada hedef nokta A* ile yola çevrilir.

**K-004 · Sis.** Gezilen karolar kalıcı olarak açılır (yarıçap 4 karo); gözetleme (LOS) ve mini harita bu kalıcı veriyi kullanır. Anlık "görüş alanı ışığı" yok (performans ve basitlik).

**K-005 · Düşman görüşü.** Düşman, mesafe içinde ve Bresenham çizgisi engelsizse oyuncuyu görür. Duman (sis takviyesi) görüşü tamamen keser.

**K-006 · Görev üretimi.** 8 görev `tools/uret-gorevler.mjs` ile sabit tohumla üretilir ve her biri ulaşılabilirlik testinden geçmeden yazılmaz. Haritaları elle çizmek yerine parametreler (çamur, kaya, yol, torba, düşman sayısı) elle ayarlandı.

**K-007 · Sabit boyut.** Phaser `Scale.NONE` ile, pencere boyutu değişince elle yeniden boyutlandırılır. RESIZE modu bu önizleme ortamında 0×0 ölçüm verdi.

**K-008 · Ses sentezi.** Harici ses dosyası yok; Web Audio osilatör ve gürültü. Ses ilk dokunuşta açılır (iOS kuralı).

**K-009 · Kayıt.** Sürümlü JSON; her alan doğrulanır, bilinmeyenler atılır, bozuk veri varsayılana döner.

**K-010 · Yayın.** Depo oluşturmak dışarıya dönük bir işlem olduğu için kullanıcı onayı beklenir (TASK-009).
