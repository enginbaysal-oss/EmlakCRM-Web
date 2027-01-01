/* Mulkmatik • Değerleme: kendi RE/MAX ilanından taşınmaz bilgilerini okur (1 Oca 2027).
   Portföyün P numarası varsa ilan sayfası okunur (portfoy-rapor ile aynı yol: Cloudflare proxy → emlakcrm-remax-bridge)
   ve DeğerPlan formunun BOŞ kutuları doldurulur. Kullanıcının yazdığına dokunulmaz. Hiçbir veri saklanmaz ya da gönderilmez.
   İlanda açıkça yazmayan bilgi tahmin edilmez, kutu boş bırakılır. */
(function(){
 "use strict";
 const low=s=>String(s||"").toLocaleLowerCase("tr-TR").trim();
 const sayi=s=>{const t=String(s||"").trim();if(!/^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+(,\d+)?$/.test(t))return 0;return Number(t.replace(/\./g,"").replace(",","."))||0};
 const ETIKET=["Emlak Tipi","m²","m2 (Brüt)","m2 (Net)","Bina Yapım Yılı","Oda Sayısı","Bulunduğu Kat","Kat Sayısı","Asansör","Mutfak","Ada","Parsel","Konut Tipi","Emsal (Kaks)","Kullanım Durumu","Isıtma"];
 // İlan sayfasındaki "etiket | değer" çiftleri
 function oku(html){
  const d=new DOMParser().parseFromString(html,"text/html"),o={};
  d.querySelectorAll("script,style").forEach(e=>e.remove());
  for(const e of d.querySelectorAll("*")){
   if(e.children.length!==2||e.textContent.length>140)continue;
   const a=e.children[0].textContent.replace(/\s+/g," ").trim(),b=e.children[1].textContent.replace(/\s+/g," ").trim();
   if(b&&ETIKET.includes(a)&&!(a in o))o[a]=b;
  }
  return Object.keys(o).length>=3?o:null;
 }
 const yasDilimi=y=>y<=2?"new":y<=5?"young":y<=15?"mid":y<=25?"old":"vold";
 // İlan bilgisi → DeğerPlan kutuları (yalnız o türde karşılığı olanlar) + ekranda gösterilecek özet
 function cevir(i,tur,buYil){
  const k={},oz=[];
  const brut=sayi(i["m2 (Brüt)"]),net=sayi(i["m2 (Net)"]),m2=sayi(i["m²"]),yaz=n=>n.toLocaleString("tr-TR");
  const yapi=["flat","villa","house","building","shop","office","warehouse"].includes(tur);
  const alan=yapi?(brut||m2):m2;
  if(alan){k.size=String(alan).replace(".",",");k.unit="1";oz.push(yapi&&brut?"brüt "+yaz(brut)+" m²"+(net?" (net "+yaz(net)+")":""):yaz(alan)+" m²")}
  const ada=String(i.Ada||"").replace(/\./g,""),par=String(i.Parsel||"").replace(/\./g,"");
  if(/^\d+$/.test(par)&&par!=="0"){k.lot=par;if(/^\d+$/.test(ada))k.block=ada;oz.push("ada/parsel "+(k.block||"—")+"/"+par)}
  if(yapi){
   const yil=Number(i["Bina Yapım Yılı"]),yas=yil>1800&&yil<=buYil+5?Math.max(0,buYil-yil):null;
   const katSay=sayi(i["Kat Sayısı"]),kat=i["Bulunduğu Kat"]||"",oda=i["Oda Sayısı"]||"",tip=low(i["Konut Tipi"]);
   if(oda){if(tur==="flat")k.rooms=oda;oz.push(oda)}
   if(yas!==null){
    if(tur==="flat")k.bage=yasDilimi(yas);else if(tur==="villa"||tur==="house")k.hbage=yasDilimi(yas);else k.age=String(yas);
    oz.push("yapım yılı "+yil+" ("+(yas===0?"yeni":yas+" yaş")+")");
   }
   if(kat&&!/^tüm katlar$/.test(low(kat))){if(tur!=="building")k.floor=kat+(katSay?" / "+katSay+" katlı":"");oz.push((/^\d+$/.test(kat)?kat+". kat":low(kat))+(katSay?" ("+katSay+" katlı bina)":""))}
   else if(katSay)oz.push(katSay+" katlı");
   if(tur==="building"&&katSay)k.floors=String(katSay);
   if(tur==="flat"){
    const n=/^\d+$/.test(kat)?Number(kat):0;
    if(/dubleks|tripleks/.test(tip)){/* üst kat ayrıca girilmeli; kat etkisi seçilmez */}
    else if(/zemin|giriş/.test(low(kat)+" "+tip))k.level="entry";
    else if(/çatı/.test(low(kat)+" "+tip))k.level="roof";
    else if(/ara kat/.test(tip)||(n&&katSay&&n<katSay))k.level="mid";
    const as=low(i["Asansör"]);if(as==="var"||as==="yok"){k.lift=as==="var"?"yes":"no";oz.push("asansör "+as)}
    const mu=low(i.Mutfak);if(/açık|amerikan/.test(mu)){k.kitchen="open";oz.push("açık mutfak")}else if(/kapalı/.test(mu)){k.kitchen="closed";oz.push("kapalı mutfak")}
   }
   if(["shop","office","warehouse"].includes(tur)&&i["Kullanım Durumu"]){k.occupancy=i["Kullanım Durumu"];oz.push(low(i["Kullanım Durumu"]))}
  }
  if(tur==="plot"){const e=Number(String(i["Emsal (Kaks)"]||"").replace(",","."));if(e>0){k.kaks=String(e).replace(".",",");oz.push("emsal "+k.kaks)}}
  const uyari=[];
  if(/kiralık/.test(low(i["Emlak Tipi"])))uyari.push("Bu ilan kiralık; DeğerPlan satış değerini hesaplar.");
  if(tur==="flat"&&/dubleks|tripleks/.test(tip_(i)))uyari.push("İlan "+low(i["Konut Tipi"])+"; üst kat ve terası aşağıda ayrıca kontrol edin.");
  if(k.bage||k.hbage)uyari.push("İlanda yazmaz: “Mahalledeki binalar çoğunlukla” kutusunu siz seçin; bina yaşının etkisini belirgin değiştirir.");
  return {k,oz,uyari};
 }
 const tip_=i=>low(i["Konut Tipi"]);
 // Formdaki boş kutuları doldurur. onAlan: sayfanın kendi yazdığı alan (kullanıcı değiştirmediyse ilandaki brüt alanla değişir).
 function doldur(w,k,onAlan){
  const f=w.document.getElementById("qform");if(!f)return [];
  const yazilan=[];
  for(const [ad,v] of Object.entries(k)){
   const hepsi=[...f.querySelectorAll('[name="'+ad+'"]')],e=hepsi.find(x=>x.offsetParent)||(hepsi.length===1?hepsi[0]:null);if(!e)continue;
   const bosMu=ad==="unit"?yazilan.includes("size"):ad==="size"?(!e.value||e.value===String(onAlan||"")):!e.value;
   if(!bosMu)continue;
   if(e.tagName==="SELECT"&&![...e.options].some(o=>o.value===v))continue;
   e.value=v;
   e.dispatchEvent(new w.Event("input",{bubbles:true}));e.dispatchEvent(new w.Event("change",{bubbles:true}));
   yazilan.push(ad);
  }
  w.updateQuick?.();
  return yazilan;
 }
 async function getir(pno,{endpoint,apiKey,token}){
  if(!/^P\d{6,12}$/.test(pno))return null;
  const hedef=encodeURIComponent("https://www.remax.com.tr/tr/portfoy/"+pno);
  const yollar=[["https://sesliportfoy-proxy.engin-baysal.workers.dev/?url="+hedef,{},7500],
   [endpoint+"/functions/v1/emlakcrm-remax-bridge?url="+hedef,{apikey:apiKey,Authorization:"Bearer "+token},16000]];
  for(const [u,headers,ms] of yollar){
   try{const r=await fetch(u,{mode:"cors",credentials:"omit",headers,signal:AbortSignal.timeout(ms)});if(!r.ok)continue;const i=oku(await r.text());if(i)return i}catch(e){console.warn("İlan okunamadı",e?.name||e)}
  }
  return null;
 }
 window.MulkmatikDegerlemeIlan={oku,cevir,doldur,getir};
})();
