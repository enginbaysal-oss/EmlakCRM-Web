# Mulkmatik (eski adı EmlakCRM) — çalışma notları

Bu dosya, her yeni oturumda kaldığımız yeri hatırlamak için tutulur. İş bitince güncelle.
Kullanıcı: Engin Baysal. Yanıtlar Türkçe.

## Marka ve adresler
- Marka adı **Mulkmatik** (2 Aralık 2026 gecesi EmlakCRM'den değişti).
- Asıl site adresi hâlâ **emlkcrm.com.tr** (GitHub Pages, bu depo). Paylaşımlarda ve videolarda bu adres kullanılır.
- **mulkmatik.com** Turhost'ta kayıtlı (2 Ara 2026). 3 Aralık'ta isim sunucuları Cloudflare'e alındı
  (athena / norman.ns.cloudflare.com); Cloudflare'de 301 kuralı: mulkmatik.com → https://emlkcrm.com.tr (yol korunur).
  4 Ara 00:36 kontrolü: https://mulkmatik.com ve www sertifika hatası olmadan, yol korunarak emlkcrm.com.tr'ye gidiyor.
  4 Ara 00:40: Cloudflare panelinde mulkmatik.com "Active"; yönlendirme kuralı yerinde (kurulurken 301 seçildi).
- Teknik kimlikler bilerek eski adla kaldı: Supabase tablo/fonksiyon adları (emlakcrm_*), yedek dosya biçimleri
  (EmlakCRM-Tam-Yedek), window.EmlakCRMAndroid köprüsü, Android paket adı tr.emlakcrm.mobile. Bunlar değiştirilmez.

## Ad değişikliğinde yapılanlar (3 Aralık 2026)
- Site metinleri, logo, ikonlar, indirilen dosya adları: Mulkmatik.
- Sözleşme metinleri: hukuk onaylı sürüm **mulkmatik-legal-2026-12-03-v4** (v3 emekli; eski onaylar yine teslim edilir).
- Sözleşme e-postası konu/metin ve gönderen adı: Mulkmatik.
- Shopier: iki ürünün adı, açıklaması ve görseli Mulkmatik.
- Metricool: 4 Ara ve 5 Ara Reel'leri Mulkmatik'li videolarla güncellendi.
- Google Play mağaza girişi (ad, açıklama, simge, tanıtım görseli, 1. ekran görüntüsü) 3 Ara'da incelemeye gönderildi.

## Deneme süresi uzatmaları
- `emlakcrm_trial_extensions` tablosu kişiye özel deneme bitişi tutar (fonksiyon: emlakcrm_trial_expires_at, en geç olan geçerli).
- 4 Ara 2026: abonesi/admini olmayan mevcut 14 kullanıcı (Play test ekibi dahil) 27 Ara 2026 23:59'a uzatıldı.
  (Önce 31 Ara yapıldı; eski istemci kodu 24,8 günü aşan zamanlayıcıda yanıp sönmeye girdi, 27 Ara'ya çekildi ve index.html düzeltildi.)
  Yeni kayıt olanlar normal 7 günlük denemeyi alır.

## e-Arşiv fatura entegrasyonu (4 Ara 2026)
- Ayrı servis: depo **enginbaysal-oss/mulkmatik-fatura**, Render ücretsiz plan (Frankfurt): https://mulkmatik-fatura.onrender.com (panel: /admin).
- Shopier order.created webhook'u tek adrese izin verdiği için **emlakcrm-shopier-webhook** imza doğrulandıktan sonra
  siparişi arka planda fatura sunucusuna da iletir (`forwardToInvoice`; adres FATURA_WEBHOOK_URL ile değiştirilebilir,
  boş verilirse iletim kapanır). Lisans/aktivasyon akışı etkilenmez. Supabase panelinden yayınlandı.

## Bekleyen işler
- **Android paketi 1.3.3 (7):** Kodu hazır (uygulama adı ve simgesi Mulkmatik), `android/` klasöründe.
  Kullanıcı Android Studio'da kendi anahtarıyla imzalı .aab üretecek (şifreyi Claude giremez);
  sonra Claude Play Console'da kapalı teste yükler. Acil değil; 10 Aralık üretim başvurusundan önce iyi olur.
- **Play kapalı test:** 5 Ara itibarıyla 12 test kullanıcısı 8 gündür kesintisiz kayıtlı (en az 12 kişi / 14 gün şartı).
  14 gün en erken **11 Aralık**'ta doluyor; o gün üretime başvur. Mağaza girişi (Mulkmatik adı/görselleri) 3 Ara'da onaylandı.
- İlk gerçek ödemede sözleşme e-postasının Mulkmatik adıyla gittiğini kontrol et.
