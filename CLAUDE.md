# Mulkmatik (eski adı EmlakCRM) — çalışma notları

Bu dosya, her yeni oturumda kaldığımız yeri hatırlamak için tutulur. İş bitince güncelle.
Kullanıcı: Engin Baysal. Yanıtlar Türkçe.

## Kurallar (25 Aralık 2026; Claude ve ChatGPT için)
- **BİRİNCİ HEDEF GÜVENLİK (Engin, 25 Ara).** Yeni özellikten önce gelir. Her işte yayından önce şu dört soru yanıtlanır, sonuç Engin'e yazılır:
  (1) Yeni tablo/klasör/işlev oturumsuz ziyaretçiye ve başka üyeye kapalı mı (denenerek)? (2) Koda ya da nota kişisel veri/gizli anahtar girdi mi
  (bekçi temiz mi)? (3) Yeni kişisel veri toplanıyor mu; gerekli mi, ne zaman silinecek, KVKK metninde var mı? (4) Sorun çıkarsa nasıl geri alınır?
  Yanıtı "hayır/bilinmiyor" olan iş yayınlanmaz, Engin'e sorulur.
- **Bu depo herkese açık.** Bu dosyaya, commit mesajlarına ve PR'lara gerçek kişi adı, telefon, e-posta, adres, bütçe, sipariş/fatura
  numarası YAZMA. "Bir kullanıcı", "bir müşteri" yaz. (Engin'in ve işletmenin yayımlanmış iletişim bilgileri hariç.)
- 25 Ara 00:17'de geçmiş bu yüzden yeniden yazıldı (git filter-repo, 6 dal). Daha önce indirilmiş kopyalardan push YAPMA;
  eski bilgileri geri getirir. main'e force-push yok; Engin'in açık onayı gerekir.
- Bilgisayarda çalışma klasörü **Mulkmatik-Web** (temiz kopya). Eski **EmlakCRM-Web** klasörü yalnız arşiv; push kapalı, silinmez
  (yalnız orada bulunan dosyalar var; Android imza/yerel ayarları gerekirse oradan alınır).
- Aynı anda tek yapay zekâ gönderim yapar: başlamadan `git pull --ff-only`, bitince push.
- Görev ayrımı: kod ve GitHub Claude'da; Supabase (veritabanı, Auth, RLS, Edge Function) ChatGPT'de. Diğerinin alanında değişiklik
  gerekiyorsa önce Engin'e rapor verilir.
  **İstisna (Engin, 25 Ara):** 1 Ocak 2027 tek fiyat geçişini (Shopier + Supabase SQL) Claude'un zamanlanmış görevi yapar
  (1 Oca 00:10 TR); ChatGPT bu SQL'i çalıştırmaz. Claude'un haftalık ilan ve fiyat analizi görevleri de kendi satırlarını yazmaya devam eder.
- **Veri güvenliği bekçisi (25 Ara):** `.github/workflows/veri-guvenligi-bekcisi.yml` + `.github/guvenlik/bekci.py`. Her gönderimde ve her gün
  09.23'te (TR) kodu tarar, tabloları ve klasörleri oturumsuz dener. Bulguda issue açar; yer ve değer yazmaz (herkese açık). Ayrıntı yalnız yerelde:
  `python3 .github/guvenlik/bekci.py kod --ayrinti` (issue'ya ya da commit'e kopyalama). Kişi adlarını yakalayamaz. Yeni klasör (bucket) açılırsa
  dis() içindeki listeye ekle. Haftalık iç kontrol: Claude görevi "Veri güvenliği asistanı" (çarşamba 10.36, yalnız okur).
- **Yeni üye bildirimi (25 Ara, Engin onayıyla Claude kurdu):** pg_cron `mulkmatik-yeni-kayit-bildir` (10 dk'da bir, yalnız bekleyen varsa) →
  aynı adlı Edge Function (x-cron-token, Vault signup_notice_cron_token) → Resend → destek@mulkmatik.com. Tablo emlakcrm_signup_notices bildirilenleri
  tutar; auth.users'a tetikleyici yok, kayıt akışı etkilenmez. Migration 20261225190000. Deneme 19:03'te gönderildi.
- **Üyeler arası erişim sınaması (25 Ara 21:2x):** iki geçici üye, tek işlemde (sonunda geri alındı): 119 deneme, yetkisiz erişim 0. Sınanmadı: PDF İmzala
  imzacı bağlantıları, fatura paneli, mobil. Ardından üye/ziyaretçi TRUNCATE yetkisi 8 tablodan kaldırıldı (migration 20261225213000).
- **PDF İmzala bağlantı süresi (25 Ara, pdf-multi-sign v27, Engin onayı):** imza bağlantısı belge yüklendikten 14 gün sonra kapanır (open/sign 410); imzalayan
  kişiye ve tamamlanan belgede dosya adresi verilmez. Kaynak artık depoda: supabase/functions/pdf-multi-sign (canlıyla birebir). Geri alma: LINK_DAYS.
  **Kalıcı silme (25 Ara gece, Engin onayı):** "Listeden Sil" → "Kalıcı olarak sil": pdf-multi-delete (yalnız sahibi; önce dosyalar, sonra kayıt; geri alınamaz).
  Eski sayfa önbellekteyse "archive" hâlâ gizler. Önceden gizlenmiş 6 belgeye dokunulmadı (Engin kararı bekliyor).
  Açık: saklama süresi yok, imza anı IP/cihaz kaydı yok.
- **KVKK ve gizlilik metni (26 Ara, Engin onayı):** gerçek veri akışına göre güncellendi (PDF İmzala, imzacılar, otomatik yedek, arşiv, drone, eklenti, Gmail,
  hizmet sağlayıcı adları); auth, index kayıt formu ve abonelik sayfasında bağlantı var. Veri toplayan/saklayan bir özellik değişirse kvkk.html de değişir.
  Açık: (1) yurt dışı aktarımın (KVKK md. 9) dayanağı doğrulanmadı; (2) hesap silinince pdf-multi-private dosyaları kendiliğinden SİLİNMEZ
  (yalnız kayıtlar cascade), silme talebinde hesap kapatılmadan önce dosyalar ayrıca silinmeli.
- **Şifre sınırı (25 Ara):** Supabase Auth en kısa şifre 6 → 8. Sızdırılmış şifre koruması Pro plan ister, kapalı.
- 24 Ara: eski `signing_requests` tablosunun anonim erişimi kapatıldı (migration signing_requests_dis_erisim_kapat); yeniden açma.

## Marka ve adresler
- Marka adı **Mulkmatik** (2 Aralık 2026 gecesi EmlakCRM'den değişti).
- Asıl site adresi hâlâ **emlkcrm.com.tr** (GitHub Pages, bu depo). Paylaşımlarda ve videolarda bu adres kullanılır.
- **mulkmatik.com** Turhost'ta kayıtlı (2 Ara 2026). 3 Aralık'ta isim sunucuları Cloudflare'e alındı
  (athena / norman.ns.cloudflare.com); Cloudflare'de 301 kuralı: mulkmatik.com → https://emlkcrm.com.tr (yol korunur).
  4 Ara 00:36 kontrolü: https://mulkmatik.com ve www sertifika hatası olmadan, yol korunarak emlkcrm.com.tr'ye gidiyor.
  4 Ara 00:40: Cloudflare panelinde mulkmatik.com "Active"; yönlendirme kuralı yerinde (kurulurken 301 seçildi).
- **mülkmatik.com** (IDN: xn--mlkmatik-65a.com) 23 Ara 2026 Turhost'tan alındı (Engin ödedi; ilk yıl 11,99 $, yenileme ~1.358 TL/yıl, bitiş 23.12.2027).
  Yalnız yazım hatası/marka koruması: NS athena/norman.ns.cloudflare.com (23 Ara 10:5x Turhost panelinden), Cloudflare'de A @ ve www → 192.0.2.1 (proxied),
  redirect kuralı "mülkmatik.com -> mulkmatik.com" (tüm istekler, 301, concat("https://mulkmatik.com", http.request.uri.path), sorgu korunur).
- **Search Console:** emlkcrm.com.tr URL-önek mülkü (19 Kas, meta etiketiyle doğrulandı; 9 Ara itibarıyla 8 sayfa dizinde).
  **28 Ara:** 13 dizinde / 25 dışarıda (robots 13 bilerek, 404 ×5 = koddaki yazılar, noindex 2, kopya 1 = emlak-crm-programi → Google "/"yi seçti).
  Giriş isteyen uygulama sayfalarına noindex,follow (portfoy-rapor, drone-cekim, bulut-yedek, emlakasistan, ilan-asistani, pdf-imzala, sablon-olustur, auth);
  noindex'li abonelik-satin-al site haritasından çıktı. mulkmatik.com mülkündeki "Yönlendirmeli sayfa" uyarısı bilerek (301), doğrulama gerekmez.
  **mulkmatik.com** alan adı mülkü 9 Ara'da eklendi, Cloudflare'de TXT kaydıyla doğrulandı (google-site-verification=U1P93A0X…; silinmemeli).
  Site taşınmadı: mulkmatik.com hâlâ 301 ile emlkcrm.com.tr'ye gidiyor (kullanıcı verileri adrese bağlı olduğu için).
- **Destek e-postası: destek@mulkmatik.com** (6 Ara 2026'da değişti; Zoho Mail). Eski destek@emlkcrm.com.tr kullanılmaz.
  Site sayfaları, iki duyuru, KVKK/gizlilik ve sözleşme e-postası (emlakcrm-legal-delivery, panelden yayınlandı) güncellendi.
  Sözleşme sürümü **mulkmatik-legal-2026-12-06-v5** (Engin hukuk onayını verdi, 6 Ara 12:11): v4 metni + yalnız e-posta değişikliği;
  canlı dosya sha'ları v5 ile eşleşiyor (mesafeli 53ff9c39…, teslimat 07565639…). v4 emekli.
- Teknik kimlikler bilerek eski adla kaldı: Supabase tablo/fonksiyon adları (emlakcrm_*), yedek dosya biçimleri
  (EmlakCRM-Tam-Yedek), window.EmlakCRMAndroid köprüsü, Android paket adı tr.emlakcrm.mobile. Bunlar değiştirilmez.

## Ad değişikliğinde yapılanlar (3 Aralık 2026)
- Site metinleri, logo, ikonlar, indirilen dosya adları: Mulkmatik.
- Sözleşme metinleri: 3 Ara'da v4 (marka adı), 6 Ara'da **v5** (destek e-postası). Emekli sürümlerin onayları yine teslim edilir.
- Sözleşme e-postası konu/metin ve gönderen adı: Mulkmatik.
- Shopier: iki ürünün adı, açıklaması ve görseli Mulkmatik.
- Metricool: 4 Ara ve 5 Ara Reel'leri Mulkmatik'li videolarla güncellendi.
- Google Play mağaza girişi (ad, açıklama, simge, tanıtım görseli, 1. ekran görüntüsü) 3 Ara'da incelemeye gönderildi.

## Deneme süresi uzatmaları
- `emlakcrm_trial_extensions` tablosu kişiye özel deneme bitişi tutar (fonksiyon: emlakcrm_trial_expires_at, en geç olan geçerli).
- 4 Ara 2026: abonesi/admini olmayan mevcut 14 kullanıcı (Play test ekibi dahil) 27 Ara 2026 23:59'a uzatıldı.
  (Önce 31 Ara yapıldı; eski istemci kodu 24,8 günü aşan zamanlayıcıda yanıp sönmeye girdi, 27 Ara'ya çekildi ve index.html düzeltildi.)
  Yeni kayıt olanlar normal 7 günlük denemeyi alır.
- **13 Ara 2026:** test bitti; aynı 14 kullanıcı (aile + RE/MAX ofis test ekibi) Engin isteğiyle **20 Ara 2026 23:59 TR**'ye
  (2026-12-20 20:59:59+00) çekildi; note alanına işlendi. Lansman duyurusundaki (cc9a2a9b…) "27 Aralık'a kadar uzatıldı"
  ifadesi "20 Aralık 23:59'a kadar sürüyor" yapıldı.
- **27 Ara 2026 21:5x (Engin: "deneme hesapları bitmiş, uzat"):** süresi bitmiş + aboneliği olmayan 3 hesap (test ekibinden 1, 17 Ara kayıtlı 2)
  **15 Oca 2027 23:59 TR**'ye (2027-01-15 20:59:59+00) uzatıldı (Apple inceleme hesabıyla aynı gün). Diğer hesaplar abone ya da denemesi sürüyor.
  22:0x Engin: test ekibindeki hesabın üyeliği bitti, uzatılmayacak → o hesap 20 Ara 23:59'a geri alındı (yalnız 17 Ara kayıtlı 2 hesap 15 Oca'ya uzatılmış kaldı).
  Süper yönetici paneli uzatmaları göstermiyordu ("Deneme bitti" + kayıt+7 gün; erişim doğruydu). 22:0x Engin onayıyla
  emlakcrm_admin_subscription_overview: bitiş = greatest(kayıt+deneme, trial_extensions) + trial_extended alanı (migration 20261227220000,
  MCP ile çalıştırıldı; süper yönetici sonucu doğru, üye 'yetki gerekli', anon yetkisiz). Panelde "Denemede · uzatıldı".

## e-Arşiv fatura entegrasyonu (4 Ara 2026)
- 22 Ara: ana sayfada yalnız süper yöneticiye görünen "🧾 Fatura Paneli" kutucuğu (crmFaturaPanelLink, crmPortfoyAnalizLink ile aynı koşul), yeni pencerede /admin açar.
  Kutucuğun üstünde kırmızı "N bekliyor" rozeti: index.html crmFaturaOzetYukle() → fatura sunucusu GET /api/ozet (Supabase jetonu;
  sunucu emlakcrm_entitlement_status ile super_admin doğrular; CORS yalnız emlkcrm.com.tr/mulkmatik.com), 10 dk'da bir; sonuç
  localStorage mulkmatik_fatura_ozet_v1. Masaüstü kutusu: snapshot.invoices {pending,nearestDeadline} → desktop-widget.html #faturaStrip.
  Panelde (fatura deposu): /admin/arsiv?ay=YYYY-AA fatura arşivi; kesilen faturada "📧 Gönder" (yalnız SMTP_* ayarlıysa görünür).
  Panel girişi: admin + Render'daki ADMIN_SIFRE. **22 Ara gece: e-posta açıldı (Brevo SMTP)** — aşağıdaki 'Fatura e-postası (Brevo)' notuna bak.
- **23 Ara düzeltme (Engin: "Fatura Paneli açılmıyor, reaksiyon yok"):** #homeView a.tool[href] tıklama işleyicisi preventDefault + crmCheckEntitlement
  bekledikten sonra aynı sekmede location.assign yapıyordu (target=_blank etkisiz); uyuyan Render sunucusu 30-60 sn yanıt vermediği için sayfa
  değişmiyordu. Artık crmFaturaPanelLink bu işleyicide ilk adımda window.open(href,"_blank") ile hemen açılır (engellenirse aynı sekme).
- Ayrı servis: depo **enginbaysal-oss/mulkmatik-fatura**, Render ücretsiz plan (Frankfurt): https://mulkmatik-fatura.onrender.com (panel: /admin).
- Shopier order.created webhook'u tek adrese izin verdiği için **emlakcrm-shopier-webhook** imza doğrulandıktan sonra
  siparişi arka planda fatura sunucusuna da iletir (`forwardToInvoice`; adres FATURA_WEBHOOK_URL ile değiştirilebilir,
  boş verilirse iletim kapanır). Lisans/aktivasyon akışı etkilenmez. Supabase panelinden yayınlandı.
- Akış: satış → Supabase iletir → fatura sunucusu GİB'de **taslak** açar (17 Ara sipariş [no]: 13 sn'de taslak). İmza GİB gereği
  **SMS kodu** ister (panel /admin → SMS kodu iste → İmzala); tam otomatik değil. 18 Ara 19:44 Engin imzaladı ([fatura no]);
  aynı akşam başka oturumda SMS kodu harf/oturum düşmesi düzeltildi (088845c, 0b92d22).
- **18 Ara gece, hatırlatma (e0394b1):** /hatirlatma uç noktası (yalnız mulkmatik-fatura deposunun GitHub Actions OIDC jetonu; ortak gizli yok,
  çünkü bu oturumdan GitHub secret yazılamıyor) imza bekleyen taslakları + yasal son günü (belge tarihi + 7 gün, VUK 231/5) döndürür.
  İş akışı .github/workflows/fatura-hatirlatma.yml günde 4 kez (TR 09:37/13:37/17:37/21:37) sipariş başına issue açar/yorum ekler
  (@enginbaysal-oss, GitHub e-postası), son 24 saatte "SON GÜN", fatura kesilince issue'yu kapatır. SMS imza oturumu açıksa atlar.
  İlk deneme (bekleyen 0) başarılı.
- **Fatura e-postası (Brevo, 22 Ara 22:55):** Brevo hesabı (Engin'in Google'ı, "Remax İlyada 3"; eskiden EmlakCep için açılmış) mulkmatik.com alan adını
  doğruladı (Cloudflare: TXT brevo-code, CNAME brevo1/brevo2._domainkey DNS only, TXT _dmarc p=none). Render env: SMTP_HOST=smtp-relay.brevo.com,
  **SMTP_PORT=2525** (Render ücretsiz plan 25/465/587'yi engeller, 587 askıda kalıyordu), SMTP_KULLANICI=bad07f001@smtp-brevo.com, SMTP_SIFRE (Engin girdi,
  anahtar adı "Mulkmatik Fatura"), MAIL_GONDEREN=Mulkmatik <destek@mulkmatik.com>, MAGAZA_ADI=Mulkmatik (önce Mülkmatik idi). Brevo'da SMTP IP kısıtı açık;
  Render çıkış aralıkları 74.220.51.0/24 ve 74.220.59.0/24 izinli listeye eklendi. Artık imzadan sonra fatura alıcıya otomatik gider; panelde/arşivde
  "📧 Gönder" görünür (e-posta kutusu alıcının adresiyle dolu gelir — deneme için değiştir). Deneme: GIB…019 destek@mulkmatik.com'a gönderildi. Ek **PDF** (7363887: GİB HTML → puppeteer-core + @sparticuz/chromium, A4; hata olursa HTML eklenir, logda "PDF oluşturulamadı").
- (Eski) **Fatura müşteriye elle gönderilirdi** (SMTP yoktu). 22 Ara: [fatura no] (sipariş [no], 500 TL) Engin 08:54'te imzaladı; Claude
  panelden (/admin/fatura/<ettn>) HTML'i aldı → PDF yaptı → Zoho web'de destek@mulkmatik.com'dan alıcıya ekli gönderdi (Engin onayıyla, 09:02).
  Zoho MCP save_mail_draft 500 veriyor; ek yükleme API'si büyük base64 ister → Zoho web (Chrome) + file_upload yolu çalışıyor.
  Alıcı e-postası: Supabase emlakcrm_shopier_orders.buyer_email. Önceki fatura 18 Ara'da aynı adresten gönderilmiş.
  22 Ara 10:46: [fatura no] (sipariş [no], 500 TL; Engin 10:42 imzaladı) aynı yolla gönderildi (Engin isteği).
  22 Ara 10:52: [fatura no] (sipariş [no], 500 TL; Engin 10:48 imzaladı) aynı yolla gönderildi (Engin isteği).

## Değerleme modülü (DeğerPlan) — 23 Ara 2026
- Instagram: görsel assets/instagram/degerleme-modulu.jpg (kaynak /home/claude/insta/deger.py), Metricool'da **23 Ara 20:30 TR** planlandı (post 482575487); adres mulkmatik.com.
- **2. aşama (23 Ara 15:2x, Engin: "herkese açalım, test yazalım, duyuru olarak yayınlayalım"):** aboneliği/denemesi süren herkes
  (emlakcrm_entitlement_status allowed=true) ana sayfa kartını, Portföylerim "Değerle" düğmesini ve bucket'taki dosyayı görür
  (okuma politikası mulkmatik_degerleme_read allowed||super_admin; yükleme/güncelleme hâlâ yalnız süper yönetici).
  Kart artık normal a.tool (lisans kontrolünden geçer, bitenler abonelik ekranını görür). degerleme.html üstünde "🧪 Test sürümü" şeridi.
  Bölge verisinin ticari kullanım izni konusu Engin'e hatırlatıldı; karar Engin'in. 15:2x Engin "üçünü de yap": politika SQL ile değişti (doğrulandı:
  trial/subscriber → dosya 1, trial_expired → 0), kod yayınlandı (9af4305), duyuru **4c34108e…** (audience all, 15 Oca 2027 23:59 TR biter; fiyat/link yok) eklendi.
- 1. aşama (aşağıda) yalnız süper yönetici idi.
- Engin: "DeğerPlan'ı Mulkmatik'e girelim; önce test (1. aşama), sonra herkese (2. aşama)". 2. aşamadan önce bölge verisinin
  (emlakverisi/Emlakjet derlemesi, mahalle merkezleri) ticari kullanım izni netleşmeli; veri Kasım 2026 tarihli.
- DeğerPlan dosyası (bölge verisiyle) bu herkese açık depoya KONMAZ: özel bucket **mulkmatik-degerleme/degerplan.html**
  (migration 20261223120000_degerleme_modulu.sql, 23 Ara 14:5x Engin onayıyla Supabase MCP ile çalıştırıldı, doğrulandı; okuma/yazma yalnız emlakcrm_super_admins). Dosyayı süper yönetici
  degerleme.html üzerinden yükler; yeni sürüm: degerleme.html?guncelle=1.
- degerleme.html: oturum + emlakcrm_entitlement_status role=super_admin kontrolü → dosyayı jetonla indirir → iframe srcdoc (aynı köken).
  Diğer kullanıcılar "Test aşamasında" görür. Ana sayfada #crmDegerlemeLink (📊 Değerleme), crmDegerlemeGoster() hem kartı hem
  localStorage mulkmatik_degerleme_test_v1 bayrağını yönetir (crmPortfoyAnalizLink ile aynı yerlerde).
- assets/portfoy-degerleme.js (portfoy-rapor.html, portfoy-konum.js'den sonra): bayrak varsa kartlarda "📊 Değerle" →
  degerleme.html?pid&il&ilce&mah&tur&m2 (m² başlıktan okunur) → DeğerPlan showQuick ile ön dolar. "Sonucu portföye kaydet" →
  localStorage mulkmatik_degerleme_sonuc_v1 → Portföylerim p.valuation {total,rate,area,kind,place,confidence,date} + acts "Değerleme" notu.
  Kartta "Değer: … TL · … TL/m² · tarih". Playwright (sahte Supabase) ile uçtan uca denendi. index portfoy-rapor linki v=20261223deger.
  15:1x Engin "zeytinlik portföyünü hesaplamadı": başlıktan alan okuma yalnız "117 m²" biçimini tanıyordu ("3.400 m²" → 400, "5 Dönüm" → boş).
  Artık binlik noktası, m²/m2/metrekare/dönüm/dekar/hektar okunur, birim (1/1000/10000) ve arazi türü (zeytinlik→olive, zeytinli tarla→olivefield,
  bağ→vine, meyve/bahçe→orchard) DeğerPlan'a geçer; alan bulunamazsa "alanı girin" uyarısı. v=20261223zeytin.
  15:2x Engin: kartta değerleme barı (ucuz/orta/pahalı + ilan fiyatının yeri). .dBar: yeşil (alt sınır altı) / sarı (aralık) / kırmızı (üst sınır üstü),
  aralık DeğerPlan limits (varsa, p.valuation.low/high) yoksa güvene göre ±%12/18/30; ▼ ilan fiyatı (parse(p.price)), ┃ değer. Fiyat yoksa yalnız değer. v=20261223bar.

- **31 Ara: taşınmaz türü eşleştirme hatası düzeltildi.** Portföy türü "İşyeri" prefill()'de tanınmıyor, varsayılan mode="flat" ile ticari mülk
  daire gibi değerleniyordu. Yeni ortak modül **assets/degerleme-tur.js** (window.MulkmatikDegerlemeTur.siniflandir(tur, baslik)):
  İşyeri / İş Yeri / Ticari (Gayrimenkul) → ticari; alt tür başlıktan (dükkan/mağaza → shop, ofis/büro → office, depo/antrepo/soğuk hava → warehouse).
  Alt türü bulunamayan ticari, yalnız "Konut", "Diğer"/boş ve başlığında birden çok tür geçen portföy **belirsiz** sayılır: degerleme.html üst şeritte
  "Taşınmaz türü" seçimi (#ptur, turuncu çerçeve) çıkar, seçilene kadar DeğerPlan'a ön doldurma gitmez ve "Sonucu portföye kaydet" çalışmaz.
  Hiçbir durumda otomatik "Daire" yok; Daire yalnız tür/başlıkta açıkça daire/rezidans/apartman/"3+1" geçiyorsa. Kullanıcı türü her zaman değiştirebilir.
  DeğerPlan dosyası ve formülleri değişmedi (yalnız hangi mod/alt türle açıldığı). Eski yanlış kayıtlar: portfoy-degerleme.js kayıtlı p.valuation.kind'ın
  grubu (konut/arsa/tarla/ticari/bina) portföy türünden farklıysa kartta "⚠️ … olarak hesaplanmış … Yeniden değerle" uyarısı; kayıt silinmez/değişmez.
  Konsolda window.MulkmatikDegerlemeKontrol() hepsini listeler. Testler: 27 sınıflandırma vakası, 10 uçtan uca (sahte DeğerPlan; belirsizde kaydet engeli,
  seçimden sonra doğru mod), kart uyarısı 3/3. index portfoy-rapor v=20261231tur.

- **31 Ara öğle (bağımsız denetim: "depolu dükkan", "depoya uygun dükkan", "dükkan ve ofis" yanlış sınıflanıyor):** degerleme-tur.js artık tür ve
  başlıktaki BÜTÜN ticari alt türleri bulur (altTurler); birden çoksa otomatik seçmez, yalnız bulunanları "Önerilen" diye sunup kullanıcıya seçtirir
  (mesaj: "Başlıkta birden çok ticari tür geçiyor (dükkan, depo)…"). Tür ticari bir alt türse (ör. Dükkan) ve başlık başka bir alt tür de söylüyorsa yine sorar.
  Eski değerleme kontrolü uyusmazlik(tur, baslik, kind): ana grup + ALT TÜR karşılaştırılır (Dükkan ⇄ Ofis ⇄ Depo, Daire ⇄ Villa ⇄ Müstakil); belirsiz portföyde
  kayıtlı tür adaylardan biriyse uyumlu (kullanıcı seçmiş). MulkmatikDegerlemeKontrol() sonucu tip: "ana"/"alt" içerir. Kayıt silinmez/değişmez, formüller
  değişmedi. Testler: sınıflandırma 35/35, eski değerleme kontrolü 14/14, uçtan uca 13/13, kart uyarısı 5 örnekte doğru. v=20261231karma.

- **1 Oca 2027: değerlemede ilan bilgileri otomatik + doğru uyarı + brüt m² (Engin onayı, herkese açık).** Engin: "mahalle fiyatı yok diyor" → veri vardı; alan boşken
  DeğerPlan showPlaceSource yanlışlıkla "Mahalle fiyatı yok" yazıyordu. degerleme.html yaziDuzelt(): alan boşsa "X mahalle fiyatı · … Hesap için alanı girin.";
  dairede etiket "Daire alanı (brüt m²)" + açıklama (MutationObserver; DeğerPlan dosyası ve formül değişmedi). Kaynağın brüt/net ölçüsü doğrulanmadı.
  Yeni **assets/degerleme-ilan.js** (window.MulkmatikDegerlemeIlan oku/cevir/doldur/getir): portfoy-degerleme.js bağlantıya pno (RE/MAX P no) ekler, değerleme sayfası
  ilanı okur (workers.dev proxy → emlakcrm-remax-bridge) ve yalnız BOŞ kutuları doldurur: brüt m², ada/parsel, oda, yaş dilimi (Bina Yapım Yılı), kat, asansör, mutfak,
  arsada emsal. İlanda yazmayan tahmin edilmez; dubleks dairede kat etkisi seçilmez; kiralık/dubleks uyarısı; "Mahalledeki binalar" kullanıcıya bırakılır. Veri saklanmaz.
  İlan yoksa/okunamazsa son değerlemedeki alan (p.valuation.area, alan=onceki) gelir. Test: 18/18 gerçek ilan okundu; sahte veriyle 12 senaryo. Geri alma: degerleme-ilan.js
  etiketini kaldır. v=20270101ilan. Bilinen: yaş dilimi 25→26'da kesinti %8 → %18 sıçrar (DeğerPlan varsayımı).

- **1 Oca 2027: villaya ek arazi (Engin: "villa hesaplıyoruz ama zeytinliği de var").** Yeni **assets/degerleme-arazi-ek.js** (degerleme.html, degerleme-ilan.js'den sonra):
  ana tür villa/müstakil/daire/bina/diğer ise DeğerPlan'ın üstünde "🫒 Ek arazi ekle" paneli (tür: Zeytinlik/Zeytinli tarla/Meyve bahçesi/Bağ/Tarla, alan, m²/dönüm/hektar).
  Değer, gizli ikinci DeğerPlan kopyasında (aynı srcdoc) aynı il/ilçe/mahalleyle Tarla modunda hesaplanır, ana hesaptaki "Ek değer (TL)" (name=extra) kutusuna eklenir;
  kullanıcının elle yazdığı ek değer korunur, "Ek araziyi kaldır" yalnız eklenen kısmı düşer. Formüller/DeğerPlan dosyası değişmedi; yeni veri/tablo yok.
  Gerçek motorla denendi (Muradiye villa 200 m² 9,22 M + 5 dönüm zeytinlik 7,95 M = 17,17 M). Villa arsasına dahil bahçe iki kez sayılmasın diye panelde uyarı var.
  Geri alma: script etiketini kaldır. v=20270101arazi.
  16:4x Engin: "ilave özelliklere güneş enerji sistemi, ticari izin ekle". Panel "➕ Ek özellikler" oldu, üç bölüm: Ek arazi / ☀️ Güneş enerji sistemi
  (kW × birim maliyet × (1 − yaş/25); birim varsayılan 30.000 TL/kW = 2026 bataryasız ev sistemi haber ortalaması, değiştirilebilir; "Eklenecek tutar" elle düzeltilebilir) /
  🏪 Ticari izin (kullanıcının yazdığı %, ek değerler hariç ana değere; varsayılan oran YOK). Kalemler tek tek ✕ ile kaldırılır. Playwright (sahte motor) doğru. v=20270101ozellik.

## Aboneliğe geçiş ekranı (22 Ara 2026)
- Engin: "deneme süresi bitenlere aboneliğe geçiş ekranı yok". **assets/abonelik-gecis.js** (index.html sonunda): crmCheckEntitlement
  izin vermezse (trial_expired ya da abonelik bitti; super_admin hariç) tam ekran kart: "Ücretsiz deneme süreniz doldu / Aboneliğinizin
  süresi doldu", bitiş tarihi, "Kayıtlarınız silinmedi", web'de "Aboneliğe geç →" (abonelik-satin-al.html) + "Şimdilik kapat".
  Uygulama içinde (EmlakCRMAndroid / ?apk= / html.play-app / ios-app) satın alma bağlantısı ve fiyat YOK (Play/iOS kuralı): yalnız
  "Abonelik işlemleri bu uygulamada yapılmaz … destek@mulkmatik.com". Açılışta oturum başına bir kez (sessionStorage
  mulkmatik_abonelik_ekrani_goruldu); modül engellenince index'teki iki alert yerine window.mulkmatikAbonelikEkrani(ent) (her seferinde).
  portfoy-rapor/emlakasistan/drone-cekim kapı betiği artık index.html?abonelik=bitti#account'a döner (bayrak sıfırlanır, ekran yeniden çıkar).
  Playwright (sahte oturum): web trial_expired → kart + düğme; Android UA → düğmesiz; trial → kart yok. v=20261222gecis.
  10:18 Engin: "bir kullanıcıda modüle tıklayınca satın al çıkmıyor". DB: trial_expired (20 Ara) doğru; auth.sessions user_agent "…; wv)"
  → Android uygulaması (WebView). Uygulamada düğme bilerek yok (Play ödeme kuralı). Mobil tarayıcıda (Pixel 7) modül tıklaması kartı
  açıyor (doğrulandı). Kalıcı çözüm istenirse: Play Billing entegrasyonu (Android sürümü gerekir). gecis2: kart durum bayrağı sağlamlaştırıldı.

## Ana sayfa: süper yönetici kutucuğu + 3B modüller (24 Ara 2026)
- Engin: "süper yönetici paneli bulması zor, ana sayfaya koy; yalnız bana açık modüller özel çerçeve/renkle belli olsun; kutucuklara 3 boyut".
- index.html Uygulamalar ızgarasına #crmSuperAdminTile (super-yonetici.html) eklendi; görünürlüğü crmPortfoyAnalizLink ile aynı yerlerde (role super_admin).
  Hesabım'daki eski #crmAdminPanelLink düğmesi duruyor.
- Yalnız süper yöneticiye açık kutucuklar class **yalnizBen** (Süper Yönetici Paneli, Portföy Fiyat Analizi, Fatura Paneli): mor çerçeve #7c3aed,
  kalın alt kenar, mor gölge, açıklama altında "🔒 Yalnız size açık" rozeti. Değerleme herkese açık olduğu için normal.
- Tüm ana sayfa kutucukları 3B: kalın alt kenar, katmanlı gölge, üzerine gelince yükselir, tıklayınca basılır. Stil <style id="yalnizBenStil">
  (head sonu; seçici body[data-screen="home"] #homeView .tools.homeMainTools — eski 12 Kas !important kurallarını ezmek için).

## Lansman fiyatı duyurusu (6 Ara 2026)
- assets/lansman-duyuru.js: index, emlak-crm-programi, abonelik-satin-al sayfalarının üstünde turuncu şerit +
  geri sayımlı açılış kartı (günde 1 kez, satın alma sayfasında yok). 1.000 TL üstü çizili gösterilmez (gelecek fiyat, eski fiyat değil);
  "31 Aralık'a kadar 750 TL, 1 Ocak 2027'den itibaren 1.000 TL". 31 Ara 23:59 (TR) sonrası kendiliğinden kaybolur.
  **16 Ara:** Engin isteğiyle geri sayımlı açılış kartı kaldırıldı (start() artık showPop çağırmıyor); yalnız üst şerit kaldı. v=20261216kartyok.
- Uygulama içi duyuru (emlakcrm_announcements, id cc9a2a9b…, herkese, 31 Ara 23:59'a kadar): lansman fiyatı +
  deneme kullanıcılarına 27 Ara bilgisi.
- Instagram gönderisi: görsel assets/instagram/lansman-750-1000.jpg (kaynak /home/claude/insta/make.py, 1080x1350),
  Metricool'da 6 Ara 2026 19:00 (TR) planlandı, post id 456168215.
- 1 Ocak öncesi yapılacak: fiyatı 1.000 TL'ye çekmek için Shopier ürünü, abonelik sayfası/tanıtım metinleri,
  ödeme tutarı kontrolü (75000 kuruş) ve sözleşme metni (hukuk onayı + yeni bundle sürümü) güncellenmeli.

## Tek fiyat 1.000 TL (9 Ara 2026 hazırlandı, 1 Oca 2027 00:00 TR geçerli)
- Engin'in kararı: 1 Ocak 2027'den itibaren herkes 1.000 TL (KDV dahil), indirim/ofis fiyatı/kupon yok.
  "RE/MAX İlyada 3 danışmanı mısınız?" sorusu kalır; onay yalnızca RE/MAX EmlakAsistan şablon paketine erişim verir.
- Sunucu: supabase/functions/_shared/emlakcrm-pricing.ts (SINGLE_PRICE_FROM=2026-12-31T21:00Z). emlakcrm-shopier-checkout,
  emlakcrm-checkout-start, emlakcrm-shopier-coupon ve checkout-finalize (callback/status) tarihe göre fiyat verir.
  Geçişten sonra Shopier ürün kaydı 100000 kuruş olana kadar ödeme düğmesi kapalı kalır (reason: price_update_pending).
- Sayfalar: assets/tek-fiyat-2027.js, data-fiyat-2027 / data-gizle-2027 öğelerini 1 Ocak'ta kendiliğinden değiştirir
  (index, emlak-crm-programi). abonelik-satin-al fiyatı sunucunun single_price alanından okur.
- Veritabanı: 20261209120000_tek_fiyat_1000_hazirlik.sql 9 Ara'da SQL editörde çalıştırıldı (yalnız kısıtlar).
  1 Ocak: Shopier'de 52694231 fiyatı 1.000 TL + 500 TL ürünü kapat + kuponları kaldır, SONRA supabase/sql/2027-01-01-tek-fiyat-gecisi.sql.
  Zamanlanmış görev "EmlakCRM 1 Ocak tek fiyat geçişi" (trig_01QcZJxEyyxi3ufBt4FyKpFm) bunu Engin'in Chrome'u üzerinden yapar.
- DİKKAT (9 Ara): depodaki bazı fonksiyonlarda CORS adresi hâlâ enginbaysal-oss.github.io idi; CLI ile yüklenince canlı
  abonelik sayfası "Failed to fetch" verdi. emlakcrm-shopier-checkout ve -coupon emlkcrm.com.tr'ye düzeltildi (checkout panelden de yayınlandı).
  Diğer fonksiyonları (shopier-health/product/setup, _shared/emlakcrm-payments.ts) CLI ile yüklemeden önce CORS adresini kontrol et.
- Sözleşme **v6** (mulkmatik-legal-2027-01-01-v6): Engin hukuk onayını 9 Ara'da verdi. v5'ten tek fark 3. madde (tek fiyat 1.000 TL).
  Veritabanına 'approved' eklendi (migration 20261209220000); emlakcrm_record_checkout_consent v6'yı 01.01.2027 00:00 (TR) öncesi seçmez.
  Aynı migration onay kaydına 100000 kuruşu ekledi (önceden 50000/75000 dışını reddediyordu: 1 Ocak'ta ödeme kırılırdı).
  Sitedeki mesafeli-satis-sozlesmesi.html 3. madde data-fiyat-2027 ile 1 Ocak'ta v6 metnine döner. v5 'approved' kaldı; 1 Ocak'tan sonra 'retired' yapılabilir.

- **1 Oca 2027 00:1x GEÇİŞ YAPILDI (Claude, bu oturumdan; Engin onayı):** 00:10 zamanlanmış görevi bilgisayara bağlı olmadığı için bulutta çalıştı, Chrome'a
  ulaşamadı, hiçbir şey yapmadı. Engin Shopier'e girdi; Claude: 52694231 → 1.000 TL (ürün sayfasında doğrulandı); 52698093 (500 TL İlyada 3) silinmedi,
  stok 0 + dükkânda gizli ("Tükendi"); Shopier'de indirim kodu yoktu; Supabase 2b: standard/ready/100000, ilyada3/retired/50000. Ürün görseli 1.000 TL'lik
  yenisiyle değişti (750 TL'lik silindi; "Yatırım Analizi" yerine "Değerleme" — yatırım/fiyat analizi yalnız Engin'e açık, görselde yazılmaz).
  abonelik-satin-al.html giriş yapmamış ziyaretçiye 750 TL gösteriyordu → tarih 2026-12-31T21:00Z sonrası single=true (b16e002).
  1 Oca 10:3x: emlak-crm-programi.html'de kalan eski izler düzeltildi (Engin onayı): üst şeritte "İlyada 3'e özel fiyat" → "Herkes için tek fiyat yıllık 1.000 TL";
  Google'ın okuduğu yapısal veri (JSON-LD) 750 → 1000.

## PDF Arşivim (6 Ara 2026) — kalıcı kopya CİHAZDA, bulut kopyası 24 saat
- Engin'in kararı: bulutta 1 gün dursun, cihazda kalıcı kalsın (Supabase alanı dolmasın). Tüm kullanıcılar için.
- Sayfa: pdf-arsiv.html (ana sayfada "📂 PDF Arşivim"; aboneliğe bağlı değil). Ortak modül: assets/pdf-bulut-arsiv.js
  (window.MulkmatikPdfArsiv: add/sync/localList/remove/archivedRefs/archiveInBackground).
- Cihaz: IndexedDB **mulkmatik_pdf_arsiv_v1__owner_<uid>** (store "docs": id,name,source,source_ref,created_at,size_bytes,file,cloud_until).
  Sayfa açılınca: buluttaki son 24 saatin belgeleri indirilir (sync) + EmlakAsistan'ın eski yerel arşivi (emlakcrm_pdf_archive_v1__owner_<uid>)
  yalnız cihaza eklenir. navigator.storage.persist() istenir.
- Bulut: özel bucket **mulkmatik-pdf-arsiv** (<uid>/<id>.pdf, 25 MB, yalnız PDF) + tablo **emlakcrm_pdf_archive** (RLS sahibine;
  uploaded_at, cloud_deleted_at; satır silinmez → aynı belge tekrar eklenmez). Kota fn: 200 MB / 5000 dosya (yalnız buluttakiler).
- Temizlik: Edge Function **mulkmatik-pdf-arsiv-temizle** (panelden yayınlandı, JWT doğrulama AÇIK) + pg_cron
  **mulkmatik-pdf-arsiv-temizle** her saat :17. Çağrı publishable anahtar (ağ geçidi için) + x-cron-token (Vault: pdf_archive_cron_token,
  kontrol fn emlakcrm_pdf_archive_cron_token_ok yalnız service_role). 6 Ara testi: 25 saatlik kayıt silindi, cihaz kopyası kaldı.
- Migration'lar: 20261206120000_pdf_cloud_archive.sql, 20261206130000_pdf_archive_24h_cloud.sql (ikisi de SQL editörde çalıştırıldı).
- Otomatik ekleme: EmlakAsistan "PDF Oluştur", PDF İmzala'da "complete" belgeler (liste yenilenince, source_ref = belge id),
  Portföy Raporu PDF'i. Teklif mektubu/TapuMatik yazdırma kullanır → "PDF Ekle" ile eklenir.
- Uygulama içi duyuru id 4d9a9baa… (15 Oca 2027'ye kadar), 24 saat/cihaz düzenine göre güncellendi.
- **Depolama (6 Ara):** eski imza sisteminin herkese açık **signing-pdfs** bucket'ı (201 dosya, 835 MB) Engin'in onayıyla silindi.
  Önce yedeklendi: bilgisayarında İndirilenler\Mulkmatik-eski-imza-yedegi-2026-12-06\originals.zip (100 dosya) ve signed.zip
  (101 dosya); ZIP'ler test edildi, dosya sayısı ve boyutlar bulutla birebir aynıydı. Silme sonrası proje depolaması ~88 MB / 1 GB.

## RE/MAX şablon paketi sırası (6 Ara 2026)
- Paket: bucket emlakcrm-office-templates/ilyada3/remax-templates.json (yalnız süper yönetici yazabilir). Engin'in istediği sıra:
  Gayrimenkul Bilgi Formu, Satılık Yetki, Niyet Mektubu, Kaparolu Satış, Kiralık Yetki, Kira Kontrat, Tahliye Taahhütnamesi, Anahtar Teslim.
  (Eski sıra: Anahtar Teslim, Kaparolu Satış, Kira Kontrat, Kiralık Yetki, Satılık Yetki, Tahliye, Niyet Mektubu, Gayrimenkul Bilgi Formu.)
- emlakasistan.html içe aktarma artık paket şablonlarını paket sırasına göre en üste dizer, kişisel şablonlar altta kendi sırasında kalır;
  sıra farklıysa cihazdaki kayıt da güncellenir (önceden yalnız yeni/güncellenen şablonlar eklenirdi, sıra değişmezdi).

## Masaüstü kutusu (Lively, desktop-widget.html) — 6 Ara 2026
- Görüşme kartı artık geciken + bugün + **önümüzdeki 7 gün** (en çok 12 kayıt); etiketler (Gecikti/Bugün/Yarın/tarih) kutunun
  o anki tarihine göre hesaplanır. Saat 00:00 ise saat gösterilmez. Özet assets/desktop-widget-sync.js (index.html) üretir.
- **Teklif ve Pazarlık Takibi** kartı Engin'in isteğiyle kaldırıldı; özet offers:[] gönderir. Hızlı Erişim'deki Eşleştirme duruyor.
- Engin'in Lively duvar kâğıdı: %LOCALAPPDATA%\Lively Wallpaper\Library\wallpapers\q3y31jp1.nek\index.html → canlı
  desktop-widget.html'e yönlendirir. Lively önbellekten eski sürümü gösterdiği için yönlendirmeye ?t=Date.now() eklendi
  (6 Ara; eski dosya index.html.yedek-20261206). Paket depoda yok; başka kullanıcılara dağıtılacaksa aynı düzeltme eklenmeli.

## Drone videosu WhatsApp uyumu (9 Ara 2026)
- Sorun (bir kullanıcı): WhatsApp "bu biçim desteklenmiyor". Tarayıcı kaydı WebM ya da parçalı MP4 (MediaRecorder) çıkıyordu.
- Çözüm: assets/whatsapp-mp4.js (window.MulkmatikWhatsappMp4.convert) kaydı gizli <video>'da oynatıp WebCodecs H.264 +
  assets/vendor/mp4-muxer-5.2.2.js (MIT) ile standart MP4'e çevirir: çift boyut, uzun kenar ≤1280, 30 fps, fast start (moov başta).
  drone-cekim.html iki kayıt yolunda (mobil canvas + masaüstü sekme) kayıt bitince otomatik çevirir; desteklenmezse özgün kayıt kalır.
  drone-last-video.js: eski kayıtlar 'WhatsApp'tan Gönder'de önce çevrilir (wa:true saklanır), sonra tekrar dokunulunca paylaşılır.
  Test: headless Chromium'da WebM→H.264 Main, moov 32 < mdat, moof yok.

## İlan Asistanı Gmail bağlantısı (Google OAuth) — 10 Ara 2026
- İlan Asistanı "Gmail'i bağla" ayrı Supabase projesi **jcjerwvibjetomqeelsy** üzerinden (crm-gmail-connect) Google OAuth kullanır.
  OAuth istemcisi "EmlakCRM Gmail": Google Cloud projesi **tough-star-510817-s2** ("My First Project"), yayın durumu **Testing**.
  Testing'de yalnız test kullanıcıları izin verebilir (ömür boyu 100 kişi sınırı); diğerleri "Erişim engellendi … doğrulama sürecini tamamlamadı" görür.
- 10 Ara: bir kullanıcı (adres Google Cloud → Test users listesinde) test kullanıcısı olarak eklendi (Engin'in isteğiyle). Yeni kullanıcılar için Audience → Test users → Add users.
- Kalıcı çözüm (yapılmadı): uygulamayı yayınlayıp Google doğrulaması; Gmail kapsamı crm-gmail-connect fonksiyonunda (bu depoda değil),
  Data Access sayfasında kapsam tanımlı değil. Marka adı "Mulkmatik", logo, gizlilik bağlantısı, alan adı doğrulaması gerekecek.

## İlan Asistanı sahibinden açılışı (10 Ara 2026)
- Bilgisayarda (yüklü Mulkmatik uygulama penceresi) "Mesajı Kopyala ve İlanı Aç" aynı pencerede sahibinden'e gidiyordu; uygulama
  penceresinin gömülü görünümünde banaozel.sahibinden.com/mesajlarim/... boş kalıyordu. Artık masaüstünde openListing() yeni
  tarayıcı sekmesinde açar (açılamazsa aynı pencere); mobilde eskisi gibi aynı pencerede.
- Asıl sebep (10 Ara 11:30): Engin'in Chrome önbelleğinde sahibinden'in banaozel/efes/main.17ca84e5df95072f.js dosyası için
  eski bir 404 kalmıştı → sayfa boş. fetch(...,{cache:"reload"}) ile önbellek tazelendi, mesaj sayfası (ofisim.sahibinden.com) açıldı.
  Tekrarlarsa: sahibinden sayfasında Ctrl+Shift+R (önbelleği atlayarak yenile) ya da site verilerini temizle.

## Drone kamera açısı (10 Ara 2026)
- "Kamera açısı" kaydırıcısı artık 30° ile başlar (önceden 75°); kullanıcı 30–80° arasında ayarlayabilir.

## Drone odak kayması (10 Ara 2026)
- Belirti: mobil kayıtta parsel ekranın üstüne kaçıyordu, yakınlaştıkça kadrajdan çıkıyordu.
- Sebep: MapLibre 5.6.2 easeTo/fitBounds sonrası `_elevationFreeze` true kalıyor (yalnız freezeElevation:true ise
  sıfırlanıyor). Merkez yüksekliği DEM gelmeden 0 m'de donuyor; arazi yüksekse hedef yerin altında kalıyor.
- Çözüm: `flightJump(cam)` her uçuş karesinde jumpTo'ya `elevation: terrainElevationAt(center)` veriyor (Mapbox hariç).
  Playwright + mobil emülasyon + 600 m sentetik DEM: önce parsel y=-333 (ekran dışı), sonra y=420/839 (tam orta).
- Ayrıca raster önizlemede `color is not defined` hatası düzeltildi (validParcelColor).
- index linki: drone-cekim.html?v=20261210odak

## Drone başlangıç yüksekliği (16 Ara 2026)
- Eleştiri: "çok yukarıdan başlıyor". Engin: başlangıç, yer isimlerinin okunduğu ilk yükseklik olsun.
- Esri World_Boundaries_and_Places karoları Manisa'da incelendi: z10 yalnız ilçe adları; z11 mahalle/köy adları ilk çıkar ama sıkışık;
  z12 net okunur. MapLibre'de 256'lık karo zoom Z'de Z+1 seviyesi gösterir → zoom 11 = z12 etiketleri tam boyut.
- flightCamera: önce min(10.5, turnZoom-4) → 16 Ara 00:00 min(11, …) → Engin "halen yüksek" → min(12, turnZoom-1.5) → 00:06 "3 kademe daha in, fark belli olmuyor" →
  **min(15, turnZoom-1)**. Canlı dosyada 12 doğrulanmıştı; fark görünmemesi büyük ihtimalle önbellek (GitHub Pages ~10 dk, uygulama penceresi).
- 00:13 Engin "mesafe kısaldı, çok yavaşladı": iniş hep %42 sürüyordu. Artık approachEnd = clamp(0.09 × (turnZoom−startZoom), 0.12, 0.42)
  (eski hız ≈%9/kademe korunur); orbitEnd kalan sürede eski 32:26 oranıyla. flightStage() artık flightCamera'da kullanılmıyor.
- 00:17 Engin: her açılışta kamera açısı 30°, tur süresi **40 sn** (önce 60) açılsın, isteyen değiştirsin. droneDefaults(): sayfa
  yüklenince, pageshow(persisted) ve "Kamerayı sıfırla"da kaydırıcıları 30°/40 sn yapar; inputlarda autocomplete="off".
  Değerler kaydedilmez (localStorage yok). index linki drone-cekim.html?v=20261216varsayilan.
- **00:28 Mapbox açıldı:** 30 Ekim'de sayfa bu depoya anahtarsız taşınmıştı (o günden beri Esri). Engin'in Mapbox hesabında (enginbysl45)
  Engin onayıyla yeni anahtar **Mulkmatik-web** oluşturuldu: yalnız 6 public kapsam, URL kısıtı emlkcrm.com.tr / www / mulkmatik.com / www.
  MAPBOX_PUBLIC_TOKEN'a yazıldı (Mapbox GL JS 2.15.0; Satellite Streets + Mapbox DEM). Diğer anahtarlara (Default, enginbaysal-oss.github.io,
  ArsaTakip-Android) dokunulmadı. Android uygulaması emlkcrm.com.tr'yi açtığı için çalışmalı; çalışmazsa harita kendiliğinden Esri'ye düşer mi kontrol et.
  SONRA: Mulkmatik-web karolarda (v4 satellite/DEM) sürekli 403 verdi (stil JSON 200); Engin "1" dedi → kısıt kaldırıldı (0 URL), yine 403.
  Engin onayıyla kodda artık **ArsaTakip-Android** anahtarı (eski, kısıtsız; karolar 200). GitHub push protection pk anahtarını "secret"
  sanıyor; yanlış alarm olarak izin verilir. index linki drone-cekim.html?v=20261216mapbox2.
  **ÖNEMLİ:** .github/workflows/publish.yml anahtarı GitHub secret MAPBOX_PUBLIC_TOKEN'dan alıp `const MAPBOX_PUBLIC_TOKEN="";`
  yer tutucusuna yazıyordu; yer tutucu yoksa yayını durduruyordu (16efd79 ve 8a7e2ea yayınları bu yüzden FAILED). Canlı sitede
  Esri görünmesinin asıl sebebi büyük ihtimalle secret'taki anahtarın emlkcrm.com.tr'de çalışmaması (github.io kısıtlı olabilir).
  publish.yml düzeltildi: kodda anahtar yazılıysa dokunmaz; boş yer tutucu varsa secret'ı yerleştirir; secret yoksa hata vermez.

## Drone videosu Android uygulamasında indirme/WhatsApp (24 Ara 2026)
- Bir müşteri (Android uygulaması, UA "; wv)"): "İndir" ve "WhatsApp'tan Gönder" → "Bağlantı açılamadı". Sebep: WebView blob: bağlantısını
  route() → ACTION_VIEW'a veriyor (açılamaz); navigator.share WebView'da yok.
- drone-last-video.js: androidApp() (Android UA + EmlakCRMAndroid ya da wv) ise video özel bucket **mulkmatik-drone-paylas** (<uid>/<createdAt>.mp4,
  150 MB, yalnız video, RLS sahibine; migration 20261224120000_drone_video_paylas.sql, 24 Ara 13:3x Engin onayıyla MCP ile çalıştırıldı) yüklenir,
  7 günlük imzalı bağlantı: İndir → bağlantı+&download= dış tarayıcıda (Chrome indirir); WhatsApp → wa.me/?text=bağlantı. 7 günden eski kendi
  videoları her yüklemede silinir. drone-cekim.html: uygulamada kayıt bitince otomatik blob indirme yapılmaz (iOS gibi önizleme açılır).
  Sahte fetch'li Playwright testiyle akış doğrulandı; gerçek cihazda denenmedi. index v=20261224app. Kalıcı dosya paylaşımı için Android sürümüne video paylaşım köprüsü gerekir.

## Drone video netliği (19 Ara 2026)
- Engin: "haritada netleştirme". Kayıt tarafı düzeltildi: MediaRecorder videoBitsPerSecond 12 Mbps (önce tarayıcı varsayılanı, düşük),
  mobil canvas kaydı en çok 1920 px (önce 1280) ve 30 fps (önce 20), masaüstü sekme kaydı 30 fps + ideal 1920×1080.
  whatsapp-mp4.js: uzun kenar 1920, bit hızı 3–10 Mbps (önce 1,5–6), codec avc1.4d0028 (Main 4.0) 1080p destekler. index v=20261219net.
  Uydu görüntüsünün kendi çözünürlüğü (Mapbox/Esri bölgeye göre) ve uçuş sırasında karoların geç yüklenmesi ayrı konu.
- Aynı akşam (Engin'in Manisa Çarşı ekran görüntüsü, Mapbox uydu yumuşak): haritada "🛰️ Uydu kaynağını değiştir" düğmesi (#uyduDegis, sol paneldeki "Kamerayı sıfırla"nın altında — .notice kutusu her zaman gizli olduğu için oraya konmaz; etiket o anki kaynağı gösterir)
  Mapbox ⇄ Esri arasında haritayı yeniden kurar (parsel korunur), tercih localStorage mulkmatik_drone_uydu; loadMapSdk tercih esri ise
  doğrudan MapLibre+Esri açar. Uçuş/kayıt sırasında değişmez; kayıtta düğme gizli. index v=20261219uydu2.
- Aynı gece (Engin, örnek görsel): parsel artık **boyanmıyor** (parcels-fill opacity 0); kenar fosforlu kırmızı neon: 3 katman
  parcels-glow-outer (geniş+bulanık), parcels-glow, parcels-border (#ff1e3c, renk özelliği varsa o) + açık pembe ince çekirdek parcels-core;
  kalınlıklar zoom 12→18 arası büyür. SVG önizlemeler fill none + drop-shadow. MapLibre headless testiyle görüldü. index v=20261219neon.
- Aynı gece: parsel etiketi iki satır "Ada X · Parsel Y" + m². m² önce dosyadaki tapu alanından (alan/Alan/tapuAlan/yuzolcum…, "1.250,50" biçimi
  okunur), yoksa sınırdan küresel alan hesabı "≈ N m²" (featureAreaM2; delikler düşülür). Ada/parsel yoksa yalnız m². index v=20261219m2.
- Engin: "ada parsel yok sadece m² yazıyor". parcelLabel artık çok anahtar (adaNo/Ada/ADA/ada_no…, parselNo/Parsel…) ve metin deseni
  ("1234 Ada 56 Parsel", "Ada No: 88 Parsel No: 9", sonda "1234/56") okur; parseKml Placemark name/description/ExtendedData'yı alır
  (önceden hepsi "KML parseli" idi). Panelde dosya düğmesinin altında Ada / Parsel kutuları (#etiketAda/#etiketParsel): dosyadan
  bulunanla dolar, elle yazılırsa etiket anında değişir (tek parselde hepsine, çoklu dosyada yalnız etiketsizlere). index v=20261219ada.
- Aynı gece: video yazı bandı (#droneSubtitle .droneTitleBox ve mobil canvas kaydındaki bant) saydam: soldan sağa %42→%8 koyu geçiş,
  bulanıklık/gölge kutusu yok, turkuaz sol çizgi kalır. Okunurluk yazıdaki koyu gölge + ince koyu kenarla (canvas: strokeText+shadow).
  Açık zemin üzerinde denendi, okunuyor. index v=20261219saydam.
- Engin: "ada parsel bilgisini parselin altına koyalım, içi görünmüyor". Harita sembol katmanı parcel-label-text artık visibility none;
  etiket HTML katmanı #etiketKatman (.parselEtiket, yarı saydam zemin + gölgeli yazı). map.on("render",etiketGuncelle) her karede
  parsel köşelerini project eder, etiketi ekrandaki en alt noktanın 10 px altına, yatayda ortaya koyar (dönerken parselin altında kalır).
  Mobil canvas kaydında etiketCiz aynı konuma çizer. Konum hesabı headless MapLibre'de doğrulandı. index v=20261219alt.
- Engin: "360 derece turunda kamera 45° olsun, daha geniş alan göstersin, aşağı inerken yine aynı açıya gelsin". flightCamera orbit:
  turun ilk %18'inde açı iniş açısından (approachTop, kaydırıcıya bağlı) 45°'ye kalkar ve zoom ORBIT_GENIS=0.6 kademe geri çekilir
  (~1,5 kat geniş alan), son %20'de ikisi de turdan önceki değere döner; final aşaması approachTop'tan kaydırıcı açısına iner
  (30° varsayılanda iniş 30°). Simülasyonla sıçramasız doğrulandı. index v=20261219tur45.
  23:26 Engin "daha geniş alanı tarasın": tur açısı ORBIT_ACI=55°, geri çekilme ORBIT_GENIS=1,0 kademe (~2 kat geniş). index v=20261219tur55.
  23:30 Engin "çok etkisi olmadı": ORBIT_GENIS=2,0 kademe (~4 kat geniş), ORBIT_ACI=60° (arazi engeli varsa terrainPitchCap düşürebilir). index v=20261219tur60.
  23:33 Engin "geri çekilmeden yapsın, tur sonrası süre uzuyor": ORBIT_GENIS=0 (zoom sabit, yükseklik değişmez), yalnız açı 60°. index v=20261219tur60b.
- 23:48 Engin "derinlik hissi artırılsın": DERINLIK arazi abartması Mapbox 0.5→1.2, MapLibre 1.0→1.4; derinlikEkle(): ayrı DEM kaynağı
  golge-dem + hillshade katmanı arazi-golge (parcels-fill altında, exaggeration 0.28), Mapbox setFog / MapLibre setSky ile uzak planda
  hafif sis + gökyüzü (hava perspektifi). MapLibre headless'ta stil hatasız. Odak düzeltmesi aynı queryTerrainElevation'ı kullandığı için
  abartmayla tutarlı kalır. index v=20261219derinlik.

## Drone videosuna arka plan müziği (31 Ara 2026)
- Engin: "drone videosuna müzik ve seslendirme". 1. adım müzik (seslendirme sonra; ücretli ses servisi + Supabase'de anahtar gerekir → ChatGPT/Engin onayı).
- Kullanıcı kendi cihazından müzik seçer (assets/drone-muzik.js, panelde #muzikKutu: Müzik seç / Dinle / Ses %10–100 / ✕). Dosya yalnız sayfa belleğinde;
  yüklenmez, kaydedilmez. Kayıt bitince whatsapp-mp4.js convert(blob,prog,{music}) müziği OfflineAudioContext'te video süresine göre çizer (kısa ise başa sarar,
  ~1,5 sn giriş / ~2,5 sn çıkış yumuşatma), AudioEncoder ile AAC (yoksa Opus) kodlayıp MP4'e ses izi ekler. Video kodlaması değişmedi.
  AAC Windows/Android Chrome'da var; Linux Chromium'da yok → Opus (WhatsApp'ın MP4+Opus'u oynatıp oynatmadığı doğrulanmadı). Ses kodlama yoksa video müziksiz
  çıkar ve kullanıcıya söylenir. Eski kayıtların "WhatsApp'tan Gönder" çevirisinde müzik yok.
- Engin'in telifsiz müzikleri: D:\video müzikleri (7 Pixabay: ticari kullanım serbest, ancak dosya tek başına dağıtılamaz → hazır liste yalnız abonelere açık
  özel klasörde olmalı, depoya KONMAZ; 2 FesliyanStudios: ticari kullanım bağış ister, kullanılmasın). Hazır liste 2. adım (Supabase klasörü, onay gerekir).
- 31 Ara 22:3x (Engin, Edge: "kaydı başlatınca müzik devreye girmiyor, senkron değil"): müzik artık kayıt başlarken (recorder.start) baştan, yumuşak girişle
  hoparlörden de çalar (MulkmatikDroneMuzik.basla), kayıt bitince kısılır (dur). Videoya ekleme yine MP4 çevriminde 0. saniyeden (kaydın başıyla aynı an);
  başarıda durum satırına "🎵 Müzik videoya eklendi." yazılır. v=20261231canli.
- Test: headless Chromium + Chrome'da 6 sn WebM + 3 sn müzik → MP4 h264 + opus 6,0 sn, giriş/çıkışta ses düşük, ortada tam. Gerçek kayıtla denenmedi. v=20261231muzik.

## Drone: WebGL kapalı uyarısı (31 Ara 2026)
- Engin: "haritalar değişmiyor, yer yazıları yok" (bilgisayar, Chrome). Kod bozuk değildi: Engin'in Chrome'unda WebGL kapalı (webgl/webgl2 null, mapboxgl.supported()
  false) → 3D harita (Mapbox/MapLibre) hiç açılmıyor, sayfa düz yerli önizlemeye düşüyor; orada kaynak değiştirme yok. Benim bilgisayar testimde (WebGL açık) her şey çalıştı.
- drone-cekim.html: webglVarMi() / webglUyarisi(): WebGL yoksa #uyduDegis "⚠️ 3D harita kapalı — nasıl açılır?" olur, altında turuncu #webglUyari kutusu
  (chrome://settings/system veya edge://settings/system → "Mümkün olduğunda grafik hızlandırmayı kullan" → Yeniden başlat; olmazsa sürücü/başka tarayıcı).
  Düğmeye basınca kutuya kaydırır. WebGL varsa hiçbir şey değişmez (Playwright --disable-3d-apis ile uyarı, normalde yok). Engin ayarı kendisi açmalı
  (chrome:// sayfaları Claude'a kapalı). index v=20261231webgl.

## Çekilen portföyler: kendi ilanlarım (12 Ara 2026)
- portfoy-rapor.html → "Kendi ilanlarımı otomatik Portföylerim'e ekle" (db.externalMine {auto,name}; ad varsayılanı db.advisor.name).
  Her çekimde danışmanı eşleşen yeni ilanlar eklenir (autoImported:true). Var olan ilanda YALNIZCA fiyat güncellenir
  ve acts'e "Fiyat güncellendi" notu düşülür; mülk sahibi/yetki vb. elle girilen alanlara asla dokunulmaz.
- Aynı gün düzeltmeler: kaynak bağlantısı externalSourceKey ile normalize (www, sondaki /, ?page=) → yayından kalkan ilanlar
  artık temizleniyor (önce 227 birikmişti; RE/MAX İlyada 3 = 144, liste 144). Portföylerim'e kopyalamada aynı ilan
  externalSameListing ile RE/MAX P numarasından tanınır (www farkıyla çift kayıt oluşuyordu). 12 Ara: Engin 6 portföyü bilerek sildi
  (3'ü yinelenen kopya, 3'ü yetkisi bitip yayından kalkan); geri getirilmeyecek, Portföylerim 16 ilan.
- **15 Ara (Engin: "isimleri ve fiyatları değişti, güncellemiyor"):** externalSyncMine yeniden yazıldı. Her çekimde, "otomatik ekle"
  kutusundan BAĞIMSIZ, Portföylerim'deki ilan çekilen ilanla bağlantıdan ya da RE/MAX P numarasından (listingUrl, başlık,
  importedFrom, sites linkleri; externalOwnMatches) tanınır; **başlık ve fiyat** değiştiyse güncellenir, acts'e "İlandan otomatik:
  Fiyat: … → … • Başlık: … → …" notu düşer (externalUpdateOwn). Önceden yalnız fiyat, yalnız kutu açıkken ve yalnız bağlantı
  eşleşince güncelleniyordu. Mülk sahibi/telefon/yetki dokunulmaz. Yeni ilan ekleme hâlâ kutu + danışman adı ister.
  DİKKAT: başlık değişince haftalık WhatsApp panelindeki PDF adı eşleşmesi (başlık slug'ı) yeni başlıkla yapılır; eski adlı PDF'ler eşleşmez.
  index v=20261215guncel.

- **31 Ara (Engin: "çektim, 22 gösteriyor, raporda Portföylerim 18; eksilenleri neden silmedi"):** externalSyncMine bilerek silmiyordu (yalnız çekilen
  liste temizlenir; Portföylerim'de mülk sahibi/rapor/geçmiş elle girilmiş). Artık tam ofis çekiminde (pruneSafe) RE/MAX P numarası olup listede bulunmayan
  portföyler durum satırının altında turuncu kutuda listelenir (#externalKalkanKutu: başlık, fiyat, sahip, rapor sayısı; hepsi işaretli). "İşaretlenenleri sil"
  → onay penceresi → silinir, kopyası emlakcrm_portfoy_silinenler_v1'e (reason yayindan-kalkti). Kendiliğinden silme YOK. P numarası olmayan (elle girilmiş,
  linksiz) portföyler hiç listelenmez. Kısmi/hatalı çekimde kontrol yapılmaz, mesajda söylenir. Ayrıca externalUpdateOwn boş listingUrl'yi ilan linkiyle doldurur
  (başlık güncellenince başlıktaki P no kaybolup ilan tanınmaz hâle geliyordu). Test (sahte veri): kısmi çekimde kutu yok; tamda 2 kalkan listelendi, 1'i
  işaret kaldırılıp 1'i silindi, çöp kopyası yazıldı. index v=20261231kalkan.

## Bekleyen işler
- **Android 1.3.3 (7):** 5 Ara 2026'da imzalandı (anahtar: emlakcrm-upload_1.jks, alias emlakcrm-upload — adı değişmez) ve
  kapalı teste (Alpha) yüklenip incelemeye gönderildi. Uygulama adı Mulkmatik, yeni simge.
- **Play kapalı test:** 8 Ara 22:30 kontrolü: 12 test kullanıcısı 12 gündür kesintisiz kayıtlı; 1.3.3 (7) 5 Ara 11:33'te
  onaylanıp test kullanıcılarına sunuldu; politika durumu "Sorun bulunmadı"; son 28 günde kilitlenme/ANR yok.
  10 Ara 10:00 kontrolü: "13 gündür kayıtlı", düğme henüz kapalı → 14 gün **11 Aralık**'ta doluyor.
  **11 Ara 10:00:** üç koşulun üçü de tamam, "Üretime başvur" düğmesi AÇIK. Engin onayıyla **11 Ara 10:18'de üretim erişimi başvurusu gönderildi** (cevaplar: testçiler RE/MAX ofis + aile/arkadaş, kolay, beklenen yükleme 0-10 bin). İnceleme genelde ≤7 gün; sonuç hesap sahibine e-postayla gelir. Onaylanınca üretim sürümü yayınlanacak.
  11 Ara 10:00 için hatırlatma kuruldu; başvuru Engin onayı olmadan gönderilmez.
- **Google Play üretim (13 Ara 2026):** 1.3.3 (7) Türkiye için 12 Ara 10:4x'te incelemeye gönderildi, **13 Ara'da onaylanıp
  yayına girdi** (yönetilen yayınlama kapalı). Mağaza: play.google.com/store/apps/details?id=tr.emlakcrm.mobile.
  Paket adı tr.emlakcrm.mobile kalıcı. 13 Ara akşamı: mağaza açıklamasındaki destek/link adresleri mulkmatik.com +
  destek@mulkmatik.com yapıldı ve incelemeye gönderildi; geliştirici adı EmlakCRM → önce yanlışlıkla "Mülkmatik" (onaylandı), aynı gece **Mulkmatik** (ü'süz) yapıldı, Google incelemesinde;
  marka her yerde **Mulkmatik** yazılır, "Mülkmatik" YAZMA. Üretim sürüm notunda "Mülkmatik'in ilk sürümü" kaldı (yeni sürümde düzelt);
  geliştirici e-postası destek@mulkmatik.com (doğrulandı). mulkmatik.com → emlkcrm.com.tr'ye yönleniyor.
- **Test ekibine teşekkür duyurusu (13 Ara 2026):** emlakcrm_announcements id 79e0fda5…, audience selected (14 test
  kullanıcısı, trial_extensions'tan), 31 Ara 23:59 TR'de biter. İçerik: test bitti/teşekkür, ücretsiz kullanım 20 Ara 23:59,
  istemeyen uygulamayı silebilir / hesap-silme.html. Aynı akşam fiyat/link çıkarıldı ("abonelik bilgisi için destek@ ya da bana yazın"):
  **DİKKAT – Android PLAY_JS** (MainActivity) Play ödeme kuralı için "12 ay" + "750/500 TL" geçen <p>/<li>'leri ve abonelik-satin-al /
  shopier linklerini gizler → duyuru metnine fiyat/satın alma linki yazma, uygulamada metin tamamen boş görünür.
- **14 Ara: "✓ Okudum" düğmesi** "Okundu bilgisi kaydedilemedi" veriyordu (Engin, duyuru 79e0fda5…). Veritabanına erişim yoktu,
  kök neden doğrulanmadı (şüphe: emlakcrm_announcement_reads INSERT RLS'i "selected" kitlede yalnız seçilen kullanıcılara izin veriyor
  ya da sayfa uzun açık kalınca jeton eskiyor). index.html: tıklamada oturum yenilenir, sunucu kaydı başarısız olsa da duyuru cihazda
  okundu sayılır (localStorage mulkmatik_duyuru_okundu_v1__<uid>), hata konsola durum koduyla yazılır. RLS'i SQL editörde kontrol et.
- 13 Ara: eski iki duyuru (lansman cc9a2a9b…, PDF Arşivim 4d9a9baa…) Engin isteğiyle **kalıcı silindi**. Yayında yalnız 79e0fda5… var.
- **Bekleyen:** Google Play'i müjdeleyen Instagram videosu (Metricool'da yok; dosya Engin'den bekleniyor ya da yeniden hazırlanacak).
- İlk gerçek ödemede sözleşme e-postasının Mulkmatik adıyla gittiğini kontrol et.

## Eşleştirme: çekilen portföy listesi dahil (11 Ara 2026)
- Şikâyet: bir üyenin alıcı kaydı (Satılık Tarla, Manisa/Sancaklı) için eşleşme çıkmadı.
- Sebep: eşleştirme yalnız kendi portföyleri + ofis paylaşımlarını tarıyordu. Kullanıcının kendi tek portföyü Daire/7,5 M;
  ofis üyeliği yok. Portföy Yönetimi'nde çektiği 146 kayıtlık RE/MAX İlyada 3 listesi (emlakcrm_external_portfolios_v1)
  eşleştirmeye hiç girmiyordu; listede uygun tarla vardı (Sancaklıçeşmebaşı, 2,95 M).
- Çözüm (index.html loadMatchPortfolios): çekilen liste de kaynak; URL ile tekilleştirme; kartta "🌐 Çekilen portföy listesi"
  ve danışman adı. Konum puanı artık eşleşen terim oranıyla (Sancaklı tutan, yalnız Manisa tutandan üstte).
- **15 Ara düzeltme (Engin: "alakasız mahalleleri de getirdi"):** konum filtresi il/ilçe/mahalleden HERHANGİ birini yeterli
  sayıyordu; çekilen 146 kayıt girince ili Manisa olan her ilan çıkıyordu. Artık kademeli (findClientMatches + matchPlaceText/
  matchPlaceList): mahalle yazıldıysa mahallelerden biri şart (virgül/"ve" ile birden çok yazılabilir; "Mah./Mahallesi" yok sayılır;
  kelime başı önek → Sancaklı, Sancaklıçeşmebaşı'nı bulur). İlan konumunda il var ama müşterinin ilçesi yoksa elenir (başka ilçedeki
  aynı adlı mahalle). Mahalle yoksa ilçe şart, yalnız il varsa il şart. Konum boşsa eskisi gibi konum filtresi yok.


## Portföy Fiyat Analizi (12.12.2026)
- `portfoy-analiz.html`: yalnızca süper yönetici. Veri `public.emlakcrm_portfoy_analiz` (id `guncel`, `data` jsonb) tablosundan okunur; RLS yalnızca `emlakcrm_super_admins` üyelerine SELECT verir, yazma yalnızca SQL editörü/servis rolüyle (migration `20261212120000_portfoy_analiz.sql`).
- Veri, Engin Bey'in haftalık Claude kontrolü tarafından Supabase SQL editöründen `insert ... on conflict (id) do update` ile yazılır.
  **20 Ara tespit:** "↻ Yenile" yalnız tabloyu yeniden okur. Haftalık görev "Haftalık portföy fiyat takibi" (trig_0195hrQQxAQ2Py4zcq6kg9ZQ)
  talimatında `guncel` satırına yazma adımı YOK (Docs + pano günceller) → satır 12 Ara'da kaldı (14 Ara çalışması yazmadı).
  Engin isteğiyle görev **pazar 08:59 (TR)**'ye alındı (ilk 27 Ara). Engin onayıyla (21:12) talimata **8c** eklendi: analiz sonunda `guncel` satırını Chrome'daki Supabase SQL editöründen yazar
  (danisman korunur; portfoy[].rapor{ozet,piyasa,oneri_gerekce,sonuc,emsaller[]} dahil, sayılar number). 20 Ara 21:13 elle bir kez çalıştırıldı. Analiz verisi (fiyatlar, teklifler) bu depoya ASLA eklenmez; depo herkese açıktır.
- Ana sayfadaki `crmPortfoyAnalizLink` kutucuğu `crmAdminPanelLink` ile aynı koşulda (role === "super_admin") görünür.
  13 Ara düzeltme: rol kontrolü yalnız Hesabım açılınca çalıştığı için kutucuk ana sayfada görünmüyordu. Artık
  `crmCheckEntitlement` kutucuğu ayarlıyor ve ana sayfa oturum lambası (`crmRefreshHomeSessionLamp`, pageshow) onu çağırıyor.
- "Mülk sahibi raporu" tarayıcı yazdırma (PDF olarak kaydet) ile alınır; iç notlar ve uyarılar rapora girmez.
- İlerleme raporu (`portfoy-rapor.html`): süper yönetici için "📈 Piyasa ve fiyat analizi" kutusu. Portföyün ilan linki/başlığındaki RE/MAX numarası (P########) `emlakcrm_portfoy_analiz` verisiyle eşleşirse işaretlenip rapora "PİYASA VE FİYAT DEĞERLENDİRMESİ" bölümü eklenir; anlık görüntü rapor kaydına (`r.market`) yazılır, iç notlar (`not`, `emsal`, `link`) alınmaz. Diğer kullanıcılarda RLS boş döndüğü için kutu hiç görünmez.
- 12 Ara (akşam): "Haftalık fiyat analizini bu rapora ekle" işaretlenince analizin yorumu (özet, emsal cümlesi, piyasa, gerekçe,
  fiyat önerisi/teklif aralığı, sonuç) "Genel değerlendirme" kutusuna düzenlenebilir metin olarak eklenir (15 Ara'dan beri "Gelecek hafta planı" yok, Sonuç ile biter).
  Rapor kaydında market.merged=true → PİYASA bölümünde yalnız sayısal kutular/emsal tablosu/yöntem notu kalır, cümleler Genel
  Değerlendirme'de (danışmanın düzenlediği hâliyle). Eski raporlar (merged yok) eskisi gibi gösterilir.
  Teklif (fiyat önerisi) ayrı paragraf değil, "Sonuç:" cümlesinin sonuna eklenir: fiyat bandın üstündeyse "…'den X – Y aralığına
  çekilmesidir", altındaysa "yükseltilmesidir", içindeyse "korunmasını öneriyoruz" + beklenen satış aralığı (alt×0,90 – üst×0,95).

## İlan istatistikleri → İlerleme raporu (13 Ara 2026, yalnız süper yönetici)
- Veri: `emlakcrm_portfoy_analiz` id=`ilan_istatistik` (RLS: yalnız süper yönetici okur). Biçim:
  {tarih, kaynaklar:{"sahibinden.com"|"hepsiemlak.com"|"remax.com":{tarih, not?, ilanlar:[{no, portfoy(P########), baslik, fiyat, v, f, mesaj,...}]}}}.
- Kaynaklar (Engin Bey'in Chrome oturumu, yalnız okuma): sahibinden Ofisim `ofisim.sahibinden.com/ilanlarim` (görüntülenme, favori, mesaj, alarm);
  Hepsiemlak `hesabim.hepsiemlak.com/portfoy/hepsiemlak?pageType=ACTIVE` (görüntülenme, arama, favori, mesaj, WhatsApp; 24 saat gecikmeli);
  RE/MAX `myremax.remax.com.tr/tr-TR/Property` (yalnız görüntülenme, favori yok → f:null).
- portfoy-rapor.html: `ilanIstatFor(p)` portföyü RE/MAX P numarası veya site ilan numarasıyla eşleştirir; `drawStats` sarmalandı,
  İlan Takibi inputları boşsa ya da önceki raporla aynıysa otomatik dolar (elle girilene dokunmaz), taslağa kaydedilir.
  "📥 Sitelerden güncel sayıları doldur" düğmesi zorla doldurur. İlk kayıt 13.12.2026: 16/16 portföy eşleşti.
- Haftalık görev trig_01RoHrZbY1BgTbLEykjBpYhj: Pazartesi 08:47 (İstanbul), bilgisayar + Chrome açık olmalı, sonuçta push bildirimi.
  14 Ara (ilk çalışma): sahibinden 17, Hepsiemlak 13 yazıldı; MyREMAX oturumu kapalıydı. RE/MAX 16 ilan 15 Ara'da elle eklendi (tarih 2026-12-15).
- Diğer kullanıcılar için otomatik değil (her danışmanın kendi oturumu gerekir; ileride Chrome eklentisi düşünülebilir).
- 20 Ara (f2a1d03): bazı bilgisayarlarda eklenti çalışmadığı için rapordaki otomatik doldurma + eklenti kutusu/şeridi kaldırıldı, sayılar elle.
  **27 Ara (Engin: "rapor yazarken sadece bana özel ilanları güncelleme"):** assets/ilan-guncelle-ben.js (portfoy-rapor.html sonunda).
  Yalnız emlakcrm_entitlement_status role=super_admin ise "İlan takibini kaydet"in yanında mor "🔄 İlanları güncelle" + "🔒 Yalnız size açık ·
  Son okuma: …". Basınca iki satırı yeniden okur (portfoy_analiz id=ilan_istatistik + kendi emlakcrm_ilan_istatistik; aynı sitede yeni tarih
  kazanır) ve açık portföyün İlan Takibi kutularına yazar (RE/MAX P no / site ilan no / tek açık başlık+fiyat adayı), taslağa kaydeder.
  Otomatik doldurma ve eklenti köprüsü YOK. Yeni tablo/veri yok; iki tablo RLS açık (authenticated: kendi satırı / süper yönetici).
  Geri alma: script etiketini kaldır. Playwright (sahte Supabase): süper yönetici dolduruyor, abone düğmeyi görmüyor. index v=20261227ilan.
  27 Ara 10:2x Engin: "eksik/güncel değil" → satır 21 Ara'daydı ve 5 yeni portföy (sonradan eklenen ilanlar) listede yoktu. Claude Engin'in Chrome'undan
  üç paneli okuyup id=ilan_istatistik'i **2026-12-27** tarihiyle yazdı (sahibinden 17, Hepsiemlak 14, MyREMAX 17; hepsi P no'lu). 17/17 portföy eşleşti;
  Hepsiemlak'ta 3 ilan yayında değil. Düğme verisi ancak okuma kadar güncel: haftalık görev (Pazartesi 08:47) dışında güncel sayı için elle okuma gerekir.
  10:4x Engin: "güncelle dediğimde okusun" → düğme artık eklenti (1.0.5) açıksa köprüyle "simdi-oku" (bağlı değilse rpc baglan + "bagla", o da
  okumayı başlatır), 3 sn'de bir durum, en çok 12 dk; bitince iki satırı yeniden yükleyip doldurur, altta site site sonuç (✓ / giriş yapın / okunamadı).
  Eklenti yoksa kayıtlı son sayılar + "eklenti açık olmalı" notu. Aynı gün iki okuma varsa eklentininki kazanır; eklenti RE/MAX no bilmediği için
  önceki okumalardaki "site|ilan no → P no" eşleşmesi (eslesme) kullanılır. Engin'in bilgisayarında klasör İndirilenler\mulkmatik-ilan-takibi\
  mulkmatik-ilan-takibi = depodaki 1.0.5 (md5 aynı); 27 Ara'da Chrome'da yüklü değildi, Engin chrome://extensions'tan yükleyecek. index v=20261227canli.
  10:4x Engin yükledi, ilk canlı deneme: MyREMAX 17 ✓; sahibinden ve Hepsiemlak önce "yayında ilan yok" (bosDesen sayfa yüklenirken "(0)"a
  eşleşiyordu → uzaktan ayarda bosDesen "" yapıldı), sonra "kart: 0" (480x360 pencerede dar ekran düzeni sanısı). **Eklenti 1.0.6:** okuma penceresi
  varsayılan 1100x800 (uzaktan ayar "pencere":"GENxYUK"), "ilan yok" ancak desen ~4 sn kesintisiz görünürse. e2e geçti, zip yenilendi; Engin'in
  klasörüne background.js+manifest.json yazıldı (device_commit_files), Chrome'da ↻ Engin'de.
  10:5x Engin ↻ yaptı (1.0.6): düğmeyle canlı okuma ~40 sn'de sahibinden 17 ✓, Hepsiemlak 14 ✓, MyREMAX 17 ✓, boş görüntülenme 0; sayılar elle okumayla aynı.
  11:0x Engin: "her portföyde pencereler açılıyor" → son başarılı okuma (üç site ok/bos) 30 dk'dan yeniyse düğme pencere açmadan kayıtlı sayılarla
  doldurur (bilgi satırında "Siteler HH:MM'de okundu…"); yanındaki "↻ yeniden oku" her zaman siteleri okutur. Bir site hata/giriş verdiyse yine okur. v=20261227taze.
- 13 Ara: rapor önizlemesine "✕ Raporu kapat" (üst düğme satırında `paperCloseTop`, raporun altında `paperCloseBar`); #paper hidden
  değişince MutationObserver ile görünürlük eşlenir. Kapatınca shown/shownPortfolioId sıfırlanır, editöre kaydırılır. index linki v=20261213kapat.
- 13 Ara: kartın altında açılan işlem alanı (pWorkspace: Rapor/Geçmiş/Düzenle) için `collapseWorkspace()`: üstte "✕ Kapat"
  (#workspaceClose); alan açıkken kartın İŞLEMLER & PAYLAŞIM çekmecesi açık çizilir, çekmece kapatılınca alan da kapanır
  (toggle olayı, capture). index linki v=20261213kapat2.
- 13 Ara: portföy kartları sırayla mavi (#2477ac) / kırmızı (#c41e2c): çerçeve, sol kalın kenar, İŞLEMLER çekmecesi ve açık işlem
  alanının zemini aynı renkte (CSS değişkenleri --pc/--pc2/--pcd/--pcbg, yalnız @media screen; seçici
  `#portfolioCards>article.pCard[data-portfolio-card]`, eski !important kuralları yüzünden yüksek öncelik gerekli).
  İşlem alanının üstündeki şeritte "📌 <portföy adı>" + "✕ Kapat" (#workspaceTitle). index linki v=20261213renk3.
- 13 Ara (00:59 TR, 43f31b7): teklif-mektubu.html başlığı EMLAKCRM → MULKMATİK.
- 15 Ara: rapordaki GENEL DEĞERLENDİRME bloğu (.reportEval) turkuaz zeminden düz beyaza alındı (diğer bloklar gibi, kenar #d0dfed);
  metin (#rEval) koyu lacivert #0b3a66. Engin: "düz beyaz olsun, yazı koyu/farklı renk olabilir". index linki v=20261215beyaz.
  Aynı gün: başlık kırmızı (#c41e2c); `evalVurgu()` (head) metni kaçışlayıp satır başı etiketleri ("Sonuç:", "Gelecek hafta planı:",
  "Özet:" gibi ≤40 karakter + ":") ve TL tutarlarını/aralıklarını `.evHl` kırmızı kalın yapar ($("rEval").innerHTML). index v=20261215kirmizi.
  Aynı akşam (Engin: "gelecek hafta planı olmasın, sonuç ile bitsin"): mkMergedText artık "Gelecek hafta planı:" eklemez;
  kullanıcının önceden yazdığı metin üstte, analiz metni altta, Sonuç ile biter. İşaret kaldırılınca eklenen metin
  (ev.dataset.mkAdded) silinir. Etiket "Genel değerlendirme". Eski raporlarda sonda boş kalan "Gelecek hafta planı: -" gösterilmez
  (evalVurgu). MK_PLAN_HEAD yalnız eski taslakları tanımak için duruyor. index v=20261215sonuc.

## İlerleme raporu imza alanı (16 Ara 2026)
- Engin: raporun altında sağ alt köşede Danışman Ad Soyad / Ofis / Cep telefonu + ofis logosu. .reportFooter artık sağa yaslı:
  #rAdvisor (advName + iki advLine, telefon "📞") + img#rLogo (beyaz zeminli kutu). Bilgiler Danışman sekmesinden; yeni "Ofis logosu"
  alanı (#cLogo) resmi en çok 480 px PNG data URL'e küçültüp db.advisor.logo'ya yazar (cihazda + portföy bulut yedeğinde), "Logoyu kaldır".
  saveC artık db.advisor'ı birleştirerek kaydeder (logo silinmez). Logo da bilgi de yoksa alt bant gizli. index v=20261216imza.

## İlerleme raporu PDF sayfa bölünmesi (21 Ara 2026)
- Engin'in PDF'i (Akhisar Musaca villa): "Nasıl hesaplandı" notu sayfa sonunda satır ortasından ikiye bölünmüş; piyasa kutuları
  (mkBoxes/mkStats) biçimsiz düz yazı çıkmış. İki sebep: (1) saveProgressReportPdf gizli iframe'e yalnız `head style` kopyalıyordu;
  .mkBoxes vb. stiller body içindeki <style>'da → PDF'te yoktu, sayfa uzuyordu. Artık tüm `style:not(#emlakcrm-access-pending)` + link
  kopyalanır. (2) html2pdf görüntüyü A4'e dilimliyor; pagebreak.avoid yalnız 4 seçiciydi. Eklendi: h3, p, .evPara, .mkBoxes, .mkStats,
  .mkHl, .mkNote, tr, .reportDelta, #rOwner, #rActSummary, .hint, .mkBox. evalVurgu artık boş satırla ayrılan paragrafları
  <div class="evPara"> içine koyar (Genel değerlendirme paragraf paragraf bütün kalır). Yerelde html2pdf 0.10.1 ile denendi.
  Eski PDF'ler kendiliğinden düzelmez; yeniden "PDF" alınmalı. index v=20261221sayfa.

## Portföy konumu ve yol tarifi (21 Ara 2026)
- Engin: "portföylerime konum gösterme ve konuma gitme özelliği". Ayrı dosya **assets/portfoy-konum.js** (portfoy-rapor.html sonunda,
  weekly-reports.js'den sonra; ana betiğin db/current/save/drawCards global'lerini kullanır).
- Veri: p.geo={lat,lng,updatedAt} (portföy kaydında; cihaz + portföy bulut yedeği). Ofis paylaşımı zaten kapalı.
- Form: yeni portföy (#nGeo, "Konum" altında) ve Düzenle (#eGeo) alanı: Google Haritalar uzun linki (!3d..!4d.., @lat,lng, q=) ya da
  "38.61, 27.43" yapıştırılır; "📡 Bulunduğum yer" (geolocation), "🔎 Haritada bul" (konum yazısıyla Google Haritalar), önizleme iframe.
  maps.app.goo.gl kısa linki tarayıcıda çözülemez → kullanıcıya koordinat kopyalaması söylenir. Kayıt asıl kaydetme işleyicisinden sonra.
- Kart: "🗺️ Konumu göster" (kart içinde Google embed haritası, uydu) + "🧭 Yol tarifi" (google.com/maps/dir, telefonda Haritalar uygulaması).
  Koordinat yoksa konum yazısıyla yaklaşık ("yaklaşık" notu); hiç konum yoksa "Düzenle'den ekleyin". Yazdırmada gizli.
- Kartlar #portfolioCards MutationObserver ile her çizimde işlenir. Playwright (sahte oturum) ile denendi. 
- Aynı akşam (Engin: "iPhone kullanıcıları için Apple harita açılsın"): iOS (iPhone/iPad UA, iPadOS MacIntel+dokunmatik, html.ios-app)
  algılanınca Yol tarifi → maps.apple.com/?dirflg=d&daddr=…, "Apple Haritalar'da aç" (ll+q), yanında "Google ile yol tarifi" yedeği;
  "Haritada bul" Apple Haritalar'ı açar. Kart içi önizleme Google embed kalır (Apple'ın anahtarsız gömme haritası yok).
  parseGeo Apple linklerini de okur (ll, sll, coordinate). iPhone UA ile Playwright'ta denendi.
- 21:55 Engin: "konum yok, mahalleyi gösteriyor, amaç konuma gitmek". RE/MAX ilan sayfası schema.org GeoCoordinates (latitude/longitude)
  taşıyor (P12043203'te doğrulandı). portfoy-konum.js: sayfa açılınca (2,5 sn sonra) koordinatı olmayan ve P numarası olan
  (listingUrl/başlık/importedFrom/sites) portföyler için remaxFetchWithFallback (Cloudflare proxy → emlakcrm-remax-bridge) ile ilan
  sayfası okunur → p.geo {source:"remax"}. Bulunamazsa p.geoTried; 24 saat tekrar denenmez. Kartta "RE/MAX ilanındaki konum" notu.
  Elle girilen konum hiç ezilmez. window.MulkmatikPortfoyKonumDoldur() elle tetikler. index v=20261221remaxgeo.

## TapuMatik PDF tek sayfa (17 Ara 2026)
- Engin: "PDF oluştur dediğimizde bilgiler bölünüyor, bir sayfada toplansın". İki kopya var: tapumatik.html VE index.html içindeki
  `const tapuDocument="..."` (antetli, uygulama içi ekran "tapu"; JSON dizgesi, "<" → \u003c). İkisine de aynı değişiklik:
  @page A4 10 mm; @media print + html.tmPrint sıkı düzen (küçük boşluk/yazı, panel break-inside:avoid, ayar düğmeleri gizli, beyaz zemin).
  tmFit(): yazdırmadan önce html.tmPrint ekler, main'i 718 px genişlikte ölçer, 1030 px'i aşarsa main.style.zoom (en az 0,5);
  beforeprint + düğmeler çağırır, afterprint tmUnfit. Test (Playwright PDF): satış hesabı, ayarlar açık, yatırım analizi → hepsi 1 sayfa.
  Aynı gün düzeltme ("yine sarktı"): antet (#letterhead.hasProfile) yalnız baskıda görünüyordu, ölçüme girmiyordu → html.tmPrint de
  anteti gösterir, #profilePanel gizler, sonuç kutuları 3 sütun; hedef yükseklik 980 px (pay bırakıldı).
  **26 Ara (Engin):** PDF'te sıra: antet → Hesaplanan tutarlar (+Masraf Dökümü) → Eksik tapu bedeli/ceza → notlar. Giriş paneli
  "Satış ve masraf bilgileri" (section:has(#price)) PDF'te GİZLİ. html.tmPrint ve @media print'te main flex sütun + order
  (#letterhead=0, section:has(#sellerNet)=1, #riskPanel=3, diğerleri 4); ekrandaki sıra değişmedi. İki kopyada aynı CSS; Playwright PDF 1 sayfa.
  (İlk gönderim 26 Ara 04:0x depo geçmişi yeniden yazıldığı için reddedilmişti; 16:3x güncel main üzerine yeniden uygulandı.)
  Sonradan biri değişirse diğerini de güncelle (/tmp'deki yama betiği kalıcı değil: dizgeyi JSON.parse → düzenle → JSON.stringify + < kaçışı).

## iPhone (iOS) — TestFlight (17 Ara 2026)
- Apple Developer Program bireysel, Team ID H5RJ767DR5, yenileme 17 Ara 2027 (otomatik yenileme açık, 1.029 TL/yıl).
- App Store Connect uygulaması "Mulkmatik" (app id 6848297538, bundle com.mulkmatik.ios), 1.0 "Prepare for Submission".
- Kod: dal feature/ios-prototype-20261214 (ios-prototype/, SwiftUI: SFSafariViewController ile mulkmatik.com + PDF önizleme + kira getirisi).
  Yükleme: main'deki .github/workflows/mulkmatik-testflight-upload.yml (elle; macos-26; xcodegen; scripts/mulkmatik-testflight.sh upload).
  Gizli ASC_KEY_P8 = API anahtarı; 17 Ara'da anahtar kimliği girdi oldu, varsayılan **N3ZYSBZ8BL** ("Mulkmatik TestFlight Admin").
  43C5N6D3M3 (Developer) kimliğiyle "Auth error" verdi → gizli dosya Admin anahtarına değiştirilmiş olmalı.
- project.yml: INFOPLIST_KEY_ITSAppUsesNonExemptEncryption: NO (17 Ara) → şifreleme sorusu çıkmaz. Build 10'a elle "None" cevabı verildi.
- TestFlight: iç grup "Mulkmatik İç Test" (otomatik dağıtım açık), test kullanıcısı engin.baysal@remax-ilyada.com. Build 10 ve 13 yüklü.
- **17 Ara akşam, Build 14 (ceeaece, dal feature/ios-prototype-20261214):** uygulama yeniden yazıldı — tek ekran WKWebView,
  açılış https://emlkcrm.com.tr/index.html?apk=ios-app-v1 (panel, tanıtım değil). Belge başı betiği navigator.standalone=true
  ("Ana Ekrana Ekle" kutusu ve tanıtım yönlendirmesi çıkmaz), html.play-app.ios-app, window.print → UIPrintInteractionController
  (iframe'den gelirse HTML ayrı görünümde yazdırılır), window.EmlakCRMAndroid shim (savePdf/sharePdf → paylaşım menüsü, printDocument).
  Sayfa sonu betiği Android PLAY_JS kuralları (abonelik/shopier linkleri, [data-satis], 750/500/1.000 TL + 12 ay/Yıllık p/li gizli).
  Satın alma sayfaları (abonelik-satin-al, odeme-sonucu, shopier/iyzico) engellenir: "Abonelik işlemleri bu uygulamada yapılmaz."
  Dış bağlantılar Safari/uygulamada açılır; tel/mailto/whatsapp sistemde. alert/confirm/prompt yerel; WKDownload → paylaşım menüsü;
  aşağı çekip yenile; çevrimdışı sayfası. Kamera/mikrofon/fotoğraf/konum izin metinleri project.yml'de; yalnız dikey.
  Simülatör iş akışı (mulkmatik-ios.yml) test + ekran görüntüsü artefaktı (ios-ekran; bu ortamdan indirilemiyor). UI test geçti.
  Not: macos-26 kuyruğu bazen 15 dk'da runner bulamadan iptal oluyor → yeniden çalıştır.
- **Build 15 (fde7bb4):** sayfa ekran altına kadar (contentInsetAdjustment automatic), #widgetSettings (Lively) gizli.
  **Build 16 (e614888):** iframe'den gelen yazdırma (TapuMatik) → gizli WKWebView (760 px, tmPrint, zoom sıfır) → createPDF →
  fitOnA4 ile 10 mm kenarlı tek A4 PDF → paylaşım menüsü (ölçek <%50 ise iOS yazdırma menüsü). Baskıdan sonra 'afterprint'
  gönderilir (sayfa tmPrint'ten çıkar). #crmRememberMe uygulamada varsayılan işaretli (Engin: "çıkınca hatırlamadı").
  Engin 17 Ara Build 14'ü denedi: giriş, müşteriler, portföyler sorunsuz; satış yazıları gizli.
- **18 Ara gece, App Store hazırlığı (gönderilmedi):** App Information (ad "Mulkmatik: Emlakçı CRM & Tapu", Business/Productivity, 4+),
  1.0 metinleri, App Privacy (yayınlandı: 6 veri türü, kimliğe bağlı, izleme yok), Content Rights "Yes", Build **16** seçildi,
  fiyat Ücretsiz, satış yalnız **Türkiye**. Ekran görüntüleri 5 adet 1206×2622 (iPhone Dynamic Island orta boy; tüm boylara ölçeklenir),
  örnek verili; /home/claude/shots/shot.cjs ile yerelde Playwright + sahte oturum/abonelik yanıtıyla üretildi (gerçek müşteri verisi yok).
  İnceleme hesabı: **engin.baysal+apple@remax-ilyada.com** (uid 806b0f44…, ad "Apple İnceleme"), Engin onayıyla açıldı, doğrulandı;
  5 örnek müşteri, 4 ajanda, 3 örnek portföy buluta yedeklendi. **Deneme süresi uzatılmadı** (Engin: "aç ama uzatma") → normal 7 gün,
  ~25 Ara'da bitecekti. **22 Ara 09:06 Engin onayıyla emlakcrm_trial_extensions'a 15 Oca 2027 23:59 TR (2027-01-15 20:59:59+00) yazıldı.** 22 Ara itibarıyla Apple'dan yalnız 'Thank You for Submitting' e-postası var (incelemeye başlandı/karar e-postası yok); App Store Connect oturumu kapalıydı. App Review notlarına "Ayarlar > Buluttan Geri Yükle" talimatı eklendi.
  Şifreyi Engin girdi (doğrulandı). **18 Ara 00:43 TR Engin onayıyla incelemeye gönderildi** (Build 16, otomatik yayın; Apple ≤48 saat, sonuç e-postayla).
- **24 Ara 10:00 kontrol:** hâlâ WAITING_FOR_REVIEW (karar yok).
- **27 Ara 11:26 TR RED (1.0 Build 16):** 2.3.10 (açıklamada Android geçiyor), 3.1.1 (açıklamada "Destek: destek@…" + uygulamada dış satın almaya
  götüren yollar), 3.1.1 (işletmeler için hesap oluşturma). Engin kararı: **iPhone'da yalnız giriş** (Apple içi satın alma yok). assets/ios-uygulama.js
  (index, auth, tanıtım/iletişim/sözleşme sayfaları başında; yalnız html.ios-app ya da ?apk=ios-app): kayıt sekmesi/alanları, deneme kartları,
  abonelik satırları, duyurular, abonelik/iletişim/sözleşme/mailto bağlantıları gizli; o sayfalar panele döner; metinler "Giriş"e çevrilir.
  abonelik-gecis.js iOS'ta: "Kullanım süresi sona erdi … Kayıtlarınız silinmedi" (e-posta/yönlendirme yok). Web ve Android değişmedi.
  iPhone görünümüyle Playwright: kayıt/abonelik/destek/fiyat/Android kelimesi 0. Yeni build gerekmedi (içerik siteden geliyor).
  App Store metinleri (Engin onayı): açıklamadan Android ve "Destek: destek@…" çıktı; Support URL → mulkmatik.com/destek.html (yeni, satış bilgisi yok);
  Marketing URL boş (tanıtım sayfası fiyat içeriyordu); App Review notu "sign-in only, hesaplar uygulama dışında verilir". **27 Ara 12:53 TR**
  Apple'a yanıt yazıldı + aynı Build 16 "Resubmit to App Review" → WAITING_FOR_REVIEW. Uygulama içi satış yok; satış yalnız sitede.
- **28 Ara (Engin onayı):** inceleme beklerken bir açık kapatıldı: destek.html ve uygulamadan açılan gizlilik, KVKK ve hesap silme sayfalarından satış,
  tanıtım, sözleşme ve iletişim sayfalarına giden bağlantılar kaldırıldı (Shopier'in ödeme kuruluşu olduğu bilgisi metinlerde duruyor). Hesap silmedeki
  giriş bağlantısı auth.html?apk=ios-app (yalnız giriş). **Bu sayfalara satış/tanıtım bağlantısı ekleme.** Başvuru geri çekilmedi, yeni build yok.
- **23 Ara 18:1x kontrol:** iş akışı mulkmatik-appstore-durum.yml (yalnız okuma, ASC API) → 1.0 ve başvuru 341acc68… hâlâ **WAITING_FOR_REVIEW** (gönderim 17 Ara 21:42Z); red/karar yok. Durumu yeniden görmek için bu iş akışını çalıştır (gh api …/dispatches -f ref=main).
- 18 Ara: assets/lansman-duyuru.js artık uygulama içinde (window.EmlakCRMAndroid, ?apk=, html.play-app) fiyat şeridini göstermez
  (iOS 3.1.1 / Play ödeme kuralı); v=20261218uygulama.
- 18 Ara: Instagram Reel "Çok yakında App Store'da" (15 sn; kaynak /home/claude/film/film.py, dosya assets/instagram/cok-yakinda-app-store.mp4 + -kapak.jpg),
  Metricool'da **18 Ara 10:00 TR** planlandı (post 473792432). Apple logosu/rozeti kullanılmadı (yayından önce izin yok).
- 18 Ara 12:3x: TestFlight dış grup **"Mulkmatik Dis Test"** açıldı (Engin isteği), iki dış test kullanıcısı (adresler App Store Connect'te);
  Build 16 eklendi, beta incelemesine gönderildi ("Waiting for Review"; Sign-in required kapalı — uygulamada ücretsiz hesap açılabiliyor).
  Onaylanınca TestFlight daveti kullanıcıya otomatik e-postayla gider.
  **18 Ara 18:5x Engin isteğiyle iki test kullanıcısı uygulamadan çıkarıldı** (davet iptal; iş akışı mulkmatik-testflight-tester-sil.yml,
  ASC API, HTTP 204). Grup boş kaldı; Build 16 beta incelemesi sürüyor olabilir ama kimseye davet gitmez.
- (17 Ara notu, artık eski) Olası red sebepleri: 4.2 (ince web sarmalayıcı), 3.1.1 (Safari görünümünde abonelik/Shopier sayfaları açılıyor;
  Android'deki gibi WKWebView + PLAY_JS benzeri gizleme önerildi), iPhone ekran görüntüleri, gizlilik formu, inceleme deneme hesabı.

## Mulkmatik İlan Takibi — Chrome eklentisi, herkese açık (15 Ara 2026; canlıda, Web Store başvurusu bekliyor)
- Engin'in kararı: ilan görüntülenme/favori sayılarının otomatik alınması tüm kullanıcılara açılsın, **haftada bir**.
- Eklenti: `chrome-eklenti/mulkmatik-ilan-takibi/` (MV3; alarms, storage, scripting). Haftada bir (kurulumdan 1 saat sonra ilk,
  sonra 7 günde bir; Chrome kapalıysa açılışta) sahibinden Ofisim / Hepsiemlak / MyREMAX panellerini küçültülmüş pencerede
  açar, yalnız "Sonraki" sayfa geçişine tıklar, sayıları okur, pencereyi kapatır. sahibinden "durum bildirimi" (ödenmemiş fatura)
  ara sayfasında ana sayfaya uğrayıp listeye döner. Oturum kapalıysa kaynak "giris" olur, rozet "!".
- Bağlantı: site oturum jetonu eklentiye VERİLMEZ (yenileme jetonu dönüşümlü, sitedeki oturumu düşürürdü). Rapor sayfasında
  "Eklentiyi bağla" → rpc `emlakcrm_ilan_eklenti_baglan` 64 haneli anahtar üretir (DB'de yalnız SHA-256, kullanıcı başına en çok 3)
  → postMessage → `bagla.js` köprüsü → eklenti. Yazma: rpc `emlakcrm_ilan_eklenti_kaydet(p_token,p_kaynak,p_veri)` (anon çağırabilir,
  anahtar doğrular; okunmayan kaynağa dokunmaz; kaynağın önceki okuması `onceki`'ye taşınır).
- Tablo `emlakcrm_ilan_istatistik` (user_id pk, data, onceki; RLS yalnız sahibi okur). Migration
  `20261215120000_ilan_takibi_eklenti.sql` — **15 Ara ~09:05 TR Engin onayıyla SQL editörde çalıştırıldı**; doğrulandı:
  4 fonksiyon var, 1 politika, bağlantı tablosunda RLS açık, anon `baglan` çağıramaz. Site aynı sabah main'e alındı.
- portfoy-rapor.html: kendi satırı + (süper yönetici için) eski `emlakcrm_portfoy_analiz id=ilan_istatistik` satırı birleşir,
  aynı kaynakta tarihi yeni olan kazanır. Eşleştirme: RE/MAX P no / site ilan no, yoksa başlık+fiyat benzerliği
  (≥0,7 ve ikinciden ≥0,15 fark; Engin'in gerçek 13 Hepsiemlak başlığında 12 doğru, 0 yanlış, 1 boş). "Otomatik ilan takibi"
  kutusu (`#ilanTakibiKutu`): eklenti yok → ilan-takibi.html; kurulu/bağlı değil → bağla; bağlı → durum + Şimdi oku.
- 15 Ara: Portföy Yönetimi üstünde tanıtım şeridi `#ilanTakibiSerit` (portfolioHeading'den önce): yalnız masaüstünde; eklenti yoksa
  "Eklentiyi kur ↗" (ilan-takibi.html), kurulu/bağlı değilse "Eklentiyi bağla"; bu hesaba bağlıysa görünmez. ✕ cihazda gizler
  (localStorage `mulkmatik_ilan_takibi_serit_kapali`). Bağlama işlemi kutu ile şerit arasında ortak (`baglaIslem`). index linki v=20261215serit.
- 15 Ara: uygulama içi duyuru **e8c25fa1…** "Yeni: İlan sayılarınız artık kendiliğinden gelsin 📈" (audience all, 15 Oca 2027 23:59 TR'de biter,
  created_by Engin). Metinde fiyat/satın alma linki yok (PLAY_JS); kurulum adresi mulkmatik.com/ilan-takibi.html (düz metin, tıklanmaz).
- Eklenti 1.0.1: mulkmatik.com + www.mulkmatik.com da izinli (köprü + bağlama), popup "Mulkmatik'i aç" mulkmatik.com'a gider.
  Site taşınırsa eklenti değişmeden çalışır. Kullanıcıya verilen adres her yerde mulkmatik.com.
- Uzaktan ayar (yalnız veri, kod değil): `assets/ilan-takibi-ayar.json` — site sayfa yapısı değişirse seçici/desen buradan düzeltilir.
- RE/MAX okuyucusu **15 Ara'da gerçek MyREMAX sayfasında doğrulandı**: KTDatatable, kart `td[data-field=Title]` (başlık aria-label'da tam),
  görüntülenme `.fa-eye` yanındaki sayı, "N gündür yayında", sonraki `a.datatable-pager-link-next` (son sayfada disabled, AJAX; adres değişmez).
  Mülk sahibi ayrı hücrede (`OwnerContactName`), okunmaz. 15 Ara: 2 sayfa, 16 ilan (10+6) doğru okundu.
- Kurulum/gizlilik sayfası `ilan-takibi.html`; elle kurulum paketi `assets/indir/mulkmatik-ilan-takibi.zip`.
  Web Store metinleri `chrome-eklenti/WEB-STORE.md` (yükleme Engin'in geliştirici hesabından).
- Testler: `NODE_PATH=$(npm root -g) node tests/e2e/ilan-takibi-eklenti.e2e.mjs` (sahte siteler; REMAX_GIRIS=1 / TOKEN_HATALI=1
  senaryoları) ve `tests/e2e/ilan-takibi-rapor.e2e.mjs` (sahte Supabase ile bağla + otomatik doldurma). Hepsi geçti.
- Eklenti metni `metin()` ile görünen metin düğümlerini boşlukla birleştirir (yan yana <span> sayıları birleşmesin).
- **16 Ara, eklenti 1.0.2** (bir kullanıcı: sahibinden okundu, Hepsiemlak'ta yayında ilan yoktu, orada takıldı, MyREMAX'e geçmedi;
  ikinci bir kullanıcıda da sorun vardı). Her site en çok 4 dk (KAYNAK_SINIR; aşılırsa penceresi kapatılıp sıradakine geçilir), her
  executeScript en çok 45 sn (uyarı penceresi açan sayfa takılmasın), okuma sürerken 20 sn'de bir keepalive. `bosDesen`
  ("AKTİF İLANLAR (0)", "Yayında Olan İlanlar (0)" vb.) ilan yoksa ~2 sn'de "bos / Bu sitede yayında ilan yok." döner; popup
  "yayında ilan yok" yazar. Test: HEPSI_BOS=1 / HEPSI_UYARI=1 senaryoları geçti. Zip yenilendi; elle kurulanlar zip'i aynı klasöre
  açıp chrome://extensions'ta "Yeniden yükle" yapmalı (bağlantı korunur). Engin'in Chrome'unda (16 Ara) iki sayfanın okuyucusu gerçek
  sayfada doğrulandı: sahibinden 10 kart/sayfa (18 ilan), Hepsiemlak 14 kart.
- **20 Ara, eklenti 1.0.3:** Engin'in 20 Ara 21:29 okuması: sahibinden 17 ilan (görüntülenme + favori tamam), MyREMAX 17 ilan ama
  2. sayfadaki 7 ilanda v=null, Hepsiemlak hiç yazılmamış (nedeni DB'de görünmüyor; popup'a bakılmalı). Engin'in Chrome'unda doğrulandı:
  MyREMAX "Sonraki"den sonra satırlar ~300 ms'de gelir ama göz sayıları ~2,5 sn'de dolar. Düzeltme: remax'ta sayfa değişip v boşsa en çok
  ~6 sn daha bekler. e2e testleri geçti, zip yenilendi. Elle kurulanlar zip'i aynı klasöre açıp "Yeniden yükle" yapmalı.
- **20 Ara, 1.0.4 (asıl sebep):** Hepsiemlak "ilan bulunamadı" + MyREMAX 2. sayfa boş: eklenti siteleri `state:"minimized"` pencerede
  açıyordu; gizli belgede Hepsiemlak kartları/MyREMAX sayıları çizilmiyor. Engin'in Chrome'unda görünür sekmede Hepsiemlak 14 kart, no'lar
  okunuyor. Artık küçük (480×360), odak almayan normal pencere ana pencerenin sağ alt köşesinde; bounds hatasında boyutsuz pencereye düşer.
  e2e (normal, REMAX_GIRIS, HEPSI_BOS) geçti. Engin'in kurulu klasörü: C:\Users\engin\Downloads\mulkmatik-ilan-takibi\mulkmatik-ilan-takibi
  (dosyalar device_commit_files ile güncellendi; Chrome'da "Yeniden yükle" Engin'de).
- **1.0.5 (aynı gece):** 1.0.4 ile 21:51 okuması da aynı (MyREMAX 7 boş, Hepsiemlak yok). Yeni tahmin: odak almayan pencere ana pencerenin
  arkasında kalınca Windows "örtülü" sayıyor → yine çizim yok. Okuma penceresi artık focused:true (öne gelir), bitince önceki pencereye odak
  döner. "İlan kartı bulunamadı" mesajına [görünürlük, kart sayısı, adres] tanısı eklendi (popup'ta satırın üstüne gelince görünür).

## Haftalık PDF raporlarını WhatsApp'tan gönderme paneli (13 Ara 2026, özel pilot) — ChatGPT ile yapıldı
- Kaynak: Engin'in ChatGPT devir notu (13 Ara) + Claude'un kod karşılaştırması (son kayıt 4c9e499). Kayıtlar: PR #151 (6f9e7ab),
  5888878, 86e70e1, 2725be8, 54b8206, 0146e39, baf4e29, 70a7255, 129d822, c4f9342/4c9e499 (yalnız sürüm linkleri).
- Dosya: **assets/weekly-reports.js** (tek dosya, kapalı shadow DOM içinde <dialog>). portfoy-rapor.html sonunda, ana betikten ve
  yazdırma şablonundan SONRA yüklenir (`?v=20261213pdf3`); index.html'deki Portföy Yönetimi linkleri de `v=20261213pdf3`.
  5888878: PR #151 portföy listesini çizen kodu bozmuştu, geri getirildi — betik yerini değiştirme.
- **Erişim:** yalnız tek hesap. uid'nin SHA-256'sı koddaki ownerHash ile eşleşmeli + `externalSourceVerified()` uid'yi doğrulamalı +
  `emlakcrm_active_account_v1` aynı uid olmalı. Hesap değişirse (1 sn aralık + storage olayı) düğme ve panel kaldırılır.
  Bu sınır korunacak; başka kullanıcıya açmak ayrı karar.
- Düğme: "Haftalık WhatsApp raporları" (#exportPortfolios'un yanında). PDF'ler cihazda kalır, buluta yüklenmez.
- Eşleştirme: dosya adı `Ilerleme-Raporu-<başlık>-YYYY-MM-DD.pdf` (sondaki " (1)" yok sayılır) → başlık slug'ı portföy başlığı
  slug'ıyla eşit ya da (≥28 karakterse) önek. Liste `filteredPortfolios()` (ekrandaki filtreli liste); aynı P no + başlık + sahip + telefon
  tek sayılır. Alıcı = portföyün sahip adı + telefonu (905XXXXXXXXX'e çevrilir). Telefon numarası başına gruplanır.
- Ayrılan (gönderime alınmayan): ad tanınmadı, portföy yok, birden çok portföy, boş dosya, sahip/telefon eksik, aynı portföye
  birden çok PDF, aynı numarada farklı isimler. Özet: "N PDF • eşleşen portföy • alıcı • ayrılan". "Portföy listesini kontrol et"
  her kaydı ✓ / "PDF eşleşmedi" gösterir; seçilen PDF'ler tek tek "Çıkar"ılabilir.
- Kartta: "Alıcı, tarih ve PDF'leri kontrol ettim" kutusu işaretlenmeden gönderim düğmeleri açılmaz. **"Gönderdim"** yalnız
  localStorage'da (`weekly:<uid>:<hash>`), geri alınabilir; **teslim kanıtı değildir**, cihazlar arası eşlenmez.
- Masaüstü: WhatsApp Web linki öncelikli (mesaj hazır, ek elle); "PDF adlarını kopyala" (Windows dosya penceresine Ctrl+V);
  yardımcı Chrome eklentisi (id gljjgcoggoeclmdmmcpbhecmaaicjcoa, **bu depoda değil**) ping'e yanıt verirse "WhatsApp Web'e PDF ekle":
  en çok 20 PDF / 24 MB, PDF okuma 10 sn, oturum 12 sn, eklenti yanıtı 42 sn (sürümsüz eklentide 175 sn) sınırı. Son "Gönder" her
  zaman kullanıcıda.
- Android (UA ya da dokunmatik + ≤850 px): klasör seçimi gizli; "Tek PDF ekle" (her seçimden sonra input yeniden oluşturulur,
  liste birikir), "Toplu PDF seç", "ZIP'ten PDF ekle" (tarayıcıda açılır: en çok 100 PDF / 80 MB, şifresiz, stored/deflate, CRC kontrolü).
  Gönderim `navigator.share({files,text})`; desteklenmezse wa.me ile yalnız mesaj.
- Kodda pilot özel sabitler var: bir eski telefon numarası hash'le düzeltiliyor, P02544763 için iki ek başlık anahtarı.
  Kalıcı çözüm portföy verisini düzeltmek; depo herkese açık olduğundan buraya müşteri adı/telefonu yazma.

- **21 Ara, yardımcı eklenti 1.2.1** (kaynak Engin'in bilgisayarında: İndirilenler\MulkmatikPDF_1.2.0, yüklü olan bu klasör; yedek
  MulkmatikPDF_1.2.0-yedek). Engin: "PDF eklemiyor yine". Bulgu: eklenti her seferinde YENİ WhatsApp Web sekmesi açıyordu; WhatsApp zaten
  başka sekmede açıksa yeni sekme "başka bir pencerede açık / Burada Kullan" ekranında kalıyor, sohbet hiç yüklenmiyor → ek yok.
  Düzeltme: worker açık web.whatsapp.com sekmesini send?phone= ile yeniden kullanır (yoksa yeni açar), sekme 'complete' olmadan ready
  sormaz; attach.js "Burada Kullan" ekranını görürse bilgi bandı gösterir ve ~90 sn bekler. manifest host_permissions web.whatsapp.com.
  Chrome'da "Yeniden yükle" Engin'de. Doğrulanmadı (gerçek gönderim testi yapılmadı).

### Açık kontroller (son sürümde, gerçek mesaj göndermeden test verisiyle)
- **Yüklü Android uygulamasında "Seçili 1/1" ve "Çok fazla dosya seçtiniz".** Claude'un kod tespiti (13 Ara): MainActivity
  `onShowFileChooser` → `params.createIntent()` ve sonuç `FileChooserParams.parseResult()` ile alınıyor; bu yalnız tek Uri döndürür,
  ClipData (çoklu seçim) okunmaz. Yani "Toplu PDF seç" yüklü uygulamada web tarafından düzeltilemez; Android tarafında
  EXTRA_ALLOW_MULTIPLE + ClipData okuma ve yeni sürüm (1.3.3 (7) sonrası) gerekir. O zamana kadar Tek PDF ekle ve ZIP yolu kullanılır.
  Test: tekli akışta ikinci PDF'den sonra ilki listede kalıyor mu; ZIP yolu; Chrome'da (uygulama dışında) toplu seçim.
- **WhatsApp Web'de "Sohbet değişti. Dosya eklenmedi."** (mesaj eklentiden geliyor, bu depoda değil). Doğru sohbet sabitken ek
  önizlemeye geliyor mu, sohbet değişince aktarım duruyor mu ayrı ayrı test et. Yanlış alıcı korumasını kaldırma.
- **Kullanıcının sorduğu 19 portföy** açıklanmadı. 12 Ara'da Portföylerim 16 ilandı; ilan istatistiği 16/16 ayrı ölçüm. Panel
  `filteredPortfolios()` kullandığı için ekrandaki filtreye ve 12 Ara sonrası otomatik eklenen "kendi ilanlarım"a bağlı olabilir.
  Ayrı ayrı say: aktif portföy, filtreli liste, tekilleştirilen, yüklenen PDF, eşleşen, ayrılan, benzersiz alıcı.
- Haftalık ilan istatistiği görevinin (Pazartesi 08:47) gerçekten çalıştığını ilk pazartesi kontrol et.

## Fiyat analizi metinleri sadeleştirildi (15 Ara 2026)
- Engin: "analiz ve değerlendirme müşterinin anlayacağı seviyede olsun, çok uzun değil, somut verilerle".
- portfoy-rapor.html: mkCompareSentence artık terimsiz ("ortanca", "değişim katsayısı" yok): m² fiyatınız, benzer ilanların ortadaki
  değeri, % fark, "Sizden ucuz ilan: N · sizden pahalı ilan: M". mkMergedText üç kısa paragraf üretir: "Piyasa durumu:" →
  "Değerlendirme:" (oneri_gerekce, yoksa piyasa/ozet; mkKisa ile en çok 2 cümle) → "Sonuç:" (somut fiyat önerisi + pazarlıkla
  beklenen satış). rp.ozet/piyasa/sonuc artık birleşik metne tam girmez. Kutular: En ucuz / Ortadaki değer / En pahalı (Ortalama yok).
  Yöntem notu sade dil.
- portfoy-analiz.html mülk sahibi raporu: başlıklar "Kısa özet / Benzer ilanlarla karşılaştırma / Piyasa durumu / Fiyat önerisi /
  Nasıl hesaplandı?"; veri metinleri kisaMetin ile en çok 2 cümle; grafik etiketi "Ortadaki değer".
- Kısaltma cümle sınırından yapılır (nokta + boşluk + büyük harf/rakam). Haftalık görev uzun yazsa da raporda 2 cümle görünür.
  index linkleri v=20261215sade.

## PDF İmzala: imza kutusu belirgin (27 Ara 2026)
- Engin: "imza kutusu belli olmuyor, ilk kez gören anlamıyor". pdf-imzala.html imzacı ekranı: #signArea sarı zemin (#fffbea), 4 px turuncu kesikli
  çerçeve, nabız gölgesi (imza atılınca yeşil düz çerçeve, .dolu; durum 250 ms'de bir ink'ten eşlenir), içinde "✍️ İmzanızı buraya atın" + X'li imza çizgisi
  (.imzaIpucu, pointer-events none), üstünde #imzaYonerge açıklama kutusu. Belge önizlemesinde (renderSignerPdfPage) imzanın gideceği yer
  signPlacements'tan sarı dolgu + turuncu kesikli çerçeve + "✍️ İMZANIZ BURAYA" etiketiyle canvas'a çizilir (yalnız önizleme; imzalı PDF'e girmez).
  Mobil Playwright (sahte pdf) ile görüldü. index iframe linki v=20261227kutu.

- **2 Oca 2027 (Engin: "gönderdim, telefon direkt PDF açıyor"):** imzacının telefonu TECNO / HiBrowser. showSignaturePage #signPdf iframe'ine PDF adresini
  hemen veriyordu; bu tarayıcı imza sayfasını bırakıp PDF'i Google görüntüleyicisinde açıyordu (edge_logs: HiBrowser + "Google AppsViewer"). Artık iframe'e adres
  kendiliğinden verilmez; belge pdf.js ile sayfaya çizilir. Çizilemezse telefonda #signPdfNote yazısı, yalnız bilgisayarda iframe yedeği (signPdfFallback, phoneLike).
  **Telefonda PDF adresini iframe'e/sayfaya otomatik verme.** Ayrıca [hidden] olan imza düğmeleri görünüyordu, düzeltildi. Playwright (HiBrowser UA): eskide PDF'e
  gezinme 1, yenide 0; iki sayfalı imza gönderimi tamam. Gerçek TECNO'da denenmedi. Eski imza bağlantıları geçerli. index v=20270102telefon.
  Aynı gün (Engin: "pdf yükleniyor dedi açmadı"): telefonda açılan bağlantı durdurulmuş belgeye aitti (open → 400), sayfada "Belge yükleniyor..." yazısı takılı kalıyordu.
  showSignClosed(): durduruldu / süresi doldu / geçersiz / açılamadı nedenini ve yapılacak işi büyük kırmızı kutuda gösterir; sunucu değişmedi. Böyle bir şikâyette
  önce belgenin status'üne bak (cancelled olabilir). index v=20270102kapali.

## Ajanda: haftalık takvim (28 Ara 2026, Engin önizlemeyi onayladı)
- Engin: "hatırlatmaları görmek zor; ajandada takvim, günler sütun, haftalık satırlar, tıklayınca detay kartı". assets/ajanda-takvim.js (index.html sonunda,
  abonelik-gecis.js'den sonra; data/render/editingTaskId/resetTaskEditor global'lerini kullanır, render'ı sarar). Varsayılan "📅 Haftalık takvim"
  (localStorage mulkmatik_ajanda_gorunum_v1), "📋 Liste" eski filtreli liste (#ajListeAlani). Pzt–Paz sütun, saat satırı 08–20 (kayda göre genişler),
  bugün vurgulu; renk: yaklaşan mavi, bugün turuncu, geciken kırmızı, tamamlanan yeşil üstü çizili. Boş hücre → taskForm o gün/saatle açılır.
  Kayıt → .ajKart detay (müşteri adı/talep/telefon/WhatsApp/not; Düzenle/Tamamla/Sil mevcut data-edit-task/data-toggle-task/data-task işleyicileriyle).
  Veri yapısı değişmedi, yeni veri yok. Geri alma: script etiketini kaldır. Playwright (sahte oturum) masaüstü+mobil: 7 kayıt, form tarihi doğru, kayıt eklendi.
- **30 Ara (Engin: "ajanda günlük ve haftalık gösterilsin"):** aynı dosyaya "🗓️ Günlük" görünümü (mod "gun"; düğmeler Günlük / Haftalık / Liste, seçim aynı
  localStorage anahtarında). Tek sütun, saat satırları, Önceki/Bugün/Sonraki gün; haftalıkta gün başlığına tıklayınca o gün günlükte açılır. Boş saat ve kayıt
  tıklaması haftalıkla aynı. Yeni veri yok. Playwright masaüstü+mobil: gün/hafta geçişi, gün gezintisi, boş saatten form tarihi doğru. v=20261230gunluk.

## Belgelerde tarih alanı düzeltmesi (28 Ara 2026)
- Engin: "Rmx Kiralık Yetki madde 7'de sözleşme tarihi sığmıyor, yarısı çıkmıyor". Asıl hata assets/emlakcrm-input-format.js formatDate: noktasız "28122026"
  yazılınca "28.12"de yıl siliniyordu (2 Ara'dan beri; emlakasistan + teklif-mektubu). Fazla rakam artık sonraki parçaya geçer; "28 Aralık 2026" ve 2026-12-28 de çalışır.
- Dar kutu: emlakasistan.html fitFieldBoxes() ekranda (tüm yazı kutuları), belge-arsiv.js dateLayout() PDF'te tarihi kutuya göre küçültür (9 → en az 6,5 punto; yalnız tarih alanları).
  COVER_PRINTED_DOTS: f_1785879437057_po07o (Rmx Kiralık Yetki m.7) altındaki basılı "…/…/20…" beyazla örtülür. Şablon paketi (bucket) değişmedi. v=20261228tarih.
- **30 Ara (Engin: "EmlakAsistan'da doldururken PDF ile aynı renk olsun, yazdığım görünsün"):** emlakasistan.html belge üstündeki dolu yazı kutuları artık
  zeminsiz ve çerçevesiz (PDF gibi belge üstünde lacivert #1653A3 yazı; üstüne gelince ince kesikli çizgi). Boş kutular açık turkuaz + kesikli çerçeve kalır
  (nereye yazılacağı belli olsun). fitFieldBoxes .dolu / .ortu sınıfı verir; .ortu (fitFieldBoxes.ortu, belge-arsiv.js COVER_PRINTED_DOTS ile aynı id) PDF'teki
  gibi beyaz zemin. Yalnız ekran görünümü; PDF çıktısı değişmedi. index freshAssistant v=20261230renk.

## Ana sayfa duyurular (1 Oca 2027)
- Engin: "duyurular çok yer kaplıyor, aşağıda bazı modüller görünmez oluyor". #homeAnnouncements bölümü artık modüllerin ALTINDA; okunmamış duyuru olsa da
  kendiliğinden açılmaz (eski sessionStorage emlakcrm_announcement_opened__ mantığı kaldırıldı); açılınca liste en çok 340 px, kendi içinde kayar.
  Okunmamış varsa "Uygulamalar" başlığının üstünde küçük "📣 N yeni duyuru ↓" (#homeAnnouncementJump) çıkar; tıklayınca bölüme kayar ve listeyi açar.

## Ana sayfa modül grupları (31 Ara 2026, Engin önizlemeyi görüp yayın istedi)
- Engin: "modül başlıkları ve açıklamaları zor seçiliyor". assets/anasayfa-duzen.js (index.html sonunda, ajanda-takvim.js'den sonra): .homeMainTools içindeki
  kutucuklar 4 gruba taşınır (Müşteri ve satış / Belge ve imza / Saha ve tanıtım / Yönetim · yalnız size açık); grup başlığı + renkli sol kenar, büyük simge solda,
  başlık 17 px kalın, açıklama 14 px koyu. Başlık/açıklama metinleri JS'te (ör. "Müşteriler ve Ajanda", "Portföylerim"). Kutucuk id/href/hidden ve tıklama
  işleyicileri değişmez; tamamı gizli grup :has() ile gizlenir; listede olmayan yeni kutucuk "Diğer" grubuna düşer. Yeni veri yok. Geri alma: script etiketini kaldır.
