// Ana sayfa modül düzeni (31 Ara 2026 önizleme): modüller başlıklı gruplara ayrılır,
// kutucuklarda büyük simge solda, okunaklı başlık ve iş anlatan kısa açıklama.
// Kutucukların kendisi (id, href, görünürlük kuralları, tıklama işleyicileri) değişmez; yalnız yerleri ve metinleri.
(function(){
 "use strict";
 const GRUPLAR=[
  {ad:"Müşteri ve satış",renk:"#1d6fb8",oge:[
   ["Müşteri Yönetimi","Müşteriler ve Ajanda","Müşteri kaydı, görüşme notları ve hatırlatma takvimi"],
   ["Portföy Yönetimi","Portföylerim","İlanlarınız, yetki süreleri ve mülk sahibi raporu"],
   ["İlan Asistanı","İlan Asistanı","Kayıtlı aramalarınıza düşen yeni ilanlar"],
   ["Değerleme","Değerleme","Mülkün tahmini piyasa değeri · test sürümü"]]},
  {ad:"Belge ve imza",renk:"#0d8195",oge:[
   ["EmlakAsistan","EmlakAsistan","Yetki, kira, kapora sözleşmesi doldurun, PDF alın"],
   ["PDF İmzala","PDF İmzala","Belgeyi gönderin, müşteri telefondan imzalasın"],
   ["TapuMatik","TapuMatik","Tapu harcı, masraflar ve net tutar hesabı"],
   ["PDF Arşivim","PDF Arşivim","Oluşturduğunuz tüm PDF'ler tek yerde"]]},
  {ad:"Saha ve tanıtım",renk:"#e8590c",oge:[
   ["Drone Çekim","Drone Çekim","Parselin üzerinde drone videosu oluşturun"]]},
  {ad:"Yönetim · yalnız size açık",renk:"#7c3aed",yonetim:true,oge:[
   ["Süper Yönetici Paneli","Süper Yönetici Paneli","Kullanıcılar, abonelikler, duyurular"],
   ["Portföy Fiyat Analizi","Portföy Fiyat Analizi","Haftalık fiyat değerlendirmesi ve mülk sahibi raporu"],
   ["Fatura Paneli","Fatura Paneli","Shopier satışları ve e-Arşiv imza"]]}
 ];
 function stil(){
  if(document.getElementById("anasayfaDuzenStil"))return;
  const s=document.createElement("style");s.id="anasayfaDuzenStil";
  const H='body[data-screen="home"] #homeView ';
  s.textContent=`
${H}.tools.homeMainTools.asGrupluk{display:block!important}
${H}.asGrup{margin:0 0 18px}
${H}.asGrup:not(:has(.tool:not([hidden]))){display:none}
${H}.asGrupBas{display:flex;align-items:center;gap:8px;margin:0 2px 9px;font:800 13px/1.2 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gr)}
${H}.asGrupBas::after{content:"";flex:1;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--gr),transparent)}
${H}.tools.homeMainTools .asIzgara{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
${H}.tools.homeMainTools .asIzgara .tool{display:grid!important;grid-template-columns:52px 1fr;grid-template-rows:auto auto;column-gap:13px;align-items:center;text-align:left;min-height:86px!important;padding:13px 14px!important;background-color:#fff!important;background-image:none!important;border:1px solid #d3e0ea!important;border-left:6px solid var(--gr)!important;border-bottom:4px solid #c3d4e1!important}
${H}.tools.homeMainTools .asIzgara .tool .tool-icon{grid-row:1/3;width:52px!important;height:52px!important;font-size:28px!important;display:flex!important;align-items:center;justify-content:center;border-radius:14px!important;margin:0!important;background:var(--grz)!important}
${H}.tools.homeMainTools .asIzgara .tool .tool-title{font-size:17px!important;font-weight:800!important;line-height:1.2!important;color:#10304f!important;margin:0!important;align-self:end}
${H}.tools.homeMainTools .asIzgara .tool .tool-desc{font-size:14px!important;line-height:1.35!important;color:#3f566b!important;margin:3px 0 0!important;align-self:start;opacity:1!important}
${H}.tools.homeMainTools .asIzgara .tool.yalnizBen{border-left-color:#7c3aed!important;background-color:#faf6ff!important}
${H}.tools.homeMainTools .asIzgara .tool.yalnizBen .tool-desc::after{display:none!important}
@media(max-width:640px){
 ${H}.tools.homeMainTools .asIzgara{grid-template-columns:1fr;gap:10px}
 ${H}.tools.homeMainTools .asIzgara .tool{min-height:74px!important;padding:11px 12px!important;grid-template-columns:46px 1fr}
 ${H}.tools.homeMainTools .asIzgara .tool .tool-icon{width:46px!important;height:46px!important;font-size:25px!important}
 ${H}.tools.homeMainTools .asIzgara .tool .tool-title{font-size:17px!important}
 ${H}.tools.homeMainTools .asIzgara .tool .tool-desc{font-size:14.5px!important}
}`;
  document.head.appendChild(s);
 }
 function kur(){
  const kap=document.querySelector("#homeView .tools.homeMainTools");
  if(!kap||kap.classList.contains("asGrupluk"))return;
  const tiles=[...kap.querySelectorAll(":scope > .tool")];if(tiles.length<5)return;
  const bul=a=>tiles.find(t=>(t.querySelector(".tool-title")?.textContent||"").trim().startsWith(a));
  stil();
  const kullanilan=new Set();
  const parca=document.createDocumentFragment();
  GRUPLAR.forEach(g=>{
   const bolum=document.createElement("div");bolum.className="asGrup";
   const acik=g.renk+"1f";
   bolum.style.setProperty("--gr",g.renk);bolum.style.setProperty("--grz",acik);
   bolum.innerHTML='<div class="asGrupBas">'+g.ad+'</div><div class="asIzgara"></div>';
   const iz=bolum.lastChild;
   g.oge.forEach(([anahtar,baslik,aciklama])=>{
    const t=bul(anahtar);if(!t||kullanilan.has(t))return;kullanilan.add(t);
    const b=t.querySelector(".tool-title"),d=t.querySelector(".tool-desc");
    if(b)b.textContent=baslik;if(d)d.textContent=aciklama;
    iz.appendChild(t);
   });
   if(iz.children.length)parca.appendChild(bolum);
  });
  // Listede olmayan yeni bir modül eklenirse kaybolmasın: "Diğer" grubuna.
  const kalan=tiles.filter(t=>!kullanilan.has(t));
  if(kalan.length){const b=document.createElement("div");b.className="asGrup";b.style.setProperty("--gr","#5b7186");b.style.setProperty("--grz","#5b71861f");b.innerHTML='<div class="asGrupBas">Diğer</div><div class="asIzgara"></div>';kalan.forEach(t=>b.lastChild.appendChild(t));parca.appendChild(b)}
  kap.prepend(parca);kap.classList.add("asGrupluk");
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",kur);else kur();
})();
