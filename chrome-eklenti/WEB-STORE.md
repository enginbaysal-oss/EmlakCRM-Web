# Mulkmatik İlan Takibi — Chrome Web Store başvuru metinleri

Yükleme dosyası: `assets/indir/mulkmatik-ilan-takibi.zip` (kökünde `mulkmatik-ilan-takibi/` klasörü vardır;
Web Store manifest.json'ın zip kökünde olmasını ister → mağazaya yüklerken klasörün İÇİNDEKİLERİ zip'lenmeli:
`cd chrome-eklenti/mulkmatik-ilan-takibi && zip -qr -X ../../mulkmatik-ilan-takibi-store.zip .`).

Geliştirici hesabı: https://chrome.google.com/webstore/devconsole (tek seferlik kayıt ücreti; hesap Engin Bey'in).

## Mağaza girişi
- **Ad:** Mulkmatik İlan Takibi
- **Kısa açıklama (132 karakter):** sahibinden, Hepsiemlak ve MyREMAX ilan görüntülenme/favori sayılarınızı haftada bir Mulkmatik raporunuza aktarır.
- **Kategori:** Verimlilik (Productivity) · **Dil:** Türkçe
- **Ayrıntılı açıklama:**

  Mulkmatik kullanan emlak danışmanları için. Eklenti haftada bir, Chrome'da zaten açık olan oturumunuzla
  sahibinden Ofisim, Hepsiemlak ve MyREMAX ilan panellerinizi ekranın köşesinde küçük bir pencerede açar; ilanlarınızın
  görüntülenme, favori ve mesaj sayılarını okur ve Mulkmatik İlerleme Raporu'ndaki İlan Takibi satırlarını
  kendiliğinden doldurur. Mülk sahibine gönderdiğiniz haftalık raporda sayılar her hafta güncel olur.

  • Yalnız okur: ilanlarınızda hiçbir değişiklik yapmaz, doping/güncelleme/yayından kaldırma gibi düğmelere basmaz.
  • Şifrenizi istemez; Mulkmatik hesabınıza ayrı ve kaldırılabilir bir bağlantı anahtarıyla bağlanır.
  • Mülk sahibi bilgisi, mesaj içeriği ya da tarama geçmişi okunmaz.
  Kurulum ve gizlilik: https://mulkmatik.com/ilan-takibi.html

- **Gizlilik politikası URL'si:** https://mulkmatik.com/ilan-takibi.html#gizlilik (sayfadaki "Gizlilik" bölümü)
- **Destek:** destek@mulkmatik.com
- **Ekran görüntüleri (1280x800):** eklenti penceresi (bağlı durum) + İlerleme Raporu İlan Takibi kutusu.

## Gizlilik sekmesi
- **Tek amaç:** Kullanıcının kendi ilan panellerindeki görüntülenme/favori istatistiklerini kendi Mulkmatik raporuna aktarmak.
- **İzin gerekçeleri:**
  - `alarms`: okumayı haftada bir başlatmak için.
  - `storage`: bağlantı anahtarını ve son okuma durumunu tarayıcıda saklamak için.
  - `scripting`: ilan paneli sayfasında sayıları okuyan işlevi çalıştırmak için (uzaktan kod yüklenmez; yalnız eklentideki işlev).
  - Ana makine izinleri: `ofisim.sahibinden.com`, `hesabim.hepsiemlak.com`, `myremax.remax.com.tr` (kullanıcının ilan panelleri,
    yalnız okuma); `mulkmatik.com` ve `emlkcrm.com.tr` (Mulkmatik sitesiyle bağlantı kurmak; mulkmatik.com şu an emlkcrm.com.tr'ye yönleniyor, site taşınırsa eklenti değişmeden çalışır); `tffvwxskvjuxoekwgdef.supabase.co` (Mulkmatik veritabanı).
- **Uzaktan kod:** Hayır. (`assets/ilan-takibi-ayar.json` yalnız seçici/desen metni içeren veri dosyasıdır; kod çalıştırılmaz.)
- **Veri kullanımı beyanı:** "Web sitesi içeriği" (ilan no, başlık, fiyat, sayılar) toplanır; yalnız uygulamanın temel işlevi için,
  kullanıcının kendi hesabına aktarılır; satılmaz, üçüncü kişilere aktarılmaz, kredi değerlendirmesinde kullanılmaz.
  "Kişisel iletişim", "kimlik doğrulama bilgisi", "tarama geçmişi" toplanmaz.

## Onaydan sonra
- `ilan-takibi.html` içindeki `#magaza` paragrafına mağaza bağlantısını ekle, elle kurulum bölümünü "alternatif" yap.
- Elle kurulan sürümden mağaza sürümüne geçen kullanıcı eklentiyi bir kez daha bağlamalı (farklı eklenti kimliği, ayrı depolama).
