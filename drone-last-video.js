/* Mulkmatik Drone: latest video replay and WhatsApp file sharing.
 * Each video stays on this device in per-account IndexedDB; never uploaded publicly.
 * No image/flight recording logic changes here.
 */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const watch=$("lastVideoWatch"),send=$("lastVideoWhatsapp"),overlay=$("lastVideoModal");
const player=$("lastVideoPlayer"),info=$("lastVideoInfo");
if(!watch||!send||!overlay||!player)return;
let latest=null,previewUrl=null,loadVersion=0,seenOwner=null;
let converting=false;
function ownerId(){
 const id=window.emlakcrmAccountDataScope?.currentUserId?.();
 return typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?id.toLowerCase():null;
}
function usable(){
 const uid=ownerId();
 return uid&&latest?.owner===uid&&latest.blob instanceof Blob&&latest.blob.size>0?latest:null;
}
function buttons(){
 const ready=!!usable();
 watch.disabled=!ready;send.disabled=!ready||converting;
 $("lastVideoSave").disabled=!ready;
 $("lastVideoSendAgain").disabled=!ready;
}
function notice(message){const element=$("status");if(element)element.textContent=message;}
function stopPreview(){
 player.pause();player.removeAttribute("src");player.load();
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}
 overlay.hidden=true;document.body.classList.remove("video-preview-open");
}
function openDB(uid){
 return new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(new Error("indexeddb_unavailable"));return;}
  const req=indexedDB.open("emlakcrm_drone_last_video__owner_"+uid,1);
  req.onupgradeneeded=()=>{
   const db=req.result;
   if(!db.objectStoreNames.contains("videos"))db.createObjectStore("videos",{keyPath:"id"});
  };
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||new Error("database_open_failed"));
  req.onblocked=()=>reject(new Error("database_blocked"));
 });
}
async function dbAction(uid,method,item){
 const db=await openDB(uid);
 return new Promise((resolve,reject)=>{
  let settled=false;
  function finish(error,value){
   if(settled)return;settled=true;
   try{db.close()}catch(_){}
   if(error)reject(error);else resolve(value);
  }
  try{
   const tx=db.transaction("videos",method==="get"?"readonly":"readwrite");
   const store=tx.objectStore("videos");
   const request=method==="get"?store.get("latest"):store.put(item);
   tx.oncomplete=()=>finish(null,request.result);
   tx.onerror=()=>finish(tx.error||new Error("video_storage_error"));
   tx.onabort=()=>finish(tx.error||new Error("video_storage_aborted"));
  }catch(error){finish(error)}
 });
}
async function restoreLast(){
 const version=++loadVersion,uid=ownerId();
 seenOwner=uid;
 if(!uid){latest=null;stopPreview();buttons();return;}
 try{
  const saved=await dbAction(uid,"get");
  if(version!==loadVersion||ownerId()!==uid)return;
  if(saved&&saved.owner===uid&&saved.blob instanceof Blob&&saved.blob.size>0){
   latest=saved;
  }else latest=null;
 }catch(_){
  if(version!==loadVersion||ownerId()!==uid)return;
  latest=null; // Never fall back to another account's video.
 }
 if(version===loadVersion)buttons();
}
function checkOwner(){
 const uid=ownerId();
 if(uid!==seenOwner){
  latest=null;stopPreview();buttons();
  void restoreLast();
 }else buttons();
}
function extFrom(blob){
 return /^video\/mp4/i.test(blob.type)?".mp4":".webm";
}
function nameFor(blob){
 return "Mulkmatik-Drone-Cekim-"+new Date().toISOString().replace(/[:.]/g,"-")+extFrom(blob);
}
// Android uygulaması (WebView) blob: bağlantısını indiremez ve dosya paylaşımı (navigator.share) yoktur:
// "Bağlantı açılamadı" hatası buradan geliyordu. Uygulamada video kısa süreli özel buluta yüklenir,
// 7 gün geçerli imzalı bağlantıyla indirilir (Chrome) ya da WhatsApp'a bağlantı olarak gönderilir.
const SB="https://tffvwxskvjuxoekwgdef.supabase.co",SBKEY="sb_publishable_ADLnhwviFBqWtBkq94Adag_ULlAuzUe",BUCKET="mulkmatik-drone-paylas";
function androidApp(){return /Android/i.test(navigator.userAgent)&&(!!window.EmlakCRMAndroid||/; wv\)/.test(navigator.userAgent))}
async function sbToken(){
 const saved=JSON.parse(sessionStorage.getItem("emlakcrm_auth_session_v1")||"null");
 if(!saved?.access_token)throw Error("Oturum bulunamadı, lütfen tekrar giriş yapın.");
 if(saved.expires_at&&saved.expires_at-Date.now()>120000)return saved.access_token;
 if(!saved.refresh_token)return saved.access_token;
 const r=await fetch(SB+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:SBKEY,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:saved.refresh_token})});
 if(!r.ok)return saved.access_token;
 const u=await r.json();
 sessionStorage.setItem("emlakcrm_auth_session_v1",JSON.stringify({...saved,access_token:u.access_token,refresh_token:u.refresh_token,expires_at:Date.now()+(u.expires_in||3600)*1000}));
 return u.access_token;
}
const linkCache=new Map();
async function cloudLink(video){
 const key=video.owner+":"+video.createdAt+":"+video.blob.size;
 const hit=linkCache.get(key);if(hit&&hit.until>Date.now())return hit.url;
 const token=await sbToken(),h={apikey:SBKEY,Authorization:"Bearer "+token};
 // 7 günden eski kendi videolarını temizle (hata olursa yüklemeye engel değil).
 try{
  const l=await fetch(SB+"/storage/v1/object/list/"+BUCKET,{method:"POST",headers:{...h,"Content-Type":"application/json"},body:JSON.stringify({prefix:video.owner+"/",limit:100})});
  if(l.ok){const old=(await l.json()).filter(o=>o.created_at&&Date.now()-Date.parse(o.created_at)>7*864e5).map(o=>video.owner+"/"+o.name);
   if(old.length)await fetch(SB+"/storage/v1/object/"+BUCKET,{method:"DELETE",headers:{...h,"Content-Type":"application/json"},body:JSON.stringify({prefixes:old})});}
 }catch(_){}
 const type=(video.blob.type||"video/mp4").split(";")[0],path=video.owner+"/"+video.createdAt+(type==="video/webm"?".webm":".mp4");
 notice("☁️ Video hazırlanıyor (yükleniyor)… bu ekranı kapatmayın");
 const up=await fetch(SB+"/storage/v1/object/"+BUCKET+"/"+path,{method:"POST",headers:{...h,"Content-Type":type,"x-upsert":"true"},body:video.blob});
 if(!up.ok)throw Error("Video yüklenemedi ("+up.status+")");
 const sg=await fetch(SB+"/storage/v1/object/sign/"+BUCKET+"/"+path,{method:"POST",headers:{...h,"Content-Type":"application/json"},body:JSON.stringify({expiresIn:7*86400})});
 if(!sg.ok)throw Error("Bağlantı oluşturulamadı ("+sg.status+")");
 const j=await sg.json(),url=SB+"/storage/v1"+(j.signedURL||j.signedUrl);
 linkCache.set(key,{url,until:Date.now()+6*864e5});
 return url;
}
function openExternal(url){const a=document.createElement("a");a.href=url;a.rel="noopener";a.target="_blank";document.body.appendChild(a);a.click();a.remove();}
async function appDownload(video){
 try{
  const url=await cloudLink(video);
  openExternal(url+"&download="+encodeURIComponent(video.filename));
  notice("⬇ Video Chrome'da indiriliyor. İnince Galeri / Dosyalar > İndirilenler'de bulabilirsiniz.");
 }catch(e){notice("Video indirilemedi: "+(e?.message||e)+". İnternet bağlantınızı kontrol edip tekrar deneyin.");}
}
async function appWhatsapp(video){
 try{
  const url=await cloudLink(video);
  const text="Mulkmatik drone çekimi 🎬\n"+url+"\n(Bağlantı 7 gün geçerlidir.)";
  openExternal("https://wa.me/?text="+encodeURIComponent(text));
  notice("WhatsApp açıldı: kişiyi seçip gönderin. Video bağlantı olarak gider; dosya olarak göndermek için önce 'Videoyu İndir' deyip WhatsApp'tan galeriden ekleyin.");
 }catch(e){notice("WhatsApp'a hazırlanamadı: "+(e?.message||e)+". İnternet bağlantınızı kontrol edip tekrar deneyin.");}
}
function download(){
 const video=usable();
 if(!video){notice("Bu hesapta son video bulunamadı.");return false;}
 if(androidApp()){void appDownload(video);return false;}
 const url=URL.createObjectURL(video.blob);
 const a=document.createElement("a");
 a.href=url;a.download=video.filename;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
 return true;
}
function openPreview(){
 const video=usable();
 if(!video){notice("Son video bulunamadı. Önce yeni bir çekim kaydedin.");return;}
 stopPreview();
 previewUrl=URL.createObjectURL(video.blob);
 player.src=previewUrl;
 info.textContent=video.filename+" • "+new Date(video.createdAt).toLocaleString("tr-TR")+
  (video.persisted===false?" • Yalnızca bu açık sekmede saklanıyor":" • Bu cihazda saklanıyor");
 overlay.hidden=false;
 document.body.classList.add("video-preview-open");
 player.load();
}
// Eski kayıtlar (WebM / parçalı MP4) WhatsApp'ta "biçim desteklenmiyor" hatası verir: önce standart MP4'e çevir.
async function ensureWhatsapp(video){
 if(video.wa||!window.MulkmatikWhatsappMp4?.supported())return {video,fresh:false};
 converting=true;buttons();
 try{
  notice("🎬 Video WhatsApp uyumlu MP4'e çevriliyor… %0 (bu ekranı kapatmayın)");
  const out=await window.MulkmatikWhatsappMp4.convert(video.blob,p=>notice("🎬 Video WhatsApp uyumlu MP4'e çevriliyor… %"+Math.round(p*100)));
  if(!out||out.size<1000)return {video,fresh:false};
  const record={...video,blob:out,filename:String(video.filename||nameFor(out)).replace(/\.(webm|mp4)$/i,"")+".mp4",wa:true};
  latest=record;
  try{await dbAction(record.owner,"put",record)}catch(_){record.persisted=false}
  return {video:record,fresh:true};
 }catch(err){
  console.warn("MP4 dönüştürme:",err);
  return {video,fresh:false};
 }finally{converting=false;buttons();}
}
async function shareViaWhatsApp(){
 let video=usable();
 if(!video){notice("Paylaşmak için önce bir video kaydı oluşturun.");return;}
 if(converting){notice("Video hâlâ hazırlanıyor, lütfen bekleyin.");return;}
 const prepared=await ensureWhatsapp(video);
 video=prepared.video;
 if(prepared.fresh){
  // Dönüştürme uzun sürdüğü için tarayıcı paylaşım iznini düşürür; kullanıcı bir kez daha dokunmalı.
  notice("✓ Video WhatsApp için hazırlandı. Göndermek için 'WhatsApp'tan Gönder'e tekrar dokunun.");
  return;
 }
 if(androidApp()){await appWhatsapp(video);return;}
 const file=new File([video.blob],video.filename,{type:(video.blob.type||"video/webm").split(";")[0]});
 if(typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[file]})){
  try{
   await navigator.share({files:[file],title:"Mulkmatik Drone Çekim"});
   notice("Paylaşım ekranı açıldı. WhatsApp'ı seçerek gönderimi tamamlayabilirsiniz.");
   return;
  }catch(error){
   if(error?.name==="AbortError"){notice("Video paylaşımı iptal edildi.");return;}
   // Native share rejected the file; use manual WhatsApp attachment.
  }
 }
 if(download()){
  const isMobile=/Android|iPad|iPhone|iPod/i.test(navigator.userAgent);
  const url=isMobile?"https://wa.me/":"https://web.whatsapp.com/";
  window.open(url,"_blank","noopener,noreferrer");
  notice("Video indirildi. WhatsApp'ta ilgili sohbeti açıp ATAÇ simgesinden video dosyasını seçin. Dosya otomatik gönderilmez."+
   (extFrom(video.blob)===".webm"?" Bu tarayıcı MP4'e çeviremedi; WhatsApp WebM dosyasını kabul etmeyebilir.":""));
 }
}
async function remember(blob,filename){
 const uid=ownerId();
 if(!(blob instanceof Blob)||!blob.size)return;
 if(!uid){notice("Video indirildi, ancak hesap doğrulanmadığı için son kayıt özelliğine eklenmedi.");return;}
 const version=++loadVersion;
 const record={id:"latest",owner:uid,blob,filename:filename||nameFor(blob),createdAt:Date.now(),persisted:true,wa:blob.mulkmatikWhatsapp===true};
 seenOwner=uid;latest=record;buttons();
 try{
  await dbAction(uid,"put",record);
  if(version===loadVersion&&ownerId()===uid){
   notice("Video indirildi ve bu hesabın son çekimi olarak cihaza kaydedildi. İzleyebilir veya WhatsApp'ta paylaşabilirsiniz.");
  }
 }catch(_){
  record.persisted=false;
  if(version===loadVersion&&ownerId()===uid){
   notice("Video indirildi. Son video bu sekmede izlenebilir; cihazda kalıcı saklama için yeterli alan/izin yok.");
  }
 }
}
watch.addEventListener("click",openPreview);
send.addEventListener("click",()=>void shareViaWhatsApp());
$("lastVideoSave").addEventListener("click",download);
$("lastVideoSendAgain").addEventListener("click",()=>void shareViaWhatsApp());
$("lastVideoClose").addEventListener("click",stopPreview);
overlay.addEventListener("click",e=>{if(e.target===overlay)stopPreview();});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!overlay.hidden){stopPreview();}
});
window.addEventListener("focus",checkOwner);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkOwner()});
window.addEventListener("storage",e=>{
 if(e.key==="emlakcrm_active_account_v1"||e.key==="emlakcrm_auth_remember_v1")checkOwner();
});
window.addEventListener("beforeunload",()=>{
 if(previewUrl)URL.revokeObjectURL(previewUrl);
});
window.emlakcrmDroneVideo={remember,androidApp};
void restoreLast();
})();