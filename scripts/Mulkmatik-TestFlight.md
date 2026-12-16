# Mulkmatik iPhone beta 1.0.0

## İmzalama ve dağıtım

Etkin üyeliği ve App Store Connect kaydını kontrol edin. Önerilen kimlik `com.mulkmatik.ios`. Apple başka bir kimlik gerektirirse proje ve betikte birlikte değiştirin. İmzalama öncesi uygulama adını ve ekip kimliğini doğrulayın.

Güvenilir bir Mac derleme ortamında Xcode 26 veya üzeri, XcodeGen, yetkili Xcode hesabı ve imzalama sertifikası gerekir. Takım API anahtarıyla çalışılıyorsa anahtarın mutlak yolunu ASC_KEY_PATH, anahtar kimliğini ASC_KEY_ID ve sağlayıcı kimliğini ASC_ISSUER_ID değişkenine güvenli ortamdan verin. Anahtarı depoya veya sohbete eklemeyin. Geliştirme dalına otomatik imzalama anahtarı vermeyin.

TEAM_ID ve her denemede yeni BUILD_NUMBER ile `bash scripts/mulkmatik-testflight.sh` imzalı yerel arşiv oluşturur. App Store Connect kaydı hazır olduğunda ve yükleme kararı verildiğinde yeni bir derleme numarasıyla `bash scripts/mulkmatik-testflight.sh upload` çalıştırılır. Bu işlem App Store incelemesine göndermez. Apple işleme sonucunu doğrulayın. Şifreleme beyanını fiilî kullanıma göre yanıtlayın.

## TestFlight test açıklaması

Mulkmatik ile çalışma alanını açın, cihazınızdaki PDF dosyasını önizleyip paylaşın ve kira getirisini hesaplayın. Lütfen sadece örnek belgeler ve deneme hesabı kullanın. Sorun bildirirken iPhone modelinizi, iOS sürümünüzü ve soruna yol açan adımları ekleyin. Müşteri bilgisi paylaşmayın.

## Kabul kontrolleri

- Çalışma alanı uygulama içindeki Safari ekranında açılmalı. Deneme hesabıyla giriş yapın, portföy ve ajandayı kontrol edin, uygulamaya geri dönün.
- Dosyalar’dan 6 MB üzeri örnek imzalı PDF seçin. Son sayfa ve imza görünmeli. Paylaşım menüsünden kendinize gönderip alınan dosyayı açın. PDF imzalama web üzerinden ayrı bir işlemdir.
- Belgeyi kapatın. Kaynak dosya korunmalı. Şifreli PDF uyarı göstermeli. Seçimi iptal etmek uygulamayı kapatmamalı.
- Uçak modunda 3.000.000 TL satış fiyatını ve 15.000 TL kirayı ayraçsız girin. Sonuç 200 ay ve yıllık %6 olmalı. Sıfır kira sonuç üretmemeli.
- İki farklı ekran boyutunda klavye, geri dönüş ve paylaşımı test edin. İlk dış test için beta inceleme bilgilerini, test hesabını ve geri bildirim adresini hazırlayın.
