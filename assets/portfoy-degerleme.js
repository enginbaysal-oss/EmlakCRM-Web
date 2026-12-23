/* Mulkmatik • Portföy değerleme (23 Ara 2026, test: yalnız süper yönetici)
   Portföylerim kartlarına "📊 Değerle" düğmesi ekler; degerleme.html'i portföy bilgileriyle açar.
   Değerleme sayfasında "Sonucu portföye kaydet" denince sonuç localStorage'a bırakılır
   (mulkmatik_degerleme_sonuc_v1); bu betik onu alıp p.valuation'a yazar ve geçmişe not düşer.
   Görünürlük: index.html süper yönetici için mulkmatik_degerleme_test_v1 bayrağını koyar.
   portfoy-rapor.html'in ana betiğinden SONRA yüklenir; db, save, drawCards, id, today oradan gelir. */
(()=>{
 "use strict";
 if(typeof db==="undefined"||typeof drawCards!=="function"||typeof save!=="function")return;
 const BAYRAK="mulkmatik_degerleme_test_v1",HANDOFF="mulkmatik_degerleme_sonuc_v1";
 const acik=()=>{try{return localStorage.getItem(BAYRAK)==="1"}catch{return false}};
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[c]);
 const tl=n=>Number(n||0).toLocaleString("tr-TR",{maximumFractionDigits:0})+" TL";
 const trTarih=s=>{const [y,m,d]=String(s||"").slice(0,10).split("-");return d?d+"."+m+"."+y:""};
 const yeniId=()=>typeof id==="function"?id():String(Date.now())+Math.random().toString(36).slice(2,7);
 const bugun=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);

 function konum(p){
  const parts=String(p.location||"").split(/\s*[,/]\s*/).map(x=>x.trim()).filter(Boolean);
  // "Mahalle, İlçe, İl" ya da "İl / İlçe / Mahalle" yazımlarının ikisi de görülüyor: il adı bilinenlerdense başa alınır.
  let il=p.city||"",ilce=p.district||"",mah=p.neighborhood||"";
  if(!il&&!ilce&&parts.length){
   const iller=/^(manisa|izmir|i̇zmir|istanbul|i̇stanbul|ankara|aydın|denizli|balıkesir|muğla|uşak|kütahya|bursa|antalya)$/i;
   const sira=iller.test(parts[parts.length-1])&&!iller.test(parts[0])?parts.slice().reverse():parts;
   [il,ilce,mah]=[sira[0]||"",sira[1]||"",sira[2]||""];
  }
  return {il,ilce,mah:mah.replace(/\s*(mah(\.|allesi)?|mh\.?)\s*$/i,"")};
 }
 // Başlıktaki alan: "3.400 m²", "117 m2", "5 dönüm", "2,5 dekar", "1,2 hektar". Birim DeğerPlan'a ayrı gider (1 / 1000 / 10000).
 function alan(p){
  const t=String([p.title,p.rooms,p.area,p.size].filter(Boolean).join(" "));
  const sayi="(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?)";
  const m=t.match(new RegExp(sayi+"\\s*(m²|m2|metrekare|dönüm|donum|dekar|hektar|ha)(?![\\p{L}\\d])","iu"));
  if(!m)return {size:"",unit:""};
  let n=m[1];if(/\.\d{3}(\D|$)/.test(n))n=n.replace(/\./g,"");
  const b=m[2].toLocaleLowerCase("tr-TR");
  return {size:n,unit:/hektar|^ha$/.test(b)?"10000":/dönüm|donum|dekar/.test(b)?"1000":"1"};
 }
 function arazi(p){
  const t=[p.propertyType,p.title].join(" ").toLocaleLowerCase("tr-TR");
  if(/zeytinli\s*tarla/.test(t))return "olivefield";
  if(/zeytin/.test(t))return "olive";
  if(/\bbağ\b|bağ\s|üzüm/.test(t))return "vine";
  if(/meyve|bahçe/.test(t))return "orchard";
  return "";
 }
 function link(p){
  const k=konum(p),a=alan(p),u=new URLSearchParams({pid:String(p.id),baslik:p.title||"",tur:p.propertyType||p.title||"",il:k.il,ilce:k.ilce,mah:k.mah,m2:a.size,birim:a.unit,arazi:arazi(p)});
  return "degerleme.html?"+u.toString();
 }
 function kartlaraEkle(){
  if(!acik())return;
  for(const card of document.querySelectorAll("#portfolioCards article.pCard[data-portfolio-card]")){
   const p=db.portfolios.find(x=>String(x.id)===card.dataset.portfolioCard);if(!p)continue;
   const det=card.querySelector(".pDetails");if(!det||det.querySelector(".pDeger"))continue;
   const v=p.valuation,row=document.createElement("span");row.className="pDeger";
   row.innerHTML='<a href="'+esc(link(p))+'" data-degerle>📊 '+(v?'Yeniden değerle':'Değerle')+'</a>'+
    (v?'<small>Değer: <b>'+esc(tl(v.total))+'</b>'+(v.rate?' · '+esc(Number(v.rate).toLocaleString("tr-TR"))+' TL/m²':'')+' · '+esc(trTarih(v.date))+'</small>':'');
   det.appendChild(row);
  }
 }
 function sonucuAl(){
  let r=null;try{r=JSON.parse(localStorage.getItem(HANDOFF)||"null")}catch{}
  if(!r||!r.pid)return;
  const p=db.portfolios.find(x=>String(x.id)===String(r.pid));
  try{localStorage.removeItem(HANDOFF)}catch{}
  if(!p||!(r.total>0))return;
  p.valuation={total:r.total,rate:r.rate||null,area:r.area||null,kind:r.kindLabel||r.kind||"",place:r.place||"",confidence:r.confidence||"",date:r.date||bugun(),source:"DeğerPlan"};
  if(!Array.isArray(p.acts))p.acts=[];
  p.acts.push({id:yeniId(),date:bugun(),type:"Değerleme",note:"DeğerPlan değerlemesi: "+tl(r.total)+(r.rate?" ("+Number(r.rate).toLocaleString("tr-TR")+" TL/m²"+(r.area?", "+r.area+" m²":"")+")":"")+(r.confidence?" · güven: "+r.confidence:"")});
  save();drawCards();
 }
 document.addEventListener("click",e=>{if(e.target.closest("#portfolioCards [data-degerle]"))e.stopPropagation()},true);
 const asil=drawCards;
 // eslint-disable-next-line no-global-assign
 drawCards=function(){const r=asil.apply(this,arguments);try{kartlaraEkle()}catch(_){}return r};
 const kartlar=document.getElementById("portfolioCards");
 if(kartlar)new MutationObserver(()=>{try{kartlaraEkle()}catch(_){}}).observe(kartlar,{childList:true});
 window.addEventListener("pageshow",sonucuAl);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)sonucuAl()});
 window.addEventListener("storage",e=>{if(e.key===HANDOFF&&e.newValue)sonucuAl()});
 const stil=document.createElement("style");
 stil.textContent=".pDeger{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px}.pDeger a{background:#fff4e6;border:1px solid #f3cf9e;color:#8a4b08;border-radius:8px;padding:5px 9px;font-weight:700;font-size:13px;text-decoration:none}.pDeger small{color:#4c6278}@media print{.pDeger{display:none!important}}";
 document.head.appendChild(stil);
 sonucuAl();kartlaraEkle();
})();
