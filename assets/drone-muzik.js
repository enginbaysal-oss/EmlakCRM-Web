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
 // 31 Ara (Engin: "kaydı başlatınca müzik devreye girmiyor"): kayıt başlarken müzik baştan, aynı ses düzeyi ve yumuşak girişle
 // hoparlörden de çalar (ne duyulacağını görmek için); kayıt bitince yumuşakça kısılır. Videoya ekleme yine MP4 çevriminde, 0. saniyeden.
 basla(){
  if(!audio)return;
  try{
   clearInterval(audio._fade);audio.loop=true;audio.currentTime=0;audio.volume=0;
   const hedef=sesDegeri(),t0=performance.now();
   audio.play().catch(()=>{});
   audio._fade=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/1500);audio.volume=hedef*k;if(k>=1)clearInterval(audio._fade)},50);
   const b=$("muzikDinle");if(b)b.textContent="⏸ Durdur";
  }catch(_){}
 },
 dur(){
  if(!audio||audio.paused)return;
  try{
   clearInterval(audio._fade);const v0=audio.volume,t0=performance.now();
   audio._fade=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/1200);audio.volume=v0*(1-k);if(k>=1){clearInterval(audio._fade);audio.loop=false;dinlemeyiDurdur()}},50);
  }catch(_){dinlemeyiDurdur()}
 },
 sonuc(r){
  if(!file)return;
  if(r&&r.startsWith("ok")){setTimeout(()=>{try{const st=document.getElementById("status");if(st)st.textContent+=" 🎵 Müzik videoya eklendi."}catch(_){}},50);return}
  setTimeout(()=>alert("Müzik bu cihazda videoya eklenemedi; video müziksiz kaydedildi. Bilgisayarda Chrome ya da Edge ile deneyebilirsiniz."),300);
 },
 kaldir
};
})();
