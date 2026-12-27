/* Mulkmatik • Deneme / abonelik bitti → aboneliğe geçiş ekranı (22 Ara 2026)
   index.html'de ana betikten SONRA yüklenir. crmCheckEntitlement sonucuna göre, izin yoksa (deneme bitti / abonelik bitti)
   tam ekran bir kart gösterir. Web'de "Aboneliğe geç" → abonelik-satin-al.html.
   Uygulama içinde (Android / iOS) mağaza ödeme kuralları gereği satın alma bağlantısı ve fiyat gösterilmez. */
(()=>{
 "use strict";
 const uygulamada=()=>!!window.EmlakCRMAndroid||/[?&]apk=/.test(location.search)||document.documentElement.classList.contains("play-app")||document.documentElement.classList.contains("ios-app");
 const OTURUM_ANAHTARI="mulkmatik_abonelik_ekrani_goruldu";
 let acik=false;

 const css=document.createElement("style");
 css.textContent=`
 #mkAbonelikEkrani{position:fixed;inset:0;z-index:2147483000;background:rgba(10,32,52,.62);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}
 #mkAbonelikEkrani .kart{background:#fff;border-radius:18px;max-width:440px;width:100%;padding:24px 22px 18px;box-shadow:0 18px 60px rgba(0,0,0,.35);text-align:center;color:#17354d}
 #mkAbonelikEkrani .ikon{font-size:42px;line-height:1}
 #mkAbonelikEkrani h2{margin:10px 0 6px;font-size:21px;color:#17354d}
 #mkAbonelikEkrani p{margin:6px 0;color:#3e5166;font-size:15px;line-height:1.45}
 #mkAbonelikEkrani ul{text-align:left;margin:12px 0 4px;padding:0 0 0 4px;list-style:none;color:#22445e;font-size:14px}
 #mkAbonelikEkrani li{margin:5px 0}
 #mkAbonelikEkrani .gec{display:block;margin:16px 0 8px;background:#f58220;color:#fff;text-decoration:none;font-weight:800;font-size:17px;border-radius:12px;padding:14px 16px}
 #mkAbonelikEkrani .gec:hover{background:#e0700f}
 #mkAbonelikEkrani .kapat{background:none;border:0;color:#5b7186;font-size:14px;padding:8px;cursor:pointer;text-decoration:underline}
 #mkAbonelikEkrani .not{font-size:12.5px;color:#6b7f90;margin-top:4px}
 `;
 document.head.appendChild(css);

 function goster(ent,{zorla=false}={}){
  if(!ent||ent.allowed||ent.role==="super_admin")return false;
  if(acik&&document.getElementById("mkAbonelikEkrani"))return true;
  if(!zorla){try{if(sessionStorage.getItem(OTURUM_ANAHTARI))return false}catch(_){}}
  try{sessionStorage.setItem(OTURUM_ANAHTARI,"1")}catch(_){}
  acik=true;
  const deneme=ent.role==="trial_expired";
  const bitis=deneme?ent.trialExpiresAt:ent.expiresAt;
  const tarih=bitis?new Date(bitis).toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"}):"";
  const app=uygulamada();
  const iosApp=document.documentElement.classList.contains("ios-app")||/[?&]apk=ios-app/.test(location.search);
  const el=document.createElement("div");
  el.id="mkAbonelikEkrani";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-labelledby","mkAbonelikBaslik");
  el.innerHTML=`<div class="kart">
   <div class="ikon">${deneme?"⏳":"🔒"}</div>
   <h2 id="mkAbonelikBaslik">${iosApp?"Kullanım süresi sona erdi":deneme?"Ücretsiz deneme süreniz doldu":"Aboneliğinizin süresi doldu"}</h2>
   <p>${tarih?tarih+" itibarıyla ":""}${iosApp?(tarih?"bu":"Bu")+" hesabın kullanım süresi sona erdi.":deneme?"7 günlük deneme sona erdi.":"aboneliğiniz sona erdi."} <strong>Kayıtlarınız silinmedi</strong>; müşterileriniz, portföyleriniz ve ajandanız olduğu gibi duruyor.</p>
   ${iosApp?"":app?`<p class="not">Abonelik işlemleri bu uygulamada yapılmaz. Hesabınızla ilgili bilgi için: destek@mulkmatik.com</p>`:
   `<ul><li>✅ Tüm modüller yeniden açılır, kaldığınız yerden devam edersiniz</li><li>✅ 12 ay kullanım, tek ödeme, otomatik yenileme yok</li><li>✅ Güvenli ödeme (Shopier), ödeme sonrası hemen etkinleşir</li></ul>
   <a class="gec" href="./abonelik-satin-al.html">Aboneliğe geç →</a>`}
   <button type="button" class="kapat">Şimdilik kapat</button>
  </div>`;
  document.body.appendChild(el);
  const kapat=()=>{el.remove();acik=false;document.removeEventListener("keydown",esc)};
  const esc=e=>{if(e.key==="Escape")kapat()};
  el.querySelector(".kapat").onclick=kapat;
  el.addEventListener("click",e=>{if(e.target===el)kapat()});
  document.addEventListener("keydown",esc);
  (el.querySelector(".gec")||el.querySelector(".kapat")).focus();
  return true;
 }
 // Modül engellendiğinde index.html bunu çağırır (alert yerine); true dönerse ekran gösterildi.
 window.mulkmatikAbonelikEkrani=ent=>goster(ent,{zorla:true});

 // Sayfa açılışında: oturum varsa ve izin yoksa bir kez göster (oturum başına).
 async function acilisKontrol(){
  if(typeof crmCheckEntitlement!=="function")return;
  let oturum=null;
  try{oturum=JSON.parse(sessionStorage.getItem("emlakcrm_auth_session_v1")||localStorage.getItem("emlakcrm_auth_remember_v1")||"null")}catch(_){}
  if(!oturum?.access_token)return;
  try{goster(await crmCheckEntitlement())}catch(_){}
 }
 // Alt sayfalardan (portföy, EmlakAsistan…) erişim reddiyle dönülünce de göster.
 if(/[?&]abonelik=bitti/.test(location.search)){try{sessionStorage.removeItem(OTURUM_ANAHTARI)}catch(_){}}
 if(document.readyState==="complete")setTimeout(acilisKontrol,800);else addEventListener("load",()=>setTimeout(acilisKontrol,800));
})();
