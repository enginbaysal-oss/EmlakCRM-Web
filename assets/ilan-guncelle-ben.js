/* Mulkmatik — İlerleme raporu: "İlanları güncelle" (yalnız süper yönetici, 27 Ara 2026)
 * Rapor yazarken İlan Takibi kutularını (görüntülenme / favori) son okunan site sayılarıyla doldurur.
 * Veri: emlakcrm_portfoy_analiz id=ilan_istatistik (haftalık Claude okuması; RLS yalnız süper yönetici)
 *       + emlakcrm_ilan_istatistik (kişinin kendi eklenti satırı; RLS yalnız sahibi). Aynı sitede tarihi yeni olan kullanılır.
 * Düğmeye basınca: Chrome'da Mulkmatik İlan Takibi eklentisi açıksa siteleri o an okutur (bağlı değilse bağlar), bitince
 * sayıları yeniden yükleyip doldurur; eklenti yoksa kayıtlı son sayılarla doldurur. Sayfa açılışında otomatik doldurma yok.
 * Son başarılı okuma 30 dk'dan yeniyse pencere açmadan kayıtlı sayılarla doldurur; "↻ yeniden oku" her zaman siteleri okutur.
 * Düğme yalnız emlakcrm_entitlement_status role=super_admin dönerse görünür; diğer kullanıcılarda hiçbir şey eklenmez.
 * Ana betiğin global'lerini kullanır: $, db, pid, current, sites, canonicalSite, readTracking, save, mkTrDate.
 */
(function(){
 "use strict";
 const BASE="https://tffvwxskvjuxoekwgdef.supabase.co",KEY="sb_publishable_ADLnhwviFBqWtBkq94Adag_ULlAuzUe";
 const SKEY="emlakcrm_auth_session_v1",RKEY="emlakcrm_auth_remember_v1";
 let veri=null,btn=null,bilgi=null;

 async function oturum(){
  let saved=null;try{saved=JSON.parse(sessionStorage.getItem(SKEY)||localStorage.getItem(RKEY)||"null")}catch(_){}
  if(!saved?.access_token)return null;
  let token=saved.access_token;
  let u=await fetch(BASE+"/auth/v1/user",{headers:{apikey:KEY,Authorization:"Bearer "+token},cache:"no-store"});
  if(!u.ok&&saved.refresh_token){
   const r=await fetch(BASE+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:saved.refresh_token})});
   if(r.ok){
    const d=await r.json();token=d.access_token;
    const next={...saved,access_token:token,refresh_token:d.refresh_token,expires_at:Date.now()+(d.expires_in||3600)*1000};
    try{sessionStorage.setItem(SKEY,JSON.stringify(next));if(localStorage.getItem(RKEY))localStorage.setItem(RKEY,JSON.stringify(next))}catch(_){}
    u=await fetch(BASE+"/auth/v1/user",{headers:{apikey:KEY,Authorization:"Bearer "+token},cache:"no-store"});
   }
  }
  return u.ok?{apikey:KEY,Authorization:"Bearer "+token}:null;
 }
 async function superYonetici(h){
  try{
   const r=await fetch(BASE+"/rest/v1/rpc/emlakcrm_entitlement_status",{method:"POST",headers:{...h,"Content-Type":"application/json"},body:"{}",cache:"no-store"});
   if(!r.ok)return false;const d=await r.json();const row=Array.isArray(d)?d[0]:d;return row?.role==="super_admin";
  }catch(_){return false}
 }
 async function veriYukle(h){
  const birlesik={kaynaklar:{},eslesme:{}};
  // Önce Claude okuması, sonra eklenti okuması: aynı gün okunduysa eklentinin (daha yeni) okuması kazanır.
  for(const [url,eklenti] of [[BASE+"/rest/v1/emlakcrm_portfoy_analiz?id=eq.ilan_istatistik&select=data",false],[BASE+"/rest/v1/emlakcrm_ilan_istatistik?select=data",true]]){
   try{
    const r=await fetch(url,{headers:h,cache:"no-store"});if(!r.ok)continue;
    const rows=await r.json();const d=rows?.[0]?.data;if(!d?.kaynaklar)continue;
    for(const [k,v] of Object.entries(d.kaynaklar)){
     for(const x of v?.ilanlar||[])if(x?.no&&x?.portfoy)birlesik.eslesme[k+"|"+x.no]=String(x.portfoy).toUpperCase();
     const t=String(v?.tarih||d.tarih||""),cur=birlesik.kaynaklar[k];
     if(!cur||t>String(cur.tarih||"")||(eklenti&&t===String(cur.tarih||"")))birlesik.kaynaklar[k]={...v,tarih:t};
    }
   }catch(_){}
  }
  return Object.keys(birlesik.kaynaklar).length?birlesik:null;
 }

 const siteKey=n=>canonicalSite(n).replace(/\.com(\.tr)?$/,"");
 const kelimeler=s=>new Set(String(s||"").toLocaleLowerCase("tr").replace(/[^0-9a-zçğıöşüâî²+]+/gi," ").split(" ").filter(w=>w.length>=3&&!["satılık","kiralık","için","olan","ile","remax","remax'tan"].includes(w)));
 const fiyat=s=>String(s||"").replace(/\D/g,"").replace(/^0+/,"");
 function benzerlik(p,x){
  const a=kelimeler(p.title),b=kelimeler(x.baslik);if(!a.size||!b.size)return 0;
  let ortak=0;for(const w of a)if(b.has(w))ortak++;
  let s=ortak/Math.min(a.size,b.size);
  if(fiyat(p.price)&&fiyat(p.price)===fiyat(x.fiyat))s+=0.2;
  return s;
 }
 // Portföy: RE/MAX numarası (P########) ya da site ilan numarası; tutmazsa tek ve açık başlık+fiyat adayı.
 function bul(p){
  if(!veri||!p)return [];
  const pno=(String((p.listingUrl||"")+" "+(p.title||"")+" "+(p.importedFrom||"")).match(/\bP\d{8}\b/i)||[""])[0].toUpperCase();
  const blob=JSON.stringify(p).toLocaleLowerCase("tr");
  const out=[];
  for(const [site,src] of Object.entries(veri.kaynaklar)){
   const list=src.ilanlar||[];
   // Eklenti RE/MAX numarasını bilmez: daha önceki okumalardaki ilan no → RE/MAX no eşleşmesi kullanılır.
   const pOf=x=>String(x.portfoy||veri.eslesme?.[site+"|"+x.no]||"").toUpperCase();
   let hit=list.find(x=>(pno&&pOf(x)===pno)||(x.no&&blob.includes(String(x.no).toLocaleLowerCase("tr"))));
   if(!hit){
    const sc=list.map(x=>({x,s:benzerlik(p,x)})).sort((a,b)=>b.s-a.s);
    if(sc[0]&&sc[0].s>=0.7&&(!sc[1]||sc[0].s-sc[1].s>=0.15))hit=sc[0].x;
   }
   if(hit)out.push({site,tarih:src.tarih,v:hit.v,f:hit.f});
  }
  return out;
 }
 function doldur(){
  const msg=$("trackingMessage"),p=current();if(!p)return;
  const found=bul(p);
  if(!found.length){msg.textContent="Bu portföy sitelerdeki ilanlarla eşleşmedi; sayıları elle girin.";return}
  let changed=0;const notlar=[],yok=[];
  sites().forEach((name,i)=>{
   const hit=found.find(x=>siteKey(x.site)===siteKey(name));
   if(!hit){if(Object.keys(veri.kaynaklar).some(k=>siteKey(k)===siteKey(name)))yok.push(name);return}
   for(const f of ["v","f"]){
    const el=$("trackingStats").querySelector('[data-site="'+i+'"][data-f="'+f+'"]');
    if(!el||hit[f]==null)continue;
    if(String(el.value)!==String(hit[f])){el.value=hit[f];changed++}
   }
   notlar.push(name+" ("+(hit.tarih?mkTrDate(hit.tarih):"tarih yok")+")");
  });
  if(!notlar.length){msg.textContent=yok.length?"Bu ilan "+yok.join(", ")+" listesinde bulunamadı; sayıları kontrol edin.":"Okunan siteler bu portföyün site listesinde yok.";return}
  if(changed){db.drafts[pid]={...(db.drafts[pid]||{}),stats:readTracking()};save()}
  msg.textContent=(changed?"İlan sayıları güncellendi: ":"Sayılar zaten güncel: ")+notlar.join(", ")+"."+(yok.length?" Bu ilan "+yok.join(", ")+" listesinde yok; o kutudaki eski sayıyı kontrol edin.":"")+" Kontrol edip raporu oluşturabilirsiniz.";
 }
 function ozet(){
  if(!bilgi||!veri)return;
  bilgi.textContent="Son okuma: "+Object.entries(veri.kaynaklar).map(([k,v])=>(AD[k]||k)+" "+(v.tarih?mkTrDate(v.tarih):"—")).join(" · ");
 }
 // Eklenti köprüsü (bagla.js): durum / bagla / simdi-oku. Yalnız bu sayfanın kendi penceresinden.
 function kopru(tip,ek,sure=4000){
  return new Promise(res=>{
   const id=Math.random().toString(36).slice(2);
   const t=setTimeout(()=>{removeEventListener("message",al);res(null)},sure);
   function al(e){if(e.source!==window||e.origin!==location.origin)return;const m=e.data;if(m?.type!=="mulkmatik-ilan-takibi:cevap"||m.istekId!==id)return;clearTimeout(t);removeEventListener("message",al);res(m)}
   addEventListener("message",al);
   postMessage({type:"mulkmatik-ilan-takibi:"+tip,istekId:id,...(ek||{})},location.origin);
  });
 }
 const AD={"sahibinden.com":"sahibinden","hepsiemlak.com":"Hepsiemlak","remax.com":"MyREMAX"};
 function kaynakYazi(kd){
  return Object.keys(AD).map(k=>{const x=kd?.[k];if(!x)return AD[k]+": bekliyor";
   return AD[k]+": "+(x.durum==="ok"?x.ilan+" ilan ✓":x.durum==="bos"?"yayında ilan yok":x.durum==="giris"?"GİRİŞ YAPIN":"okunamadı"+(x.mesaj?" ("+x.mesaj.slice(0,80)+")":""))}).join(" · ");
 }
 // Eklenti varsa siteleri şimdi okutur ve bitene kadar bekler. Dönen değer: {ok, mesaj}
 async function canliOku(h){
  if(!document.documentElement.dataset.mulkmatikIlanTakibi)return {ok:false,mesaj:"Canlı okuma için Chrome'da Mulkmatik İlan Takibi eklentisi açık olmalı; kayıtlı son sayılar kullanıldı."};
  let d=await kopru("durum");
  if(!d)return {ok:false,mesaj:"Eklenti yanıt vermedi; kayıtlı son sayılar kullanıldı."};
  const bas=Date.now();
  if(d.calisiyor){/* zaten okuyor: bitmesini bekle */}
  else if(!d.bagli||d.baglantiHatasi){
   const r=await fetch(BASE+"/rest/v1/rpc/emlakcrm_ilan_eklenti_baglan",{method:"POST",headers:{...h,"Content-Type":"application/json"},body:"{}"});
   if(!r.ok)return {ok:false,mesaj:"Eklenti bağlanamadı ("+r.status+"); kayıtlı son sayılar kullanıldı."};
   const token=await r.json();
   const c=await kopru("bagla",{token,hesap:""},8000);
   if(!c||c.hata)return {ok:false,mesaj:"Eklenti bağlanamadı"+(c?.hata?" ("+c.hata+")":"")+"; kayıtlı son sayılar kullanıldı."};
  }else{
   const c=await kopru("simdi-oku");
   if(!c||c.hata)return {ok:false,mesaj:"Okuma başlatılamadı"+(c?.hata?" ("+c.hata+")":"")+"; kayıtlı son sayılar kullanıldı."};
  }
  // En çok 12 dk bekle (her site en çok 4 dk).
  while(Date.now()-bas<12*60000){
   await new Promise(r=>setTimeout(r,3000));
   d=await kopru("durum");if(!d)continue;
   bilgi.textContent="🔄 Siteler okunuyor (pencere açılıp kapanabilir)… "+kaynakYazi(d.kaynakDurum);
   if(!d.calisiyor&&d.sonCalisma&&d.sonCalisma>=bas-5000)return {ok:true,kd:d.kaynakDurum};
  }
  return {ok:false,mesaj:"Okuma 12 dakikada bitmedi; kayıtlı son sayılar kullanıldı."};
 }
 async function baslat(){
  const kaydet=document.getElementById("trackingSave");if(!kaydet)return;
  const h=await oturum();if(!h||!(await superYonetici(h)))return;
  veri=await veriYukle(h);
  btn=document.createElement("button");btn.type="button";btn.id="ilanGuncelleBen";
  btn.textContent="🔄 İlanları güncelle";btn.title="Yalnız size açık: sahibinden, Hepsiemlak ve MyREMAX'i şimdi okur, görüntülenme ve favori sayılarını bu portföye yazar";
  btn.style.cssText="margin-left:8px;background:#7c3aed;color:#fff;border:1px solid #6d28d9;border-bottom-width:3px;font-weight:800";
  bilgi=document.createElement("span");bilgi.className="hint";bilgi.style.cssText="display:block;margin-top:6px;color:#5b21b6";
  kaydet.after(btn);btn.after(bilgi);
  if(veri){ozet();bilgi.textContent="🔒 Yalnız size açık · "+bilgi.textContent}
  else bilgi.textContent="🔒 Yalnız size açık · henüz okunmuş site sayısı yok.";
  // 27 Ara: son başarılı okumadan sonraki 30 dk içinde pencere açmadan kayıtlı sayılarla doldurur; "↻ yeniden oku" zorlar.
  const TAZE_DK=30;
  const yeniden=document.createElement("button");yeniden.type="button";yeniden.id="ilanYenidenOku";
  yeniden.textContent="↻ yeniden oku";yeniden.title="Siteleri şimdi baştan okur (pencereler açılır)";
  yeniden.style.cssText="margin-left:6px;background:#fff;color:#6d28d9;border:1px solid #c4b5fd;font-weight:700;padding:6px 10px";
  btn.after(yeniden);
  async function tazeMi(){
   if(!document.documentElement.dataset.mulkmatikIlanTakibi)return null;
   const d=await kopru("durum");if(!d||!d.bagli||d.calisiyor||!d.sonCalisma)return null;
   const dk=(Date.now()-d.sonCalisma)/60000;
   const tamam=Object.keys(AD).every(k=>["ok","bos"].includes(d.kaynakDurum?.[k]?.durum));
   return dk<TAZE_DK&&tamam?{dk:Math.max(0,Math.round(dk)),saat:new Date(d.sonCalisma).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}),kd:d.kaynakDurum}:null;
  }
  async function guncelle(zorla){
   btn.disabled=true;yeniden.disabled=true;const eski=btn.textContent;
   let sonuc={ok:false,mesaj:""};
   try{
    const h2=await oturum();
    if(h2){
     const taze=zorla?null:await tazeMi();
     if(taze)sonuc={ok:false,mesaj:"Siteler "+taze.saat+"'de okundu ("+taze.dk+" dk önce), pencere açılmadan kayıtlı sayılar kullanıldı. Taze okuma için \"↻ yeniden oku\"."};
     else{btn.textContent="⏳ Okunuyor…";sonuc=await canliOku(h2)}
     const yeni=await veriYukle(h2);if(yeni)veri=yeni;
    }
   }catch(e){sonuc={ok:false,mesaj:"Okuma sırasında hata: "+(e?.message||e)}}
   finally{btn.disabled=false;yeniden.disabled=false;btn.textContent=eski}
   if(veri)ozet();else bilgi.textContent="";bilgi.textContent="🔒 Yalnız size açık · "+bilgi.textContent+(sonuc.ok?" · Şimdi okundu: "+kaynakYazi(sonuc.kd):(sonuc.mesaj?" · "+sonuc.mesaj:""));
   doldur();
  }
  btn.onclick=()=>guncelle(false);
  yeniden.onclick=()=>guncelle(true);
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{baslat().catch(e=>console.warn("İlan güncelleme başlatılamadı",e))});
 else baslat().catch(e=>console.warn("İlan güncelleme başlatılamadı",e));
})();
