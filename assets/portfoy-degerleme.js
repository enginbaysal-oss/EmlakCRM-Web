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
  // Başlıkta m² yoksa son değerlemede girilen alan (m²) ön dolar; sayfa bunu "son değerlemeden" diye belirtir.
  const k=konum(p);let a=alan(p);const onceki=!a.size&&Number(p.valuation?.area)>0;
  if(onceki)a={size:String(p.valuation.area).replace(".",","),unit:"1"};
  const u=new URLSearchParams({pid:String(p.id),baslik:p.title||"",tur:p.propertyType||p.title||"",il:k.il,ilce:k.ilce,mah:k.mah,m2:a.size,birim:a.unit,arazi:arazi(p)});
  if(onceki)u.set("alan","onceki");
  // RE/MAX ilan numarası: değerleme sayfası m², yaş, kat vb. bilgileri ilandan okur.
  const no=[p.listingUrl,p.title,p.importedFrom,...(Array.isArray(p.sites)?p.sites.map(x=>typeof x==="string"?x:(x&&(x.url||x.link))||""):[])].join(" ").match(/\bP\d{6,12}\b/i);
  if(no)u.set("pno",no[0].toUpperCase());
  return "degerleme.html?"+u.toString();
 }
 // İlan fiyatının değerleme aralığına göre yeri: Ucuz (alt sınırın altı) · Piyasa (aralık içi) · Pahalı (üst sınırın üstü).
 // Aralık güven düzeyinden: yüksek ±%12, orta ±%18, düşük ±%30 (DeğerPlan'ın güven aralıklarıyla uyumlu).
 const fiyatOf=p=>{const n=typeof parse==="function"?parse(p.price):Number(String(p.price||"").replace(/\./g,"").replace(",","."));return Number.isFinite(n)&&n>0?n:0};
 function aralik(v){
  if(v.low>0&&v.high>v.low)return [v.low,v.high];
  const g=String(v.confidence||"").toLocaleLowerCase("tr-TR"),s=/yüksek|high/.test(g)?.12:/düşük|low/.test(g)?.30:.18;
  return [v.total*(1-s),v.total*(1+s)];
 }
 function barHtml(p){
  const v=p.valuation,fiyat=fiyatOf(p);if(!v||!(v.total>0))return "";
  const [lo,hi]=aralik(v),min=lo*0.75,max=hi*1.25,yuzde=x=>Math.max(1,Math.min(99,(x-min)/(max-min)*100));
  const kisa=n=>n>=1e6?(n/1e6).toLocaleString("tr-TR",{maximumFractionDigits:2})+" M":Math.round(n/1e3).toLocaleString("tr-TR")+" B";
  let durum="",ton="";
  if(fiyat){const f=(fiyat/v.total-1)*100,ft=(f>0?"+":f<0?"−":"")+"%"+Math.abs(Math.round(f)).toLocaleString("tr-TR");
   if(fiyat<lo){durum="Ucuz · ilan fiyatı değerin %"+Math.abs(Math.round(f)).toLocaleString("tr-TR")+" altında";ton="ucuz"}
   else if(fiyat>hi){durum="Pahalı · ilan fiyatı değerin %"+Math.abs(Math.round(f)).toLocaleString("tr-TR")+" üstünde";ton="pahali"}
   else{durum="Piyasa seviyesinde · değere göre "+ft;ton="orta"}}
  else durum="İlan fiyatı girilmemiş; yalnız değer gösteriliyor";
  const a=yuzde(lo),b=yuzde(hi);
  return '<div class="dBar" title="Değer aralığı '+esc(tl(lo))+' – '+esc(tl(hi))+'">'+
   '<div class="dBarSerit" style="--a:'+a+'%;--b:'+b+'%"><span class="dTik" style="left:'+yuzde(v.total)+'%" title="Değer: '+esc(tl(v.total))+'"></span>'+
   (fiyat?'<span class="dIsaret '+ton+'" style="left:'+yuzde(fiyat)+'%" title="İlan fiyatı: '+esc(tl(fiyat))+'"><b>▼</b></span>':'')+'</div>'+
   '<div class="dBarEtiket"><span>Ucuz</span><span>Piyasa '+esc(kisa(lo))+' – '+esc(kisa(hi))+'</span><span>Pahalı</span></div>'+
   '<div class="dBarDurum '+ton+'">'+esc(durum)+'</div><div class="dBarEtiket" style="justify-content:flex-start;gap:12px"><span>▼ ilan fiyatı</span><span>┃ değerleme</span></div></div>';
 }
 // 31 Ara: yanlış türle kaydedilmiş değerlemeyi tespit et (yalnız uyarır; kaydı silmez/değiştirmez).
 function turUyusmazligi(p){
  const T=window.MulkmatikDegerlemeTur,v=p&&p.valuation;if(!T||!v||!(v.total>0)||!T.uyusmazlik)return null;
  return T.uyusmazlik(p.propertyType||"",p.title||"",v.kind);
 }
 window.MulkmatikDegerlemeKontrol=function(){
  return (db.portfolios||[]).map(p=>({p,u:turUyusmazligi(p)})).filter(x=>x.u).map(x=>({id:x.p.id,baslik:x.p.title,tur:x.p.propertyType,kayitliTur:x.u.kayitli,olmasiGereken:x.u.beklenen,tip:x.u.tip,deger:x.p.valuation.total,tarih:x.p.valuation.date}));
 };
 function kartlaraEkle(){
  if(!acik())return;
  for(const card of document.querySelectorAll("#portfolioCards article.pCard[data-portfolio-card]")){
   const p=db.portfolios.find(x=>String(x.id)===card.dataset.portfolioCard);if(!p)continue;
   const det=card.querySelector(".pDetails");if(!det||det.querySelector(".pDeger"))continue;
   const v=p.valuation,row=document.createElement("span");row.className="pDeger";
   row.innerHTML='<a href="'+esc(link(p))+'" data-degerle>📊 '+(v?'Yeniden değerle':'Değerle')+'</a>'+
    (v?'<small>Değer: <b>'+esc(tl(v.total))+'</b>'+(v.rate?' · '+esc(Number(v.rate).toLocaleString("tr-TR"))+' TL/m²':'')+' · '+esc(trTarih(v.date))+'</small>':'');
   det.appendChild(row);
   const u=turUyusmazligi(p);
   if(u){const w=document.createElement("div");w.className="dTurUyari";w.style.cssText="margin:6px 0;padding:8px 10px;border-radius:9px;background:#fff4e6;border:1px solid #f0b45a;color:#7a3d00;font-size:13px;line-height:1.4";
    w.innerHTML="⚠️ Bu değer <b>"+esc(u.kayitli)+"</b> olarak hesaplanmış, portföy türü <b>"+esc(u.beklenen)+"</b>. Sonuç yanlış olabilir; lütfen <b>Yeniden değerle</b> ile doğru türü seçerek hesaplayın. (Eski kayıt silinmedi.)";
    det.appendChild(w)}
   if(v){const d=document.createElement('div');d.innerHTML=barHtml(p);if(d.firstChild)det.appendChild(d.firstChild)}
  }
 }
 function sonucuAl(){
  let r=null;try{r=JSON.parse(localStorage.getItem(HANDOFF)||"null")}catch{}
  if(!r||!r.pid)return;
  const p=db.portfolios.find(x=>String(x.id)===String(r.pid));
  try{localStorage.removeItem(HANDOFF)}catch{}
  if(!p||!(r.total>0))return;
  p.valuation={low:r.low||null,high:r.high||null,total:r.total,rate:r.rate||null,area:r.area||null,kind:r.kindLabel||r.kind||"",place:r.place||"",confidence:r.confidence||"",date:r.date||bugun(),source:"DeğerPlan"};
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
 stil.textContent=".pDeger{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px}.pDeger a{background:#fff4e6;border:1px solid #f3cf9e;color:#8a4b08;border-radius:8px;padding:5px 9px;font-weight:700;font-size:13px;text-decoration:none}.pDeger small{color:#4c6278}.dBar{margin:22px 0 2px;width:100%}.dBarSerit{position:relative;height:12px;border-radius:7px;background:linear-gradient(90deg,#2f9e62 0,#2f9e62 var(--a),#e9b949 var(--a),#e9b949 var(--b),#d64545 var(--b),#d64545 100%);opacity:.9}.dTik{position:absolute;top:-3px;width:2px;height:18px;background:#17324d;transform:translateX(-1px)}.dIsaret{position:absolute;top:-17px;transform:translateX(-50%);font-size:14px;line-height:1;color:#17324d}.dIsaret.ucuz{color:#1f7a49}.dIsaret.orta{color:#9a6b00}.dIsaret.pahali{color:#b42323}.dBarEtiket{display:flex;justify-content:space-between;font-size:11px;color:#5b6f84;margin-top:3px}.dBarDurum{font-size:12.5px;font-weight:700;margin-top:2px}.dBarDurum.ucuz{color:#1f7a49}.dBarDurum.orta{color:#8a6100}.dBarDurum.pahali{color:#b42323}@media print{.pDeger,.dBar{display:none!important}}";
 document.head.appendChild(stil);
 sonucuAl();kartlaraEkle();
})();
