/* Mulkmatik iPhone/iPad uygulaması (App Store 3.1.1 ve 2.3.10, 27 Ara 2026 reddi).
 * Yalnız html.ios-app iken çalışır (sınıfı iOS uygulamasının belge başı betiği ekler).
 * Uygulamada yalnız GİRİŞ vardır: hesap oluşturma, ücretsiz deneme, abonelik/satın alma, destek e-postası,
 * satış sözleşmeleri ve duyurular görünmez. Web sitesi ve Android uygulaması etkilenmez.
 * Geri alma: sayfalardaki <script src="assets/ios-uygulama.js"> etiketini kaldırın. */
(function(){
  var html=document.documentElement;
  var ios=function(){return html.classList.contains("ios-app")||/[?&]apk=ios-app/.test(location.search)};
  if(!ios())return;
  html.classList.add("ios-app","mulkmatik-ios-giris");
  var gizle=[
    "#crmGuestTrialPromo","#crmTrialSignupPrompt","#crmHomeTrialBanner","#crmAccountTrialBanner",
    "#crmRegisterTab","#crmInlineRegisterFields","#crmInlineResend","#homeAnnouncements",
    "#registerTab","#registerFields","#officeField","#confirmField",
    "[data-satis]","[data-ios-gizle]",
    'a[href*="abonelik"]','a[href*="shopier"]','a[href*="iletisim"]','a[href*="mesafeli"]','a[href*="teslimat"]',
    'a[href*="tanitim"]','a[href*="emlak-crm-programi"]','a[href^="mailto:"]'
  ].join(",");
  var st=document.createElement("style");st.id="mulkmatikIosStil";
  st.textContent=gizle+"{display:none!important}";
  (document.head||html).appendChild(st);

  // Satış/abonelik sayfaları uygulamada açılırsa panele döner.
  if(/(abonelik-satin-al|odeme-sonucu|emlak-crm-programi|tanitim|iletisim|mesafeli-satis|teslimat-iade)\.html/.test(location.pathname)){
    location.replace("index.html?apk=ios-app-v1");return;
  }

  var metin=[
    [/Mulkmatik Giriş \/ Kayıt/g,"Mulkmatik Giriş"],
    [/Hesap \/ Giriş \/ Kayıt/g,"Hesap / Giriş"],
    [/Hesabına giriş yap, aboneliğini kontrol et ve /g,"Hesabına giriş yap ve "],
    [/Giriş ve kayıt güvenli Mulkmatik hesabınızla yapılır\./g,"Giriş güvenli Mulkmatik hesabınızla yapılır."],
    [/Giriş ve kayıt güvenli Mulkmatik hesabınla yapılır\./g,"Giriş güvenli Mulkmatik hesabınla yapılır."],
    [/Yeni kayıtlar için 7 gün tam erişimli ücretsiz deneme\. Kredi kartı gerekmez; deneme bitince kayıtlar silinmez\./g,"Mulkmatik hesabınızla giriş yapın."],
    [/Hesabınız yoksa Hesap Oluştur bölümünü kullanın\./g,""],
    [/Mulkmatik · Abonelik ve Yasal Bilgiler/g,"Mulkmatik · Yasal Bilgiler"],
    [/\s*Abonelik durumunu abonelik sayfasında görebilirsin\./g,""]
  ];
  var duzelt=function(kok){
    if(!kok)return;
    var w=document.createTreeWalker(kok,NodeFilter.SHOW_TEXT,null),n;
    while((n=w.nextNode())){var t=n.nodeValue,y=t;metin.forEach(function(m){y=y.replace(m[0],m[1])});if(y!==t)n.nodeValue=y}
    // Hesabım'daki "Abonelik durumu" satırı
    var s=document.getElementById("accountSubscriptionStatus");if(s&&s.parentElement)s.parentElement.style.display="none";
    // auth.html: kayıt sekmesi gizli, giriş kipinde kalsın
    var lt=document.getElementById("loginTab");if(lt&&document.getElementById("registerTab")&&!lt.classList.contains("active"))lt.click();
    var il=document.getElementById("crmLoginTab");if(il&&il.getAttribute("aria-pressed")!=="true"&&document.getElementById("crmRegisterTab"))il.click();
  };
  var basla=function(){
    duzelt(document.body);
    var bekle=0;
    new MutationObserver(function(){if(bekle)return;bekle=setTimeout(function(){bekle=0;duzelt(document.body)},120)}).observe(document.body,{childList:true,subtree:true,characterData:true});
  };
  if(document.body)basla();else document.addEventListener("DOMContentLoaded",basla);
})();
