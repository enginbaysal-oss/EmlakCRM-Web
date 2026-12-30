// Değerleme için taşınmaz türü sınıflandırma (31 Ara 2026).
// Hem degerleme.html (ön doldurma) hem portfoy-degerleme.js (yanlış türle kaydedilmiş değerleme uyarısı) kullanır.
// Kural: tanınmayan ya da belirsiz tür ASLA otomatik "Daire" sayılmaz; kullanıcıya seçtirilir.
(function(){
 "use strict";
 const low=s=>String(s||"").toLocaleLowerCase("tr-TR").replace(/\s+/g," ").trim();
 // DeğerPlan modları: flat, plot, field, shop(+sub shop/office/warehouse), building, other(+sub villa/house)
 const SECENEK=[
  {k:"flat",ad:"Daire",o:{mode:"flat"},grup:"konut"},
  {k:"villa",ad:"Villa",o:{mode:"other",sub:"villa"},grup:"konut"},
  {k:"house",ad:"Müstakil ev",o:{mode:"other",sub:"house"},grup:"konut"},
  {k:"plot",ad:"Arsa",o:{mode:"plot"},grup:"arsa"},
  {k:"field",ad:"Tarla / bağ / bahçe / zeytinlik",o:{mode:"field"},grup:"tarla"},
  {k:"shop",ad:"Dükkan / Mağaza",o:{mode:"shop",sub:"shop"},grup:"ticari"},
  {k:"office",ad:"Ofis / Büro",o:{mode:"shop",sub:"office"},grup:"ticari"},
  {k:"warehouse",ad:"Depo / Antrepo",o:{mode:"shop",sub:"warehouse"},grup:"ticari"},
  {k:"building",ad:"Bina (komple)",o:{mode:"building"},grup:"bina"}
 ];
 const BUL=k=>SECENEK.find(s=>s.k===k)||null;
 const R={
  ticari:/(^|[^\p{L}])(i̇ş ?yeri|iş ?yeri|isyeri|is yeri|ticari)/u,
  shop:/dükkan|dukkan|dükkân|mağaza|magaza/,
  office:/(^|[^\p{L}])(ofis|büro|buro)([^\p{L}]|$)/u,
  warehouse:/depo|antrepo|soğuk hava|soguk hava/,
  villa:/villa/,
  house:/müstakil|mustakil|köy evi|koy evi|bahçeli ev|tek katlı ev|(^|[^\p{L}])evi?([^\p{L}]|$)/u,
  plot:/(^|[^\p{L}])arsa/u,
  field:/tarla|(^|[^\p{L}])bağ([^\p{L}]|$)|bahçe(?!li)|zeytin|arazi|meyve/u,
  building:/komple bina|satılık bina|kiralık bina|(^|[^\p{L}])bina([^\p{L}]|$)/u,
  flat:/daire|rezidans|apartman|dubleks|çatı katı|cati kati|stüdyo|(^|[^\d])\d\s*\+\s*\d([^\d]|$)/u
 };
 const altTur=t=>R.warehouse.test(t)?"warehouse":R.shop.test(t)?"shop":R.office.test(t)?"office":"";
 // Tür alanından (portföyde seçilen tür) açık eşleşme
 function turdan(t){
  if(!t||/^(diğer|diger|other)$/.test(t))return null;
  if(R.ticari.test(t))return "TICARI";
  const a=altTur(t);if(a)return a;
  if(R.villa.test(t))return "villa";
  if(R.house.test(t))return "house";
  if(R.plot.test(t))return "plot";
  if(R.field.test(t))return "field";
  if(R.building.test(t))return "building";
  if(/daire|konut|rezidans|apartman/.test(t))return /^konut$/.test(t)?"KONUT":"flat";
  return null;
 }
 // Başlıktan: yalnız tek bir kategoriye işaret ediyorsa kabul et
 function baslikta(b){
  if(!b)return null;
  const hit=new Set();
  const a=altTur(b);if(a)hit.add(a);else if(R.ticari.test(b))hit.add("TICARI");
  if(R.villa.test(b))hit.add("villa");else if(R.house.test(b))hit.add("house");
  if(R.plot.test(b))hit.add("plot");
  if(R.field.test(b))hit.add("field");
  if(/komple bina|satılık bina|kiralık bina/.test(b))hit.add("building");
  if(!hit.size&&R.flat.test(b))hit.add("flat");
  return hit.size===1?[...hit][0]:(hit.size>1?"COK":null);
 }
 function siniflandir(tur,baslik){
  const t=low(tur),b=low(baslik);
  let k=turdan(t),neden="tür";
  if(k==="TICARI"){
   const a=altTur(b);
   if(a)return sonuc(a,"tür ticari, alt tür başlıktan");
   return {belirsiz:true,grup:"ticari",neden:"Portföy türü işyeri/ticari; dükkan, ofis ya da depo olduğu anlaşılamadı",adaylar:["shop","office","warehouse"]};
  }
  if(k==="KONUT"){
   const x=baslikta(b);
   if(x&&["flat","villa","house"].includes(x))return sonuc(x,"tür konut, alt tür başlıktan");
   return {belirsiz:true,grup:"konut",neden:"Portföy türü konut; daire, villa ya da müstakil ev olduğu anlaşılamadı",adaylar:["flat","villa","house"]};
  }
  if(k)return sonuc(k,neden);
  const x=baslikta(b);
  if(x==="TICARI")return {belirsiz:true,grup:"ticari",neden:"Başlıkta işyeri geçiyor; alt türü seçin",adaylar:["shop","office","warehouse"]};
  if(x&&x!=="COK")return sonuc(x,"başlık");
  return {belirsiz:true,grup:"",neden:x==="COK"?"Başlıkta birden çok tür geçiyor":"Taşınmaz türü tanınamadı",adaylar:[]};
 }
 function sonuc(k,neden){const s=BUL(k);return {belirsiz:false,k,ad:s.ad,grup:s.grup,o:{...s.o},neden}}
 // Kayıtlı değerlemedeki tür etiketinden grup (degerleme.html kinds etiketleri)
 function etiketGrubu(label){
  const t=low(label);if(!t)return "";
  if(/dükkan|mağaza|ofis|depo|ticari/.test(t))return "ticari";
  if(/tarla/.test(t))return "tarla";
  if(/arsa/.test(t))return "arsa";
  if(/bina/.test(t))return "bina";
  if(/daire|villa|müstakil/.test(t))return "konut";
  return "";
 }
 window.MulkmatikDegerlemeTur={siniflandir,SECENEK,BUL,etiketGrubu};
})();
