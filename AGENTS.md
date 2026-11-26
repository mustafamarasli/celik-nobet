# AGENTS.md (Codex icin proje kurallari — ClaudePanel sablonu)

Bu projede Claude Code (K2) is dagitir; sen (Codex, K1) orta zorlukta kod isleri yaparsin.
Kullaniciyla Turkce konus, kisa rapor ver.

## Calisma
- Once ilgili dosyalari oku, sonra kisa plan, sonra parca parca duzenle (dosyayi bastan yazma).
- Test ve lint calistir; yalniz hatalari goster. Gecmeyen isi "tamam" sayma.
- Kapsami genisletme; istenmeyen dosyaya dokunma.

## Gizlilik (mutlak)
- `.env*` (`.env.example` haric), `secrets/`, `*.pem`, `*.key`, `*.session`, `*.kdbx` dosyalarini **acma,
  okuma, kopyalama, commit etme**.
- Koda gercek anahtar, sifre, token yazma. Anahtarlar ortam degiskeninden okunur
  (`os.environ["AD"]`); degerler Windows kasasinda (`cpanel vault set AD`).
- Ornek degerlerde `FAKE_` oneki kullan.
- Adres, telefon, kimlik no, kurum/gorev yeri gibi kisisel bilgileri koda/loga yazma.
- Uzak depoya gonderme ve git gecmisini yeniden yazma yalniz kullanici acikca isterse.
- Dis paket/kod eklemeden once lisans ve guvenilirlik kontrolu; kullanici onayi.


## Zorunlu logo standardi (2026-11-15)
Claude ve Codex yeni yazilim/panel gelistirirken konuya uygun sik ve ozgun logo olusturur; ayrica hatirlatma beklemez. Mevcut ozel logoyu koru. Kaynak + seffaf PNG + cok boyutlu ICO proje icinde assets/branding altinda tutulur; pencere/tepsi/EXE/kurulum/kisayol veya web favicon ve marka alanina baglanir, kucuk boyutlar ve derleme dogrulanir. Ayrinti: `LOGO_STANDARDI.md` (CLAUDE PROJELER kokunde).
Proje klasorunun simgesi de ayni logo olmali; Windows desktop.ini icinde goreli simge yolu kullan.

## ClaudePanel K0-K5 (kural-surumu: 2026-11-20.8)
- Kademeler: K0 yerel, K1 ucretsiz bulut arastirma, K2 kodlama/test (sen), K3 uzman, K4/K5 muhatap Opus (koordinasyon + son karar). Surum ve ayrinti: `config/routing.yaml`; `cpanel kurallar`.
- Ayni anda tek gorevli ajan. Gorev emrindeki kapsam ve kabul olcutleri disina cikma; ihtiyac duydugun belirli dosya/bilgiyi K4'ten iste. Yeni bilesen yukleme, izin/sinir genisletme.
- Basarisizlikta temiz baslangicla en fazla 2 tekrar; cozulmezse dogrulanmis hata kanitiyla raporla. Bagimsiz test sana verilirse yalniz degisiklik + olcut + hedefli testle calis.
