# Mulkmatik (eski adı EmlakCRM) — çalışma notları

Bu dosya, her yeni oturumda kaldığımız yeri hatırlamak için tutulur. İş bitince güncelle.
Kullanıcı: Engin Baysal. Yanıtlar Türkçe.

## Marka ve adresler
- Marka adı **Mulkmatik** (2 Aralık 2026 gecesi EmlakCRM'den değişti).
- Asıl site adresi hâlâ **emlkcrm.com.tr** (GitHub Pages, bu depo). Paylaşımlarda ve videolarda bu adres kullanılır.
- **mulkmatik.com** Turhost'ta kayıtlı (2 Ara 2026). 3 Aralık'ta isim sunucuları Cloudflare'e alındı
  (athena / norman.ns.cloudflare.com); Cloudflare'de 301 kuralı: mulkmatik.com → https://emlkcrm.com.tr (yol korunur).
  4 Ara 00:36 kontrolü: https://mulkmatik.com ve www sertifika hatası olmadan, yol korunarak emlkcrm.com.tr'ye gidiyor.
  Cloudflare panelindeki "Active" durumu ve 301 kodu ayrıca panelden teyit edilmedi.
- Teknik kimlikler bilerek eski adla kaldı: Supabase tablo/fonksiyon adları (emlakcrm_*), yedek dosya biçimleri
  (EmlakCRM-Tam-Yedek), window.EmlakCRMAndroid köprüsü, Android paket adı tr.emlakcrm.mobile. Bunlar değiştirilmez.

## Ad değişikliğinde yapılanlar (3 Aralık 2026)
- Site metinleri, logo, ikonlar, indirilen dosya adları: Mulkmatik.
- Sözleşme metinleri: hukuk onaylı sürüm **mulkmatik-legal-2026-12-03-v4** (v3 emekli; eski onaylar yine teslim edilir).
- Sözleşme e-postası konu/metin ve gönderen adı: Mulkmatik.
- Shopier: iki ürünün adı, açıklaması ve görseli Mulkmatik.
- Metricool: 4 Ara ve 5 Ara Reel'leri Mulkmatik'li videolarla güncellendi.
- Google Play mağaza girişi (ad, açıklama, simge, tanıtım görseli, 1. ekran görüntüsü) 3 Ara'da incelemeye gönderildi.

## Bekleyen işler
- **Android paketi 1.3.3 (7):** Kodu hazır (uygulama adı ve simgesi Mulkmatik), `android/` klasöründe.
  Kullanıcı Android Studio'da kendi anahtarıyla imzalı .aab üretecek (şifreyi Claude giremez);
  sonra Claude Play Console'da kapalı teste yükler. Acil değil; 10 Aralık üretim başvurusundan önce iyi olur.
- **~10 Aralık:** Play Console üretim (production) erişimi başvurusu.
- Cloudflare panelinde mulkmatik.com'un "Active" olduğunu ve yönlendirmenin 301 döndüğünü teyit et.
- İlk gerçek ödemede sözleşme e-postasının Mulkmatik adıyla gittiğini kontrol et.
