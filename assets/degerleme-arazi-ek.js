/* Değerleme: villa / müstakil eve ek arazi (zeytinlik, bahçe, bağ, tarla) ekleme — 1 Oca 2027.
   Engin: "villa hesaplıyoruz ama zeytinliği de var, onu da ilave özelliklere koyabilir miyiz".
   DeğerPlan'ın formüllerine dokunmaz: arazinin değerini gizli ikinci bir DeğerPlan kopyasında, aynı il/ilçe/mahalle ile
   "Tarla" modunda hesaplar ve sonucu ana hesaptaki "Ek değer (TL)" kutusuna yazar. Kullanıcının kendi yazdığı ek değer korunur. */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const TURLER=[["olive","Zeytinlik"],["olivefield","Zeytinli tarla"],["orchard","Meyve bahçesi"],["vine","Bağ"],["plain","Tarla"]];
const YAPI=new Set(["villa","house","flat","building","other"]);
const tl=n=>Math.round(n).toLocaleString("tr-TR")+" TL";
// "5.000" → 5000 (binlik nokta), "2,5" ve "2.5" → 2,5
const sayi=v=>{let s=String(v||"").trim().replace(/\s/g,"");if(/^\d+\.\d{1,2}$/.test(s))s=s.replace(".",",");s=s.replace(/\./g,"").replace(",",".");const n=Number(s);return Number.isFinite(n)?n:NaN};
let ekli=0,kalemler=[],gizli=null,html="";

function css(){
 if($("arEkStil"))return;
 const s=document.createElement("style");s.id="arEkStil";
 s.textContent=`#arEk{margin:10px 14px;padding:12px 14px;border:1px solid #cfe3d4;border-left:5px solid #3c8d4f;border-radius:12px;background:#f4fbf5;font-size:14px;color:#17354d}
#arEk[hidden]{display:none}#arEk summary{cursor:pointer;font-weight:800;color:#24643a}#arEk .arSatir{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-top:10px}
#arEk label{display:flex;flex-direction:column;gap:3px;font-size:12.5px;font-weight:700}#arEk input,#arEk select{font:inherit;padding:7px 9px;border:1px solid #b9cbd8;border-radius:8px;min-width:0}
#arEk input{width:120px}#arEk .arBtn{background:#2f7d45;color:#fff;border:0;border-radius:9px;padding:9px 14px;font-weight:800;cursor:pointer}
#arEk .arBtn.ikincil{background:#fff;color:#8a2a1a;border:1px solid #e0b4a8}#arEk .arNot{font-size:12px;color:#5b6b78;margin:8px 0 0}
#arEk ul{margin:8px 0 0;padding-left:18px}#arEk .arMsg{margin-top:8px;font-weight:700}`;
 document.head.appendChild(s);
}
function panel(){
 if($("arEk"))return $("arEk");
 css();
 const d=document.createElement("details");d.id="arEk";d.hidden=true;
 d.innerHTML=`<summary>🫒 Ek arazi ekle (zeytinlik, bahçe, bağ)</summary>
 <div class="arSatir">
  <label>Arazi türü<select id="arTur">${TURLER.map(([k,a])=>`<option value="${k}">${a}</option>`).join("")}</select></label>
  <label>Alan<input id="arAlan" inputmode="decimal" placeholder="Örn. 5000"></label>
  <label>Birim<select id="arBirim"><option value="1">m²</option><option value="1000">dönüm</option><option value="10000">hektar</option></select></label>
  <button type="button" class="arBtn" id="arEkle">Hesapla ve ekle</button>
  <button type="button" class="arBtn ikincil" id="arTemizle" hidden>Ek araziyi kaldır</button>
 </div>
 <div id="arListe"></div><div class="arMsg" id="arMsg" role="status"></div>
 <p class="arNot">Arazinin değeri aynı mahallenin tarla/zeytinlik fiyatıyla hesaplanır ve "Ek bilgiler" altındaki <b>Ek değer</b>e eklenir. Villanın arsasına zaten dahil olan bahçeyi yazmayın; yalnız ayrı parsel ya da arsa dışındaki araziyi ekleyin (iki kez sayılmasın).</p>`;
 const fr=$("frame");fr.parentNode.insertBefore(d,fr);
 $("arEkle").onclick=ekle;$("arTemizle").onclick=temizle;
 return d;
}
function anaPencere(){try{return $("frame").contentWindow}catch{return null}}
function exKutusu(w){try{return w.document.querySelector('[name=extra]')}catch{return null}}
function yaz(w,deger){
 const ex=exKutusu(w);if(!ex)return false;
 ex.value=deger>0?String(Math.round(deger)):"";
 ex.dispatchEvent(new w.Event("input",{bubbles:true}));ex.dispatchEvent(new w.Event("change",{bubbles:true}));
 try{const det=w.document.getElementById("extra");if(det&&deger>0)det.open=true}catch{}
 try{w.updateQuick?.()}catch{}
 return true;
}
function gizliHazir(){
 if(gizli&&gizli._hazir)return Promise.resolve(gizli.contentWindow);
 return new Promise((res,rej)=>{
  if(!html){rej(Error("Değerleme dosyası henüz yüklenmedi."));return}
  gizli=document.createElement("iframe");gizli.setAttribute("aria-hidden","true");gizli.tabIndex=-1;
  gizli.style.cssText="position:absolute;left:-9999px;top:0;width:800px;height:600px;visibility:hidden";
  const t=setTimeout(()=>rej(Error("Hesap motoru açılamadı.")),20000);
  // srcdoc eklemeden ÖNCE verilir; yoksa önce boş sayfa yüklenir ve "hazır" erken gelir.
  gizli.srcdoc=html;
  gizli.onload=()=>{
   const w=gizli.contentWindow;let n=0;
   const bekle=()=>{if(typeof w.showQuick==="function"&&typeof w.updateQuick==="function"){clearTimeout(t);gizli._hazir=true;res(w)}else if(++n<100)setTimeout(bekle,100)};
   bekle();
  };
  document.body.appendChild(gizli);
 });
}
function listeCiz(){
 $("arListe").innerHTML=kalemler.length?"<ul>"+kalemler.map(k=>`<li>${k.ad} · ${k.alanYazi} → <b>${tl(k.deger)}</b></li>`).join("")+"</ul>":"";
 $("arTemizle").hidden=!kalemler.length;
}
async function ekle(){
 const w=anaPencere();if(!w)return;
 const msg=$("arMsg");msg.style.color="";
 const alan=sayi($("arAlan").value),birim=Number($("arBirim").value)||1,tur=$("arTur").value;
 if(!(alan>0)){msg.textContent="Alanı yazın.";return}
 let f={};try{f=w.readForm()||{}}catch{}
 if(!f.place&&!f.town){msg.textContent="Önce villanın il, ilçe ve mahallesini seçin.";return}
 msg.textContent="⏳ Arazi değeri hesaplanıyor…";
 try{
  const g=await gizliHazir();
  g.showQuick({mode:"field",landUse:tur,city:f.city||"",town:f.town||"",place:f.place||"",size:String(alan),unit:String(birim)});
  const r=g.updateQuick();
  if(!r||r.error||!(r.total>0))throw Error(r&&r.error?String(r.error):"Bu mahalle için arazi fiyatı bulunamadı.");
  // Kullanıcının kendi yazdığı ek değeri koru: kutudaki tutardan bizim önceki eklediğimizi düş.
  const ex=exKutusu(w);const mevcut=sayi(ex&&ex.value)||0;const kendi=Math.max(0,mevcut-ekli);
  const ad=(TURLER.find(t=>t[0]===tur)||[,tur])[1];
  kalemler.push({ad,alanYazi:alan.toLocaleString("tr-TR")+" "+(birim===1?"m²":birim===1000?"dönüm":"hektar"),deger:r.total});
  ekli=kalemler.reduce((s,k)=>s+k.deger,0);
  yaz(w,kendi+ekli);listeCiz();
  msg.textContent="✅ "+ad+" eklendi: "+tl(r.total)+". Toplam değer güncellendi.";msg.style.color="#24643a";
  $("arAlan").value="";
 }catch(e){msg.textContent="Eklenemedi: "+(e&&e.message||e);msg.style.color="#a12a1a"}
}
function temizle(){
 const w=anaPencere();if(!w)return;
 const ex=exKutusu(w);const mevcut=sayi(ex&&ex.value)||0;
 yaz(w,Math.max(0,mevcut-ekli));ekli=0;kalemler=[];listeCiz();$("arMsg").textContent="Ek arazi kaldırıldı.";$("arMsg").style.color="";
}
function goster(){
 const w=anaPencere(),p=panel();let k="";
 try{k=w.readForm?.().kind||""}catch{}
 p.hidden=!YAPI.has(k);
}
function kur(){
 const fr=$("frame");if(!fr)return;
 fr.addEventListener("load",()=>{
  html=fr.srcdoc||"";panel();goster();
  try{const w=fr.contentWindow;["change","input","click"].forEach(ev=>w.document.addEventListener(ev,()=>setTimeout(goster,60),true))}catch{}
  // Tür değişince (ör. villadan tarlaya) eklenen arazi ana hesapta kalmasın diye uyarı yeter; kutuya dokunulmaz.
 });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",kur);else kur();
window.MulkmatikDegerlemeArazi={goster,temizle};
})();
