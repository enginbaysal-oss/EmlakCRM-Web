/* Mulkmatik • Portföy konumu (21 Ara 2026)
   Portföylerim kartlarına "Konumu göster" (küçük harita) ve "Yol tarifi" ekler.
   Konum p.geo = {lat, lng} olarak portföy kaydında tutulur (cihazda + portföy bulut yedeğinde).
   Konum girilmemişse kartta konum yazısıyla yaklaşık arama yapılır.
   portfoy-rapor.html'in ana betiğinden SONRA yüklenir; db, pid, current, save, drawCards oradan gelir. */
(()=>{
 "use strict";
 if(typeof db==="undefined"||typeof current!=="function"||typeof drawCards!=="function")return;
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[c]);
 const ok=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180&&!(lat===0&&lng===0);
 const fix=n=>Math.round(n*1e6)/1e6;

 // Google Haritalar linkinden ya da "38.61, 27.43" gibi yazıdan koordinat çıkarır.
 function parseGeo(text){
  let s=String(text||"").trim();if(!s)return null;
  try{s=decodeURIComponent(s)}catch(_){}
  const num="(-?\\d{1,3}(?:[.,]\\d+)?)";
  const pats=[
   new RegExp("!3d"+num+"!4d"+num),                     // yer işareti (en doğru)
   new RegExp("[?&](?:q|query|destination|ll|sll|daddr|center|coordinate)=(?:loc:)?"+num+"\\s*,\\s*"+num),
   new RegExp("@"+num+","+num),                          // harita merkezi
   new RegExp("^\\s*"+num+"\\s*[,;\\s]\\s*"+num+"\\s*$")  // düz koordinat
  ];
  for(const re of pats){
   const m=s.match(re);if(!m)continue;
   const lat=Number(m[1].replace(",",".")),lng=Number(m[2].replace(",","."));
   if(ok(lat,lng))return {lat:fix(lat),lng:fix(lng)};
  }
  return null;
 }
 const geoOf=p=>p&&p.geo&&ok(Number(p.geo.lat),Number(p.geo.lng))?{lat:Number(p.geo.lat),lng:Number(p.geo.lng)}:null;
 const geoText=g=>g?g.lat.toFixed(6)+", "+g.lng.toFixed(6):"";
 const embedUrl=(p,g)=>"https://maps.google.com/maps?output=embed&z="+(g?16:13)+"&t=h&q="+encodeURIComponent(g?g.lat+","+g.lng:String(p.location||""));
 // iPhone/iPad (ve Mulkmatik iOS uygulaması): Apple Haritalar; diğerleri: Google Haritalar.
 const iOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)||document.documentElement.classList.contains("ios-app");
 const hedef=(p,g)=>g?g.lat+","+g.lng:String(p.location||"");
 const googleRoute=(p,g)=>"https://www.google.com/maps/dir/?api=1&travelmode=driving&destination="+encodeURIComponent(hedef(p,g));
 const appleRoute=(p,g)=>"https://maps.apple.com/?dirflg=d&daddr="+encodeURIComponent(hedef(p,g));
 const routeUrl=(p,g)=>iOS?appleRoute(p,g):googleRoute(p,g);
 const googleOpen=(p,g)=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(hedef(p,g));
 const appleOpen=(p,g)=>g?"https://maps.apple.com/?ll="+g.lat+","+g.lng+"&q="+encodeURIComponent(p.title||"Portföy"):"https://maps.apple.com/?q="+encodeURIComponent(hedef(p,g));
 const openUrl=(p,g)=>iOS?appleOpen(p,g):googleOpen(p,g);

 const css=document.createElement("style");
 css.textContent=`
 .pKonum{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}
 .pKonum button,.pKonum a{font:600 13px system-ui;padding:5px 10px;border-radius:8px;border:1px solid #b8d4ea;background:#eef6fd;color:#14568f;text-decoration:none;cursor:pointer}
 .pKonum a.yol{background:#e5f3ec;border-color:#a9d6bd;color:#155d38}
 .pKonum small{color:#7a8a99;font-size:11px}
 .pKonumHarita{margin:8px 0 2px;border-radius:10px;overflow:hidden;border:1px solid #d0dfed}
 .pKonumHarita iframe{display:block;width:100%;height:240px;border:0}
 .konumAlan{grid-column:1/-1;border:1px dashed #b8d4ea;border-radius:10px;padding:10px;background:#f7fbff}
 .konumAlan .satir{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
 .konumAlan input{flex:1 1 260px;min-width:0}
 .konumAlan button{padding:7px 10px}
 .konumAlan .durum{font-size:12px;color:#4b6378;margin-top:6px;min-height:1em}
 .konumAlan iframe{display:block;width:100%;height:200px;border:0;border-radius:8px;margin-top:8px}
 @media print{.pKonum,.pKonumHarita,.konumAlan{display:none!important}}`;
 document.head.appendChild(css);

 // ---- Form alanı (yeni portföy + düzenleme) ----
 function konumAlani(prefix,anchorId){
  const anchor=$(anchorId)?.closest("div");if(!anchor||$(prefix+"Geo"))return;
  const box=document.createElement("div");box.className="konumAlan full";
  box.innerHTML='<label>📍 Harita konumu <small>(isteğe bağlı)</small></label>'+
   '<div class="satir"><input id="'+prefix+'Geo" placeholder="Google Haritalar linki ya da 38.6123, 27.4291" autocomplete="off">'+
   '<button type="button" class="light" data-konum-burasi>📡 Bulunduğum yer</button>'+
   '<button type="button" class="light" data-konum-ara>🔎 Haritada bul</button>'+
   '<button type="button" class="light" data-konum-sil>Temizle</button></div>'+
   '<div class="durum" role="status"></div><iframe hidden loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Konum önizleme"></iframe>';
  anchor.after(box);
  const input=box.querySelector("input"),durum=box.querySelector(".durum"),frame=box.querySelector("iframe");
  const goster=()=>{
   const raw=input.value.trim(),g=parseGeo(raw);
   if(!raw){durum.textContent="Konum girilmedi. Kartta ilan konum yazısıyla yaklaşık arama yapılır.";frame.hidden=true;return}
   if(g){durum.textContent="✓ Konum: "+geoText(g);frame.src=embedUrl({},g);frame.hidden=false}
   else{durum.textContent=/goo\.gl|maps\.app/i.test(raw)?"Kısa link okunamıyor. Google Haritalar'da noktaya dokunup koordinatı (38.61…, 27.43…) kopyalayın ya da tarayıcıdaki uzun linki yapıştırın.":"Koordinat bulunamadı. Örnek: 38.6123, 27.4291";frame.hidden=true}
  };
  input.addEventListener("input",goster);input.addEventListener("change",goster);
  box.querySelector("[data-konum-sil]").onclick=()=>{input.value="";goster()};
  box.querySelector("[data-konum-ara]").onclick=()=>{
   const yer=(prefix==="e"?$("eLocation"):$("loc"))?.value||"";
   window.open(iOS?"https://maps.apple.com/?q="+encodeURIComponent(yer||"Manisa"):"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(yer||"Manisa"),"_blank","noopener");
   durum.textContent=iOS?"Apple Haritalar'da mülkün üstüne basılı tutun, iğneye dokunup koordinatı kopyalayın ve buraya yapıştırın.":"Haritada mülkün üstüne basılı tutun, çıkan koordinatı kopyalayıp buraya yapıştırın.";
  };
  box.querySelector("[data-konum-burasi]").onclick=()=>{
   if(!navigator.geolocation){durum.textContent="Bu cihaz konum vermiyor.";return}
   durum.textContent="Konum alınıyor… (mülkün başındaysanız)";
   navigator.geolocation.getCurrentPosition(pos=>{
    input.value=fix(pos.coords.latitude)+", "+fix(pos.coords.longitude);goster();
    if(pos.coords.accuracy>60)durum.textContent+=" • Hassasiyet ±"+Math.round(pos.coords.accuracy)+" m";
   },err=>{durum.textContent=err.code===1?"Konum izni verilmedi. Tarayıcı ayarlarından izin verin.":"Konum alınamadı. Tekrar deneyin."},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
  };
  box._goster=goster;
 }
 konumAlani("n","loc");
 konumAlani("e","eLocation");

 // Düzenleme paneli açılınca mevcut konumu doldur.
 const panel=$("editPortfolioPanel");
 if(panel)new MutationObserver(()=>{
  if(panel.hidden)return;const p=current(),inp=$("eGeo");if(!p||!inp)return;
  inp.value=geoText(geoOf(p));inp.closest(".konumAlan")?._goster?.();
 }).observe(panel,{attributes:true,attributeFilter:["hidden"]});

 // Kaydetme: asıl işleyiciden SONRA çalışır (aynı düğmede sonra eklenen dinleyici).
 function yaz(inputId,p){
  const inp=$(inputId);if(!inp||!p)return false;
  const raw=inp.value.trim(),g=parseGeo(raw);
  if(!raw){if(p.geo){delete p.geo;return true}return false}
  if(!g)return false;
  const old=geoOf(p);if(old&&old.lat===g.lat&&old.lng===g.lng)return false;
  p.geo={lat:g.lat,lng:g.lng,updatedAt:new Date().toISOString()};return true;
 }
 $("savePortfolioEdit")?.addEventListener("click",()=>{
  if(!$("editPortfolioPanel")?.hidden)return; // doğrulama hatası: panel açık kaldı
  const p=current();if(yaz("eGeo",p)){save();drawCards()}
 });
 const yeniSay=()=>db.portfolios.length;let onceki=0;
 $("saveP")?.addEventListener("click",()=>{onceki=yeniSay()},true);
 $("saveP")?.addEventListener("click",()=>{
  if(yeniSay()<=onceki)return; // kayıt olmadı
  const p=current();if(yaz("nGeo",p)){save();drawCards()}
  const inp=$("nGeo");if(inp){inp.value="";inp.closest(".konumAlan")?._goster?.()}
 });

 // ---- Kartlar ----
 const acik=new Set();
 function kartlaraEkle(){
  for(const card of document.querySelectorAll("#portfolioCards article.pCard[data-portfolio-card]")){
   const p=db.portfolios.find(x=>String(x.id)===card.dataset.portfolioCard);if(!p)continue;
   const det=card.querySelector(".pDetails");if(!det||det.querySelector(".pKonum"))continue;
   const g=geoOf(p),yazi=String(p.location||"").trim();
   const row=document.createElement("span");row.className="pKonum";
   if(!g&&!yazi){row.innerHTML='<small>📍 Konum yok — ✏️ Düzenle\'den ekleyin</small>';det.appendChild(row);continue}
   row.innerHTML='<button type="button" data-konum-goster>🗺️ '+(acik.has(p.id)?"Haritayı kapat":"Konumu göster")+'</button>'+
    '<a class="yol" href="'+esc(routeUrl(p,g))+'" target="_blank" rel="noopener noreferrer">🧭 Yol tarifi</a>'+
    (g?(p.geo.source==="remax"?'<small>RE/MAX ilanındaki konum</small>':''):'<small>yaklaşık (konum yazısına göre)</small>');
   det.appendChild(row);
   if(acik.has(p.id))haritaAc(card,p,g);
  }
 }
 function haritaAc(card,p,g){
  if(card.querySelector(".pKonumHarita"))return;
  const box=document.createElement("div");box.className="pKonumHarita";
  box.innerHTML='<iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="'+esc(p.title||"Portföy")+' konumu" src="'+esc(embedUrl(p,g))+'"></iframe>'+
   '<div class="pKonum" style="padding:6px 8px;margin:0"><a href="'+esc(openUrl(p,g))+'" target="_blank" rel="noopener noreferrer">'+(iOS?'Apple Haritalar\'da aç ↗':'Google Haritalar\'da aç ↗')+'</a>'+
   (iOS?'<a href="'+esc(googleRoute(p,g))+'" target="_blank" rel="noopener noreferrer">Google ile yol tarifi ↗</a>':'')+
   (g?'<button type="button" data-konum-kopyala="'+esc(geoText(g))+'">📋 Koordinatı kopyala</button>':'')+'</div>';
  (card.querySelector(".pContent")||card.firstElementChild).after(box);
 }
 document.addEventListener("click",e=>{
  const b=e.target.closest("#portfolioCards [data-konum-goster]");
  if(b){
   e.preventDefault();e.stopPropagation();
   const card=b.closest("article.pCard"),p=db.portfolios.find(x=>String(x.id)===card?.dataset.portfolioCard);if(!p)return;
   if(acik.has(p.id)){acik.delete(p.id);card.querySelector(".pKonumHarita")?.remove();b.textContent="🗺️ Konumu göster"}
   else{acik.add(p.id);haritaAc(card,p,geoOf(p));b.textContent="🗺️ Haritayı kapat"}
   return;
  }
  const c=e.target.closest("#portfolioCards [data-konum-kopyala]");
  if(c){e.preventDefault();e.stopPropagation();navigator.clipboard?.writeText(c.dataset.konumKopyala).then(()=>{c.textContent="✓ Kopyalandı"},()=>{});}
  if(e.target.closest("#portfolioCards .pKonum a"))e.stopPropagation();
 },true);

 const asil=drawCards;
 // eslint-disable-next-line no-global-assign
 drawCards=function(){const r=asil.apply(this,arguments);try{kartlaraEkle()}catch(_){ }return r};
 // ---- RE/MAX ilanından otomatik konum (21 Ara) ----
 // RE/MAX ilan sayfası schema.org GeoCoordinates taşıyor; ilan linkinde/başlığında P numarası olan portföyler için okunur.
 // Ana sayfadaki remaxFetchWithFallback (Cloudflare proxy → Supabase emlakcrm-remax-bridge) kullanılır.
 const pNo=p=>{
  const alan=[p.listingUrl,p.title,p.importedFrom,...(Array.isArray(p.sites)?p.sites.map(x=>typeof x==="string"?x:(x&&(x.url||x.link))||""):[])].join(" ");
  const m=alan.match(/\bP\d{6,12}\b/i);return m?m[0].toUpperCase():"";
 };
 function remaxGeo(html){
  const m=html.match(/"latitude"\s*:\s*"?(-?\d+(?:\.\d+)?)"?\s*,\s*"longitude"\s*:\s*"?(-?\d+(?:\.\d+)?)/);
  if(!m)return {yok:true};
  const lat=Number(m[1]),lng=Number(m[2]);
  return ok(lat,lng)?{lat:fix(lat),lng:fix(lng)}:{yok:true};
 }
 async function remaxKonumAl(p){
  const no=pNo(p);if(!no||typeof remaxFetchWithFallback!=="function")return null;
  const r=await remaxFetchWithFallback(new URL("https://www.remax.com.tr/tr/portfoy/"+no),remaxGeo);
  const g=r&&r.data?r.data:r;
  if(!g||g.yok||!ok(g.lat,g.lng))return null;
  return {lat:g.lat,lng:g.lng};
 }
 let calisiyor=false;
 async function eksikKonumlariDoldur(){
  if(calisiyor)return;calisiyor=true;
  try{
   const gun=24*3600*1000,simdi=Date.now();let degisti=false;
   for(const p of db.portfolios){
    if(geoOf(p)||!pNo(p))continue;
    if(p.geoTried&&simdi-Date.parse(p.geoTried)<gun)continue;
    let g=null;try{g=await remaxKonumAl(p)}catch(_){}
    if(g){p.geo={lat:g.lat,lng:g.lng,source:"remax",updatedAt:new Date().toISOString()};delete p.geoTried}
    else p.geoTried=new Date().toISOString();
    degisti=true;
    await new Promise(r=>setTimeout(r,350));
   }
   if(degisti){save();drawCards()}
  }finally{calisiyor=false}
 }
 window.MulkmatikPortfoyKonumDoldur=eksikKonumlariDoldur;
 setTimeout(()=>{eksikKonumlariDoldur().catch(()=>{})},2500);

 const kartlar=$("portfolioCards");
 if(kartlar)new MutationObserver(()=>{try{kartlaraEkle()}catch(_){}}).observe(kartlar,{childList:true});
 kartlaraEkle();
 window.MulkmatikPortfoyKonum={parseGeo};
})();
