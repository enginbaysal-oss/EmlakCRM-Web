/* Mulkmatik Drone: arka plan müziği seçimi (31 Ara 2026).
   Kullanıcı kendi cihazından bir ses dosyası seçer; dosya yalnız bu sayfanın belleğinde durur (sunucuya yüklenmez,
   kaydedilmez). Kayıt bitince whatsapp-mp4.js MP4'e çevirirken müziği ses izi olarak ekler.
   window.MulkmatikDroneMuzik.secim() → {file, volume, name} | null */
(()=>{"use strict";
if(window.MulkmatikDroneMuzik)return;
const $=id=>document.getElementById(id);
let file=null,url="",audio=null;
const MAX=60*1024*1024;
function sesDegeri(){return Math.max(0.1,Math.min(1,Number($("muzikSes")?.value||60)/100))}
function dinlemeyiDurdur(){if(audio){audio.pause();audio.currentTime=0}const b=$("muzikDinle");if(b)b.textContent="▶ Dinle"}
function ciz(){
 const ad=$("muzikAd"),ayar=$("muzikAyar"),sec=$("muzikSecBtn");
 if(ad)ad.textContent=file?file.name:"yok";
 if(ayar)ayar.hidden=!file;
 if(sec)sec.textContent=file?"🎵 Müziği değiştir":"🎵 Müzik seç";
}
function kaldir(){
 dinlemeyiDurdur();
 if(url)URL.revokeObjectURL(url);
 file=null;url="";audio=null;
 const inp=$("muzikDosya");if(inp)inp.value="";
 ciz();
}
function sec(f){
 if(!f)return;
 const tipOk=/^audio\//.test(f.type||"")||/\.(mp3|m4a|aac|wav|ogg|oga|opus)$/i.test(f.name||"");
 if(!tipOk){alert("Lütfen bir müzik dosyası seçin (MP3, M4A, WAV, OGG).");return}
 if(f.size>MAX){alert("Müzik dosyası çok büyük (en çok 60 MB).");return}
 kaldir();
 file=f;url=URL.createObjectURL(f);
 audio=new Audio(url);audio.preload="auto";audio.volume=sesDegeri();
 audio.addEventListener("ended",dinlemeyiDurdur);
 audio.addEventListener("error",()=>{alert("Bu müzik dosyası bu cihazda çalınamıyor. Başka bir dosya (MP3) deneyin.");kaldir()});
 ciz();
}
function kur(){
 const inp=$("muzikDosya");if(!inp)return;
 inp.addEventListener("change",()=>sec(inp.files&&inp.files[0]));
 $("muzikSecBtn")?.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();inp.click()}});
 $("muzikDinle")?.addEventListener("click",()=>{
  if(!audio)return;
  if(audio.paused){audio.volume=sesDegeri();audio.play().then(()=>{$("muzikDinle").textContent="⏸ Durdur"}).catch(()=>{})}
  else dinlemeyiDurdur();
 });
 $("muzikSes")?.addEventListener("input",()=>{const v=Math.round(sesDegeri()*100);$("muzikSesOut").textContent="%"+v;if(audio)audio.volume=sesDegeri()});
 $("muzikKaldir")?.addEventListener("click",kaldir);
 // Kayıt başlarken dinlemeyi durdur.
 $("record")?.addEventListener("click",dinlemeyiDurdur,true);
 // Destek yoksa (ör. eski Safari) baştan söyle.
 const conv=window.MulkmatikWhatsappMp4;
 if(conv&&(!conv.supported()||!conv.audioSupported())){
  const n=document.querySelector("#muzikKutu .muzikNot");
  if(n)n.textContent="Bu tarayıcı videoya müzik eklemeyi desteklemiyor (Chrome ya da Edge'in güncel sürümünü kullanın). Seçseniz de video müziksiz kaydedilir.";
 }
 ciz();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",kur);else kur();
window.MulkmatikDroneMuzik={
 secim(){return file?{file,volume:sesDegeri(),name:file.name}:null},
 sonuc(r){
  if(!file)return;
  if(r&&r.startsWith("ok"))return;
  setTimeout(()=>alert("Müzik bu cihazda videoya eklenemedi; video müziksiz kaydedildi. Bilgisayarda Chrome ya da Edge ile deneyebilirsiniz."),300);
 },
 kaldir
};
})();
