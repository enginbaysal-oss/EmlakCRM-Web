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
 // 31 Ara (bağımsız denetim): karma başlıklar ("depolu dükkan", "depoya uygun dükkan", "dükkan ve ofis") tek alt türe
 // indirgenmez; birden çok ticari alt tür görülürse kullanıcıya seçtirilir.
 const ALT=["shop","office","warehouse"];
 const altTurler=t=>ALT.filter(k=>R[k].test(t));
 const KTUM=ALT.concat(["villa","house","plot","field","building","flat"]);
 const sec=(grup,neden,adaylar)=>({belirsiz:true,grup,neden,adaylar});
 const ADLAR=ks=>ks.map(k=>BUL(k).ad.split(" / ")[0].toLocaleLowerCase("tr-TR")).join(", ");
 // Tür alanından (portföyde seçilen tür) açık eşleşme
 function turdan(t){
  if(!t||/^(diğer|diger|other)$/.test(t))return null;
  if(R.ticari.test(t))return {ticari:true};
  const a=altTurler(t);if(a.length)return a.length===1?{k:a[0]}:{cok:a};
  if(R.villa.test(t))return {k:"villa"};
  if(R.house.test(t))return {k:"house"};
  if(R.plot.test(t))return {k:"plot"};
  if(R.field.test(t))return {k:"field"};
  if(R.building.test(t))return {k:"building"};
  if(/^konut$/.test(t))return {konut:true};
  if(/daire|konut|rezidans|apartman/.test(t))return {k:"flat"};
  return null;
 }
 // Başlıkta geçen bütün türler
 function baslikta(b){
  const hit=new Set();if(!b)return hit;
  altTurler(b).forEach(k=>hit.add(k));
  if(!hit.size&&R.ticari.test(b))hit.add("TICARI");
  if(R.villa.test(b))hit.add("villa");else if(R.house.test(b))hit.add("house");
  if(R.plot.test(b))hit.add("plot");
  if(R.field.test(b))hit.add("field");
  if(/komple bina|satılık bina|kiralık bina/.test(b))hit.add("building");
  if(!hit.size&&R.flat.test(b))hit.add("flat");
  return hit;
 }
 function siniflandir(tur,baslik){
  const t=low(tur),b=low(baslik);
  const td=turdan(t),bh=baslikta(b);
  const bAlt=ALT.filter(k=>bh.has(k));
  if(td&&td.ticari){
   if(bAlt.length===1)return sonuc(bAlt[0],"tür ticari, alt tür başlıktan");
   if(bAlt.length>1)return sec("ticari","Başlıkta birden çok ticari tür geçiyor ("+ADLAR(bAlt)+"); hangisi olduğunu seçin",bAlt);
   return sec("ticari","Portföy türü işyeri/ticari; dükkan, ofis ya da depo olduğu anlaşılamadı",ALT.slice());
  }
  if(td&&td.cok)return sec("ticari","Türde birden çok ticari tür geçiyor ("+ADLAR(td.cok)+"); hangisi olduğunu seçin",td.cok);
  if(td&&td.konut){
   const x=["flat","villa","house"].filter(k=>bh.has(k));
   if(x.length===1&&bh.size===1)return sonuc(x[0],"tür konut, alt tür başlıktan");
   return sec("konut","Portföy türü konut; daire, villa ya da müstakil ev olduğu anlaşılamadı",["flat","villa","house"]);
  }
  if(td&&td.k){
   // Tür ticari bir alt türse ve başlık başka bir ticari alt tür de söylüyorsa (ör. tür Dükkan, başlık "depolu dükkan") sor.
   if(ALT.includes(td.k)){const fark=bAlt.filter(k=>k!==td.k);if(fark.length)return sec("ticari","Tür ile başlık farklı ticari türler söylüyor ("+ADLAR([td.k].concat(fark))+"); doğrulayın",[td.k].concat(fark))}
   return sonuc(td.k,"tür");
  }
  // Tür alanı boş/Diğer/tanınmadı → başlık
  if(bh.has("TICARI"))return sec("ticari","Başlıkta işyeri geçiyor; alt türü seçin",ALT.slice());
  if(bh.size===1)return sonuc([...bh][0],"başlık");
  if(bh.size>1){const ad=KTUM.filter(k=>bh.has(k));return sec(bAlt.length===bh.size?"ticari":"","Başlıkta birden çok tür geçiyor ("+ADLAR(ad)+"); hangisi olduğunu seçin",ad)}
  return sec("","Taşınmaz türü tanınamadı",[]);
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
 // Kayıtlı değerleme etiketinden alt tür anahtarı (kinds: Dükkan / Mağaza, Ofis, Depo, Daire, Villa, Müstakil ev, Arsa, Tarla, Bina)
 function etiketAnahtari(label){
  const t=low(label);if(!t)return "";
  if(/dükkan|mağaza/.test(t))return "shop";
  if(/ofis|büro/.test(t))return "office";
  if(/depo|antrepo/.test(t))return "warehouse";
  if(/villa/.test(t))return "villa";
  if(/müstakil/.test(t))return "house";
  if(/daire/.test(t))return "flat";
  if(/arsa/.test(t))return "plot";
  if(/tarla/.test(t))return "field";
  if(/bina/.test(t))return "building";
  return "";
 }
 // Kayıtlı değerleme portföyle uyuşuyor mu? Ana grup VE alt tür karşılaştırılır.
 // Belirsiz portföyde kullanıcının seçtiği tür adaylardan biriyse uyumlu sayılır.
 function uyusmazlik(tur,baslik,label){
  const kk=etiketAnahtari(label);if(!kk)return null;
  const c=siniflandir(tur,baslik),kg=BUL(kk).grup;
  if(!c.belirsiz){
   if(c.k===kk)return null;
   return {tip:c.grup===kg?"alt":"ana",kayitli:BUL(kk).ad,beklenen:c.ad};
  }
  if(c.adaylar&&c.adaylar.length){
   if(c.adaylar.includes(kk))return null;
   return {tip:c.grup&&c.grup!==kg?"ana":"alt",kayitli:BUL(kk).ad,beklenen:c.adaylar.map(k=>BUL(k).ad).join(" ya da ")};
  }
  if(c.grup&&c.grup!==kg)return {tip:"ana",kayitli:BUL(kk).ad,beklenen:c.grup==="ticari"?"İşyeri / ticari":c.grup};
  return null;
 }
 window.MulkmatikDegerlemeTur={siniflandir,SECENEK,BUL,etiketGrubu,etiketAnahtari,uyusmazlik};
})();
