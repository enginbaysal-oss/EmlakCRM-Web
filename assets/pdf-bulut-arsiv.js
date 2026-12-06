/* Mulkmatik PDF Arşivim
   - Kalıcı kopya CİHAZDA tutulur (IndexedDB: mulkmatik_pdf_arsiv_v1__owner_<kullanıcı-id>).
   - Bulut (Supabase, özel "mulkmatik-pdf-arsiv" bucket'ı) yalnızca 24 saatlik geçiş alanıdır: aynı hesapla açılan
     diğer cihazlar belgeyi bu süre içinde kendi arşivine indirir. Sunucu 24 saati geçen bulut kopyalarını siler
     (Edge Function mulkmatik-pdf-arsiv-temizle, saatlik pg_cron). Tablo satırı, aynı belgenin tekrar eklenmemesi için kalır.
   Erişim RLS ile yalnızca sahibine açıktır. */
(()=>{"use strict";
if(window.MulkmatikPdfArsiv)return;
const API="https://tffvwxskvjuxoekwgdef.supabase.co",KEY="sb_publishable_ADLnhwviFBqWtBkq94Adag_ULlAuzUe";
const BUCKET="mulkmatik-pdf-arsiv",TABLE="emlakcrm_pdf_archive";
const SESSION_KEY="emlakcrm_auth_session_v1",REMEMBER_KEY="emlakcrm_auth_remember_v1";
const MAX_BYTES=25*1024*1024,CLOUD_HOURS=24;
const SOURCES={"emlakasistan":"EmlakAsistan","pdf-imzala":"PDF İmzala","portfoy-rapor":"Portföy Raporu","yukleme":"Yüklenen PDF","diger":"Diğer"};

/* ---------- oturum ---------- */
function readSaved(){
 for(const [store,key] of [[sessionStorage,SESSION_KEY],[localStorage,REMEMBER_KEY]]){
  try{const s=JSON.parse(store.getItem(key)||"null");if(s?.access_token)return s}catch{}
 }
 return null;
}
function jwtSub(token){
 try{const p=String(token).split(".")[1];return String(JSON.parse(atob(p.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(p.length/4)*4,"="))).sub||"").toLowerCase()}catch{return ""}
}
function currentUid(){const s=readSaved();return s?jwtSub(s.access_token):""}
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
 if(/row-level security|violates|policy/i.test(msg))return "Bulut geçiş alanı dolu (24 saatte en fazla 200 MB). Belge bu cihazda kayıtlı.";
 if(/payload too large|maximum allowed size|exceeded/i.test(msg)||status===413)return "PDF 25 MB sınırını aşıyor.";
 if(status===401)return "Oturum süresi doldu. Lütfen yeniden giriş yapın.";
 return msg||"Buluta ulaşılamadı (HTTP "+status+").";
}
function cleanName(name){
 let n=String(name||"Belge").replace(/[\\/:*?"<>|\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,190);
 if(!/\.pdf$/i.test(n))n+=".pdf";
 return n||"Belge.pdf";
}
function uuid(){return crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==="x"?r:(r&3|8)).toString(16)})}
function validDate(d){const t=d?new Date(d):null;return t&&!Number.isNaN(t.getTime())&&t<=new Date()?t.toISOString():null}

/* ---------- cihazdaki kalıcı arşiv ---------- */
function openDb(uid){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("mulkmatik_pdf_arsiv_v1__owner_"+uid,1);
  req.onupgradeneeded=()=>req.result.createObjectStore("docs",{keyPath:"id"});
  req.onerror=()=>reject(req.error||Error("Cihaz arşivi açılamadı"));
  req.onsuccess=()=>resolve(req.result);
 });
}
async function local(mode,arg){
 const uid=currentUid();
 if(!uid)throw Object.assign(Error("PDF Arşivim için önce Mulkmatik hesabınıza giriş yapın."),{code:"no_session"});
 const d=await openDb(uid);
 return new Promise((resolve,reject)=>{
  const tx=d.transaction("docs",mode==="all"?"readonly":"readwrite"),s=tx.objectStore("docs");
  const q=mode==="all"?s.getAll():mode==="del"?s.delete(arg):s.put(arg);
  q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
  tx.oncomplete=()=>d.close();tx.onabort=()=>{d.close();reject(tx.error||Error("Cihaz arşivine yazılamadı"))};
 });
}
async function localList(){return ((await local("all"))||[]).sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")))}
async function askPersistent(){try{if(navigator.storage?.persist&&!(await navigator.storage.persisted?.()))await navigator.storage.persist()}catch{}}

/* ---------- bulut (24 saatlik geçiş) ---------- */
async function cloudUpload(rec){
 const {uid}=await session();
 const path=uid+"/"+rec.id+".pdf";
 await request("/storage/v1/object/"+BUCKET+"/"+path,{method:"POST",headers:{"Content-Type":"application/pdf","x-upsert":"false"},body:rec.file});
 try{
  await request("/rest/v1/"+TABLE,{method:"POST",headers:{"Content-Type":"application/json",Prefer:"return=minimal"},
   body:JSON.stringify({id:rec.id,name:rec.name,source:rec.source,source_ref:rec.source_ref,storage_path:path,size_bytes:rec.size_bytes,created_at:rec.created_at})});
 }catch(e){
  await request("/storage/v1/object/"+BUCKET+"/"+path,{method:"DELETE"}).catch(()=>{});
  if(e.status===409||/duplicate key/i.test(e.detail||""))return false;
  throw e;
 }
 return true;
}
async function cloudActive(){
 const {data}=await request("/rest/v1/"+TABLE+"?select=id,name,source,source_ref,storage_path,size_bytes,created_at,uploaded_at&cloud_deleted_at=is.null&order=uploaded_at.desc&limit=1000");
 return Array.isArray(data)?data:[];
}
async function archivedRefs(source){
 const {data}=await request("/rest/v1/"+TABLE+"?select=source_ref&source=eq."+encodeURIComponent(source)+"&source_ref=not.is.null&limit=5000");
 return new Set((Array.isArray(data)?data:[]).map(r=>String(r.source_ref)));
}
async function cloudDownload(row){
 const {res}=await request("/storage/v1/object/authenticated/"+BUCKET+"/"+row.storage_path,{},true);
 if(!res.ok)throw Error(res.status===404||res.status===400?"Bulut kopyası artık yok.":"PDF indirilemedi (HTTP "+res.status+").");
 return new Blob([await res.arrayBuffer()],{type:"application/pdf"});
}
async function cloudForget(rec){
 const {uid}=await session();
 const path=rec.storage_path||uid+"/"+rec.id+".pdf";
 await request("/storage/v1/object/"+BUCKET+"/"+path,{method:"DELETE"}).catch(e=>{if(e.status!==404&&e.status!==400)throw e});
 await request("/rest/v1/"+TABLE+"?id=eq."+encodeURIComponent(rec.id),{method:"PATCH",headers:{"Content-Type":"application/json",Prefer:"return=minimal"},
  body:JSON.stringify({cloud_deleted_at:new Date().toISOString()})}).catch(()=>{});
}

/* ---------- dışa açık işlemler ---------- */
function sameDoc(list,source,ref){return ref?list.find(r=>r.source===source&&String(r.source_ref)===String(ref))||null:null}
/** PDF'yi önce bu cihaza kalıcı kaydeder, sonra 24 saatliğine buluta koyar. Aynı kaynak belgesi ikinci kez eklenmez. */
async function add(blob,{name,source="diger",sourceRef=null,createdAt=null,cloud=true}={}){
 if(!(blob instanceof Blob)||!blob.size)throw Error("Arşivlenecek PDF boş.");
 if(blob.size>MAX_BYTES)throw Error("PDF 25 MB sınırını aşıyor.");
 if(!SOURCES[source])source="diger";
 const ref=sourceRef==null?null:String(sourceRef).slice(0,200);
 const existing=sameDoc((await local("all"))||[],source,ref);
 if(existing)return {record:existing,duplicate:true};
 const file=blob.type==="application/pdf"?blob:new Blob([blob],{type:"application/pdf"});
 const rec={id:uuid(),name:cleanName(name),source,source_ref:ref,created_at:validDate(createdAt)||new Date().toISOString(),size_bytes:file.size,file,cloud_until:null};
 await local("put",rec);
 notify();void askPersistent();
 let cloudError=null;
 if(cloud){
  try{if(await cloudUpload(rec)){rec.cloud_until=new Date(Date.now()+CLOUD_HOURS*3600e3).toISOString();await local("put",rec)}}
  catch(e){cloudError=e;console.warn("PDF Arşivim bulut kopyası:",e)}
 }
 return {record:rec,duplicate:false,cloudError};
}
/** Son 24 saatte başka cihazdan buluta konan belgeleri bu cihaza indirir. */
async function sync(){
 const rows=await cloudActive();
 const mine=(await local("all"))||[];
 const byId=new Map(mine.map(r=>[r.id,r]));
 let added=0;
 for(const row of rows){
  const until=new Date(new Date(row.uploaded_at||row.created_at).getTime()+CLOUD_HOURS*3600e3).toISOString();
  const have=byId.get(row.id)||sameDoc(mine,row.source,row.source_ref);
  if(have){if(have.id===row.id&&have.cloud_until!==until){have.cloud_until=until;have.storage_path=row.storage_path;await local("put",have)}continue}
  try{
   const file=await cloudDownload(row);
   const rec={id:row.id,name:row.name,source:row.source,source_ref:row.source_ref,created_at:row.created_at,size_bytes:file.size,file,cloud_until:until,storage_path:row.storage_path};
   await local("put",rec);mine.push(rec);added++;
  }catch(e){console.warn("PDF Arşivim eşitleme:",e)}
 }
 if(added)notify();
 return added;
}
/** Belgeyi bu cihazdan siler; bulut kopyası hâlâ duruyorsa onu da kaldırır. */
async function remove(rec){
 await local("del",rec.id);
 if(rec.cloud_until&&new Date(rec.cloud_until)>new Date())await cloudForget(rec).catch(e=>console.warn(e));
 notify();
}
function notify(){try{window.dispatchEvent(new CustomEvent("mulkmatik-pdf-arsiv-degisti"))}catch{}}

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
/* Üretilen bir PDF'yi arka planda arşivler. Hata ana işi durdurmaz. */
async function archiveInBackground(blob,opts={}){
 try{
  const r=await add(blob,opts);
  if(!r.duplicate&&!opts.quiet)toast("📂 PDF Arşivim'e kaydedildi",true);
  return r;
 }catch(e){
  if(e.code==="no_session")return null;
  console.warn("PDF Arşivim:",e);
  if(!opts.quiet)toast("📂 PDF arşive kaydedilemedi: "+e.message,false);
  return null;
 }
}
window.MulkmatikPdfArsiv={add,sync,localList,remove,archivedRefs,archiveInBackground,askPersistent,currentUid,
 sources:SOURCES,maxBytes:MAX_BYTES,cloudHours:CLOUD_HOURS};
})();
