/* Değerleme: ek özellikler — 1 Oca 2027 (Engin).
   1) Ek arazi (zeytinlik, bahçe, bağ, tarla): gizli ikinci DeğerPlan kopyasında aynı il/ilçe/mahalleyle "Tarla" modunda hesaplanır.
   2) Güneş enerji sistemi: kurulu güç (kW) × birim maliyet (varsayılan 30.000 TL/kW, değiştirilebilir) × kalan ömür payı (25 yıl, doğrusal).
   3) Ticari izin: kullanıcının yazdığı oran (%) × ek değerler hariç ana değer.
   Hepsi ana hesaptaki "Ek değer (TL)" kutusuna eklenir. DeğerPlan'ın formüllerine dokunmaz. Kullanıcının elle yazdığı ek değer korunur. */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const TURLER=[["olive","Zeytinlik"],["olivefield","Zeytinli tarla"],["orchard","Meyve bahçesi"],["vine","Bağ"],["plain","Tarla"]];
const YAPI=new Set(["villa","house","flat","building","other"]);
const GES_BIRIM=30000, GES_OMUR=25;
const tl=n=>Math.round(n).toLocaleString("tr-TR")+" TL";
// "5.000" → 5000 (binlik nokta), "2,5" ve "2.5" → 2,5
const sayi=v=>{let s=String(v||"").trim().replace(/\s/g,"").replace(/TL$/i,"");if(/^\d+\.\d{1,2}$/.test(s))s=s.replace(".",",");s=s.replace(/\./g,"").replace(",",".");const n=Number(s);return Number.isFinite(n)?n:NaN};
let ekli=0,kalemler=[],gizli=null,html="";

function css(){
 if($("arEkStil"))return;
 const s=document.createElement("style");s.id="arEkStil";
 s.textContent=`#arEk{margin:10px 14px;padding:12px 14px;border:1px solid #cfe3d4;border-left:5px solid #3c8d4f;border-radius:12px;background:#f4fbf5;font-size:14px;color:#17354d}
#arEk[hidden]{display:none}#arEk>summary{cursor:pointer;font-weight:800;color:#24643a}#arEk .arBolum{margin-top:12px;padding-top:10px;border-top:1px dashed #cfe3d4}
#arEk .arBaslik{font-weight:800;font-size:13.5px}#arEk .arSatir{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-top:6px}
#arEk label{display:flex;flex-direction:column;gap:3px;font-size:12.5px;font-weight:700}#arEk input,#arEk select{font:inherit;padding:7px 9px;border:1px solid #b9cbd8;border-radius:8px;min-width:0;background:#fff}
#arEk input{width:110px}#arEk .arBtn{background:#2f7d45;color:#fff;border:0;border-radius:9px;padding:9px 14px;font-weight:800;cursor:pointer}
#arEk .arBtn.ikincil{background:#fff;color:#8a2a1a;border:1px solid #e0b4a8}#arEk .arNot{font-size:12px;color:#5b6b78;margin:6px 0 0}
#arEk .arOn{font-size:12.5px;color:#24643a;font-weight:700;margin-top:6px}
#arEk ul{margin:10px 0 0;padding-left:18px}#arEk li button{margin-left:6px;border:0;background:none;color:#a12a1a;cursor:pointer;font-weight:800}
#arEk .arMsg{margin-top:8px;font-weight:700}`;
 document.head.appendChild(s);
}
function panel(){
 if($("arEk"))return $("arEk");
 css();
 const d=document.createElement("details");d.id="arEk";d.hidden=true;
 d.innerHTML=`<summary>➕ Ek özellikler (zeytinlik/bahçe, güneş enerjisi, ticari izin)</summary>
 <div class="arBolum"><div class="arBaslik">🫒 Ek arazi</div>
  <div class="arSatir">
   <label>Arazi türü<select id="arTur">${TURLER.map(([k,a])=>`<option value="${k}">${a}</option>`).join("")}</select></label>
   <label>Alan<input id="arAlan" inputmode="decimal" placeholder="Örn. 5000"></label>
   <label>Birim<select id="arBirim"><option value="1">m²</option><option value="1000">dönüm</option><option value="10000">hektar</option></select></label>
   <button type="button" class="arBtn" id="arEkle">Hesapla ve ekle</button>
  </div>
  <p class="arNot">Aynı mahallenin tarla/zeytinlik fiyatıyla hesaplanır. Villanın arsasına zaten dahil olan bahçeyi yazmayın (iki kez sayılmasın).</p>
 </div>
 <div class="arBolum"><div class="arBaslik">☀️ Güneş enerji sistemi</div>
  <div class="arSatir">
   <label>Kurulu güç (kW)<input id="gesKw" inputmode="decimal" placeholder="Örn. 10"></label>
   <label>Sistem yaşı (yıl)<input id="gesYas" inputmode="decimal" placeholder="0"></label>
   <label>Birim maliyet (TL/kW)<input id="gesBirim" inputmode="decimal" value="${GES_BIRIM.toLocaleString("tr-TR")}"></label>
   <label>Eklenecek tutar (TL)<input id="gesTutar" inputmode="decimal" placeholder="hesaplanır"></label>
   <button type="button" class="arBtn" id="gesEkle">Ekle</button>
  </div>
  <p class="arNot">Tutar = güç × birim maliyet × kalan ömür payı (panel ömrü ${GES_OMUR} yıl). Birim maliyet 2026 bataryasız ev sistemi ortalamasıdır; bataryalıysa ya da faturası varsa tutarı elle düzeltin.</p>
 </div>
 <div class="arBolum"><div class="arBaslik">🏪 Ticari izin (ruhsat / ticari kullanım)</div>
  <div class="arSatir">
   <label>Değere etkisi (%)<input id="tiOran" inputmode="decimal" placeholder="Örn. 10"></label>
   <label>Açıklama<input id="tiNot" style="width:180px" placeholder="Örn. pansiyon ruhsatı"></label>
   <button type="button" class="arBtn" id="tiEkle">Ekle</button>
  </div>
  <div class="arOn" id="tiOn"></div>
  <p class="arNot">Oranı bölgeye ve izin türüne göre siz belirleyin; ek değerler hariç ana değere uygulanır.</p>
 </div>
 <div id="arListe"></div>
 <div class="arSatir"><button type="button" class="arBtn ikincil" id="arTemizle" hidden>Tüm ek özellikleri kaldır</button></div>
 <div class="arMsg" id="arMsg" role="status"></div>`;
 const fr=$("frame");fr.parentNode.insertBefore(d,fr);
 $("arEkle").onclick=araziEkle;$("gesEkle").onclick=gesEkle;$("tiEkle").onclick=tiEkle;$("arTemizle").onclick=temizle;
 ["gesKw","gesYas","gesBirim"].forEach(id=>$(id).addEventListener("input",gesOn));
 $("tiOran").addEventListener("input",tiOnizle);
 $("arListe").addEventListener("click",e=>{const b=e.target.closest("button[data-i]");if(b)kalemSil(Number(b.dataset.i))});
 d.addEventListener("toggle",tiOnizle);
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
function msg(t,renk){const m=$("arMsg");m.textContent=t;m.style.color=renk||""}
function kendiEk(w){const ex=exKutusu(w);return Math.max(0,(sayi(ex&&ex.value)||0)-ekli)}
function kalemEkle(k){
 const w=anaPencere();if(!w)return false;
 const kendi=kendiEk(w);kalemler.push(k);ekli=kalemler.reduce((s,x)=>s+x.deger,0);
 yaz(w,kendi+ekli);listeCiz();tiOnizle();
 msg("✅ "+k.ad+" eklendi: "+tl(k.deger)+". Toplam değer güncellendi.","#24643a");return true;
}
function kalemSil(i){
 const w=anaPencere();if(!w||!kalemler[i])return;
 const kendi=kendiEk(w);const k=kalemler.splice(i,1)[0];ekli=kalemler.reduce((s,x)=>s+x.deger,0);
 yaz(w,kendi+ekli);listeCiz();tiOnizle();msg(k.ad+" kaldırıldı.");
}
function temizle(){
 const w=anaPencere();if(!w)return;
 const kendi=kendiEk(w);ekli=0;kalemler=[];yaz(w,kendi);listeCiz();tiOnizle();msg("Ek özellikler kaldırıldı.");
}
function listeCiz(){
 $("arListe").innerHTML=kalemler.length?"<ul>"+kalemler.map((k,i)=>`<li>${k.ad}${k.detay?" · "+k.detay:""} → <b>${tl(k.deger)}</b><button type="button" data-i="${i}" title="Kaldır" aria-label="Kaldır">✕</button></li>`).join("")+`</ul><div class="arOn">Ek özellikler toplamı: ${tl(ekli)}</div>`:"";
 $("arTemizle").hidden=!kalemler.length;
}
// — Ek arazi —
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
async function araziEkle(){
 const w=anaPencere();if(!w)return;
 const alan=sayi($("arAlan").value),birim=Number($("arBirim").value)||1,tur=$("arTur").value;
 if(!(alan>0)){msg("Alanı yazın.","#a12a1a");return}
 let f={};try{f=w.readForm()||{}}catch{}
 if(!f.place&&!f.town){msg("Önce villanın il, ilçe ve mahallesini seçin.","#a12a1a");return}
 msg("⏳ Arazi değeri hesaplanıyor…");
 try{
  const g=await gizliHazir();
  g.showQuick({mode:"field",landUse:tur,city:f.city||"",town:f.town||"",place:f.place||"",size:String(alan),unit:String(birim)});
  const r=g.updateQuick();
  if(!r||r.error||!(r.total>0))throw Error(r&&r.error?String(r.error):"Bu mahalle için arazi fiyatı bulunamadı.");
  const ad=(TURLER.find(t=>t[0]===tur)||[,tur])[1];
  kalemEkle({ad,detay:alan.toLocaleString("tr-TR")+" "+(birim===1?"m²":birim===1000?"dönüm":"hektar"),deger:r.total});
  $("arAlan").value="";
 }catch(e){msg("Eklenemedi: "+(e&&e.message||e),"#a12a1a")}
}
// — Güneş enerji sistemi —
function gesHesap(){
 const kw=sayi($("gesKw").value),yas=Math.max(0,sayi($("gesYas").value)||0),birim=sayi($("gesBirim").value);
 if(!(kw>0)||!(birim>0))return null;
 const pay=Math.max(0,1-yas/GES_OMUR);
 return {kw,yas,pay,deger:kw*birim*pay};
}
function gesOn(){const h=gesHesap();$("gesTutar").value=h?Math.round(h.deger).toLocaleString("tr-TR"):"";}
function gesEkle(){
 const h=gesHesap();const tutar=sayi($("gesTutar").value);
 if(!(tutar>0)){msg(h&&h.pay===0?`Sistem ${GES_OMUR} yaşını geçmiş; tutarı elle yazın.`:"Kurulu gücü (kW) ya da eklenecek tutarı yazın.","#a12a1a");return}
 const detay=h?`${h.kw.toLocaleString("tr-TR")} kW${h.yas?", "+h.yas.toLocaleString("tr-TR")+" yaşında":""}`:"elle yazılan tutar";
 if(kalemEkle({ad:"Güneş enerji sistemi",detay,deger:tutar})){["gesKw","gesYas","gesTutar"].forEach(id=>$(id).value="")}
}
// — Ticari izin —
function anaDeger(){
 const w=anaPencere();let t=0;try{t=w.updateQuick()?.total||0}catch{}
 const ex=exKutusu(w);return Math.max(0,t-(sayi(ex&&ex.value)||0));
}
function tiOnizle(){
 const el=$("tiOn");if(!el)return;
 const o=sayi($("tiOran").value),ana=anaDeger();
 el.textContent=ana>0?(o>0?`Ana değer ${tl(ana)} × %${o.toLocaleString("tr-TR")} = ${tl(ana*o/100)}`:`Ana değer (ek değerler hariç): ${tl(ana)}`):"";
}
function tiEkle(){
 const o=sayi($("tiOran").value),ana=anaDeger();
 if(!(o>0)){msg("Ticari iznin değere etkisini (%) yazın.","#a12a1a");return}
 if(o>100){msg("Oran %100'den büyük olamaz.","#a12a1a");return}
 if(!(ana>0)){msg("Önce ana değeri hesaplayın (alan ve konum).","#a12a1a");return}
 const not=$("tiNot").value.trim().slice(0,60);
 if(kalemEkle({ad:"Ticari izin",detay:"%"+o.toLocaleString("tr-TR")+(not?" · "+not.replace(/[<>&"]/g,""):""),deger:ana*o/100})){$("tiOran").value="";$("tiNot").value=""}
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
  try{const w=fr.contentWindow;["change","input","click"].forEach(ev=>w.document.addEventListener(ev,()=>setTimeout(()=>{goster();tiOnizle()},60),true))}catch{}
 });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",kur);else kur();
window.MulkmatikDegerlemeArazi={goster,temizle};
})();
