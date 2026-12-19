/* Mulkmatik: tarayıcıda kaydedilen videoyu (WebM veya parçalı MP4) WhatsApp'ın kabul ettiği
   standart MP4'e çevirir: H.264, çift sayılı boyut, uzun kenar en çok 1920 px, 30 fps, moov başta (fast start).
   Video gizli bir <video> öğesinde oynatılır, her kare WebCodecs ile kodlanıp mp4-muxer ile paketlenir.
   Gerekli: assets/vendor/mp4-muxer-5.2.2.js (window.Mp4Muxer). */
(()=>{"use strict";
if(window.MulkmatikWhatsappMp4)return;
const MAX_SIDE=1920,FPS=30; // WhatsApp HD 1080p gönderebilir; netlik için 1280 yerine 1920
function supported(){return typeof window.VideoEncoder==="function"&&typeof window.VideoFrame==="function"&&!!window.Mp4Muxer?.Muxer}
const once=(el,ev)=>new Promise(r=>el.addEventListener(ev,r,{once:true}));
function even(n){n=Math.max(2,Math.round(n));return n-(n%2)}
async function pickCodec(width,height,bitrate){
 for(const codec of ["avc1.4d0028","avc1.42001f","avc1.640028","avc1.42e01f"]){
  try{
   const r=await VideoEncoder.isConfigSupported({codec,width,height,bitrate,framerate:FPS,avc:{format:"avc"}});
   if(r?.supported)return codec;
  }catch(_){}
 }
 return "";
}
/** blob → Promise<Blob(video/mp4)>. onProgress(0..1) isteğe bağlı. */
async function convert(blob,onProgress){
 if(!supported())throw Object.assign(Error("Bu tarayıcı MP4 dönüştürmeyi desteklemiyor."),{code:"unsupported"});
 const url=URL.createObjectURL(blob);
 const v=document.createElement("video");
 v.muted=true;v.playsInline=true;v.preload="auto";v.src=url;
 v.setAttribute("playsinline","");v.setAttribute("aria-hidden","true");
 v.style.cssText="position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1";
 document.body.appendChild(v);
 let encoder=null;
 try{
  await new Promise((res,rej)=>{
   if(v.readyState>=1)return res();
   v.addEventListener("loadedmetadata",res,{once:true});
   v.addEventListener("error",()=>rej(Error("Video okunamadı.")),{once:true});
  });
  // MediaRecorder WebM dosyalarında süre bilinmez (Infinity); sona atlayıp öğren.
  if(!Number.isFinite(v.duration)||v.duration<=0){
   v.currentTime=1e7;await Promise.race([once(v,"durationchange"),once(v,"seeked"),new Promise(r=>setTimeout(r,3000))]);
   v.currentTime=0;await Promise.race([once(v,"seeked"),new Promise(r=>setTimeout(r,2000))]);
  }
  const duration=Number.isFinite(v.duration)&&v.duration>0?v.duration:0;
  const sw=v.videoWidth||1280,sh=v.videoHeight||720,scale=Math.min(1,MAX_SIDE/Math.max(sw,sh));
  const width=even(sw*scale),height=even(sh*scale);
  const bitrate=Math.round(Math.min(10e6,Math.max(3e6,width*height*FPS*0.15)));
  const codec=await pickCodec(width,height,bitrate);
  if(!codec)throw Object.assign(Error("Bu cihaz H.264 video kodlamayı desteklemiyor."),{code:"unsupported"});
  const target=new Mp4Muxer.ArrayBufferTarget();
  const muxer=new Mp4Muxer.Muxer({target,video:{codec:"avc",width,height,frameRate:FPS},fastStart:"in-memory",firstTimestampBehavior:"offset"});
  let failure=null;
  encoder=new VideoEncoder({output:(chunk,meta)=>{try{muxer.addVideoChunk(chunk,meta)}catch(e){failure=e}},error:e=>{failure=e}});
  encoder.configure({codec,width,height,bitrate,framerate:FPS,latencyMode:"quality",avc:{format:"avc"}});
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{alpha:false});
  const step=1e6/FPS;let lastTs=-Infinity,count=0,done=false;
  const grab=(mediaTime)=>{
   if(done||failure)return;
   const ts=Math.max(0,Math.round((mediaTime??v.currentTime)*1e6));
   if(ts-lastTs<step*0.9)return;
   if(encoder.encodeQueueSize>8)return; // cihaz yetişemiyorsa kare atla, akış bozulmasın
   ctx.drawImage(v,0,0,width,height);
   const frame=new VideoFrame(canvas,{timestamp:ts,duration:Math.round(step)});
   encoder.encode(frame,{keyFrame:count%(FPS*2)===0});
   frame.close();lastTs=ts;count++;
   if(onProgress&&duration)try{onProgress(Math.min(0.99,ts/1e6/duration))}catch(_){}
  };
  const useRvfc=typeof v.requestVideoFrameCallback==="function";
  const loop=()=>{
   if(done)return;
   if(useRvfc)v.requestVideoFrameCallback((_,m)=>{grab(m.mediaTime);loop()});
   else requestAnimationFrame(()=>{if(!v.paused)grab(v.currentTime);loop()});
  };
  const ended=once(v,"ended");
  loop();
  await v.play();
  // Takılırsa (sekme arka plana alındı vb.) süre + 20 sn sonra eldeki karelerle bitir.
  // Hiç kare gelmezse (bazı telefonlar gizli videoyu çözmez) 6 sn'de vazgeç; özgün kayıt kullanılır, kullanıcı beklemez.
  const noFrames=new Promise((_,rej)=>setTimeout(()=>{if(!count)rej(Error("Video kareleri okunamadı."))},6000));
  await Promise.race([ended,noFrames,new Promise(r=>setTimeout(r,(duration?duration*1000:90000)+15000))]);
  done=true;
  if(failure)throw failure;
  if(!count)throw Error("Videodan kare okunamadı.");
  await encoder.flush();
  if(failure)throw failure;
  muxer.finalize();
  if(onProgress)try{onProgress(1)}catch(_){}
  return new Blob([target.buffer],{type:"video/mp4"});
 }finally{
  try{if(encoder&&encoder.state!=="closed")encoder.close()}catch(_){}
  v.pause();v.removeAttribute("src");try{v.load()}catch(_){}
  v.remove();URL.revokeObjectURL(url);
 }
}
window.MulkmatikWhatsappMp4={convert,supported};
})();
