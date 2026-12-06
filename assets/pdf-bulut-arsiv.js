/* Mulkmatik PDF Arşivim — uygulamada üretilen PDF'leri kullanıcıya özel bulut arşivine kaydeder.
   Dosyalar Supabase'de özel "mulkmatik-pdf-arsiv" bucket'ında <kullanıcı-id>/<uuid>.pdf yolunda,
   görünen adlar emlakcrm_pdf_archive tablosunda durur. Erişim RLS ile yalnızca sahibine açıktır. */
(()=>{"use strict";
if(window.MulkmatikPdfArsiv)return;
const API="https://tffvwxskvjuxoekwgdef.supabase.co",KEY="sb_publishable_ADLnhwviFBqWtBkq94Adag_ULlAuzUe";
const BUCKET="mulkmatik-pdf-arsiv",TABLE="emlakcrm_pdf_archive";
const SESSION_KEY="emlakcrm_auth_session_v1",REMEMBER_KEY="emlakcrm_auth_remember_v1";
const MAX_BYTES=25*1024*1024;
const SOURCES={"emlakasistan":"EmlakAsistan","pdf-imzala":"PDF İmzala","portfoy-rapor":"Portföy Raporu","yukleme":"Yüklenen PDF","diger":"Diğer"};

function readSaved(){
 for(const [store,key] of [[sessionStorage,SESSION_KEY],[localStorage,REMEMBER_KEY]]){
  try{const s=JSON.parse(store.getItem(key)||"null");if(s?.access_token)return s}catch{}
 }
 return null;
}
function jwtSub(token){
 try{const p=token.split(".")[1];return String(JSON.parse(atob(p.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(p.length/4)*4,"="))).sub||"").toLowerCase()}catch{return ""}
}
let refreshing=null;
async function refresh(saved){
 if(refreshing)return refreshing;
 refreshing=(async()=>{
  const r=await fetch(API+"/auth/v1/token?grant_type=refresh_token",{method:"POST",cache:"no-store",
   headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:saved.refresh_token})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.access_token||!j.refresh_token)throw Error("Oturum süresi doldu. Lütfen yeniden giriş yapın.");
  if(jwtSub(j.access_token)!==jwtSub(saved.access_token))throw Error("Oturum hesabı doğrulanamadı.");
  const next={...saved,access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+(Number(j.expires_in)||3600)*1000};
  try{sessionStorage.setItem(SESSION_KEY,JSON.stringify(next))}catch{}
  try{if(localStorage.getItem(REMEMBER_KEY))localStorage.setItem(REMEMBER_KEY,JSON.stringify({...JSON.parse(localStorage.getItem(REMEMBER_KEY)),...next}))}catch{}
  return next;
 })();
 try{return await refreshing}finally{refreshing=null}
}
async function session(){
 let saved=readSaved();
 if(!saved)throw Object.assign(Error("PDF Arşivim için önce Mulkmatik hesabınıza giriş yapın."),{code:"no_session"});
 const exp=Number(saved.expires_at)||0;
 if(saved.refresh_token&&exp>0&&exp<Date.now()+60000)saved=await refresh(saved);
 const uid=jwtSub(saved.access_token);
 if(!uid)throw Error("Oturum bilgisi okunamadı. Yeniden giriş yapın.");
 return {saved,uid};
}
// Supabase isteği; 401/403 "JWT expired" durumunda bir kez yenileyip tekrar dener.
async function request(path,opts={},raw=false){
 let {saved,uid}=await session();
 const go=token=>fetch(API+path,{...opts,cache:"no-store",headers:{apikey:KEY,Authorization:"Bearer "+token,...(opts.headers||{})}});
 let res=await go(saved.access_token);
 if((res.status===401||res.status===400||res.status===403)&&saved.refresh_token){
  const text=await res.clone().text().catch(()=>"");
  if(res.status===401||/jwt|expired|token/i.test(text)){saved=await refresh(saved);res=await go(saved.access_token);}
 }
 if(raw)return {res,uid};
 const data=await res.json().catch(()=>null);
 if(!res.ok){
  const msg=String(data?.message||data?.error_description||data?.error||"");
  throw Object.assign(Error(friendly(msg,res.status)),{status:res.status,detail:msg});
 }
 return {data,uid};
}
function friendly(msg,status){
 if(/row-level security|violates|policy/i.test(msg))return "Arşiv kotanız dolmuş olabilir (kişi başı 200 MB). Eski belgeleri silip tekrar deneyin.";
 if(/payload too large|maximum allowed size|exceeded/i.test(msg)||status===413)return "PDF 25 MB sınırını aşıyor, buluta kaydedilemedi.";
 if(status===401)return "Oturum süresi doldu. Lütfen yeniden giriş yapın.";
 return msg||"Bulut arşivine ulaşılamadı (HTTP "+status+").";
}
function cleanName(name){
 let n=String(name||"Belge").replace(/[\\/:*?"<>|\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,190);
 if(!/\.pdf$/i.test(n))n+=".pdf";
 return n||"Belge.pdf";
}
function uuid(){return crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==="x"?r:(r&3|8)).toString(16)})}

/** PDF'yi buluta yükler. source_ref verilirse aynı belge ikinci kez yüklenmez. */
async function upload(blob,{name,source="diger",sourceRef=null,createdAt=null}={}){
 if(!(blob instanceof Blob)||!blob.size)throw Error("Arşivlenecek PDF boş.");
 if(blob.size>MAX_BYTES)throw Error("PDF 25 MB sınırını aşıyor, buluta kaydedilemedi.");
 if(!SOURCES[source])source="diger";
 const ref=sourceRef==null?null:String(sourceRef).slice(0,200);
 if(ref){
  const {data}=await request("/rest/v1/"+TABLE+"?select=id&source=eq."+encodeURIComponent(source)+"&source_ref=eq."+encodeURIComponent(ref)+"&limit=1");
  if(Array.isArray(data)&&data.length)return {id:data[0].id,duplicate:true};
 }
 const {uid}=await session();
 const path=uid+"/"+uuid()+".pdf";
 const pdf=blob.type==="application/pdf"?blob:new Blob([blob],{type:"application/pdf"});
 await request("/storage/v1/object/"+BUCKET+"/"+path,{method:"POST",headers:{"Content-Type":"application/pdf","x-upsert":"false"},body:pdf});
 try{
  const {data}=await request("/rest/v1/"+TABLE,{method:"POST",headers:{"Content-Type":"application/json",Prefer:"return=representation"},
   body:JSON.stringify({name:cleanName(name),source,source_ref:ref,storage_path:path,size_bytes:pdf.size,
    ...(createdAt&&!Number.isNaN(new Date(createdAt).getTime())&&new Date(createdAt)<=new Date()?{created_at:new Date(createdAt).toISOString()}:{})})});
  notify();
  return {id:data?.[0]?.id,duplicate:false};
 }catch(e){
  // Kayıt yazılamazsa sahipsiz dosya bırakma.
  await request("/storage/v1/object/"+BUCKET+"/"+path,{method:"DELETE"}).catch(()=>{});
  if(e.status===409||/duplicate key/i.test(e.detail||""))return {duplicate:true};
  throw e;
 }
}
/** Bir kaynağın arşivlenmiş source_ref değerleri (yeniden indirmeden önce kontrol için). */
async function archivedRefs(source){
 const {data}=await request("/rest/v1/"+TABLE+"?select=source_ref&source=eq."+encodeURIComponent(source)+"&source_ref=not.is.null&limit=5000");
 return new Set((Array.isArray(data)?data:[]).map(r=>String(r.source_ref)));
}
async function list(){
 const {data}=await request("/rest/v1/"+TABLE+"?select=id,name,source,source_ref,storage_path,size_bytes,created_at&order=created_at.desc&limit=5000");
 return Array.isArray(data)?data:[];
}
async function download(item){
 const {res}=await request("/storage/v1/object/authenticated/"+BUCKET+"/"+item.storage_path,{},true);
 if(!res.ok)throw Error(res.status===404||res.status===400?"Dosya bulutta bulunamadı.":"PDF indirilemedi (HTTP "+res.status+").");
 return new Blob([await res.arrayBuffer()],{type:"application/pdf"});
}
async function remove(item){
 await request("/storage/v1/object/"+BUCKET+"/"+item.storage_path,{method:"DELETE"}).catch(e=>{if(e.status!==404&&e.status!==400)throw e});
 await request("/rest/v1/"+TABLE+"?id=eq."+encodeURIComponent(item.id),{method:"DELETE"});
 notify();
}
function notify(){try{window.dispatchEvent(new CustomEvent("mulkmatik-pdf-arsiv-degisti"))}catch{}}

/* Üretilen bir PDF'yi arka planda arşivler; sonucu küçük bir bildirimle gösterir. Hata ana işi durdurmaz. */
function toast(text,ok){
 try{
  let el=document.getElementById("pdfArsivToast");
  if(!el){el=document.createElement("div");el.id="pdfArsivToast";el.setAttribute("role","status");
   el.style.cssText="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483000;max-width:min(92vw,460px);padding:11px 16px;border-radius:12px;font:600 14px/1.35 system-ui,-apple-system,Segoe UI,Arial,sans-serif;box-shadow:0 8px 28px #0003;transition:opacity .3s";
   document.body.appendChild(el);}
  el.style.background=ok?"#0f5132":"#7a2e0e";el.style.color="#fff";el.textContent=text;el.style.opacity="1";
  clearTimeout(el._t);el._t=setTimeout(()=>{el.style.opacity="0"},ok?3500:7000);
 }catch{}
}
async function archiveInBackground(blob,opts){
 try{
  const r=await upload(blob,opts);
  if(!r.duplicate&&!opts?.quiet)toast("☁️ PDF Arşivim'e kaydedildi",true);
  return r;
 }catch(e){
  if(e.code==="no_session")return null;
  console.warn("PDF Arşivim:",e);
  if(!opts?.quiet)toast("☁️ PDF buluta kaydedilemedi: "+e.message,false);
  return null;
 }
}
window.MulkmatikPdfArsiv={upload,list,download,remove,archivedRefs,archiveInBackground,sources:SOURCES,maxBytes:MAX_BYTES};
})();
