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
// 31 Ara: isteğe bağlı arka plan müziği. Müzik dosyası video süresine göre (kısa ise başa sarılarak) OfflineAudioContext'te
// ses düzeyi + yumuşak giriş/çıkışla çizilir, AudioEncoder ile AAC (olmazsa Opus) kodlanıp MP4'e ses izi olarak eklenir.
const SR=48000,CH=2;
function audioSupported(){return typeof window.AudioEncoder==="function"&&typeof window.AudioData==="function"&&typeof (window.OfflineAudioContext||window.webkitOfflineAudioContext)==="function"}
async function pickAudioCodec(){
 if(!audioSupported())return null;
 for(const c of [{codec:"mp4a.40.2",mux:"aac"},{codec:"opus",mux:"opus"}]){
  try{const r=await AudioEncoder.isConfigSupported({codec:c.codec,sampleRate:SR,numberOfChannels:CH,bitrate:128000});if(r?.supported)return c}catch(_){}
 }
 return null;
}
async function renderMusic(music,duration){
 const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 const len=Math.max(1,Math.ceil(duration*SR));
 const ctx=new OAC(CH,len,SR);
 const raw=await (music.file.arrayBuffer?music.file.arrayBuffer():new Response(music.file).arrayBuffer());
 const buf=await new Promise((res,rej)=>{const p=ctx.decodeAudioData(raw,res,rej);if(p&&p.then)p.then(res,rej)});
 const src=ctx.createBufferSource();src.buffer=buf;src.loop=buf.duration<duration;
 const g=ctx.createGain();const vol=Math.max(0,Math.min(1,Number(music.volume??0.6)));
 const fin=Math.min(1.5,duration/4),fout=Math.min(2.5,duration/3);
 g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(vol,fin);
 g.gain.setValueAtTime(vol,Math.max(fin,duration-fout));g.gain.linearRampToValueAtTime(0,duration);
 src.connect(g);g.connect(ctx.destination);src.start(0,Math.max(0,Number(music.offset)||0)%Math.max(0.01,buf.duration));
 return await ctx.startRendering();
}
async function encodeMusic(rendered,ac,muxer){
 let failure=null;
 const enc=new AudioEncoder({output:(chunk,meta)=>{try{muxer.addAudioChunk(chunk,meta)}catch(e){failure=e}},error:e=>{failure=e}});
 enc.configure({codec:ac.codec,sampleRate:SR,numberOfChannels:CH,bitrate:128000});
 const L=rendered.getChannelData(0),R=rendered.numberOfChannels>1?rendered.getChannelData(1):L;
 const N=1024*4;
 for(let i=0;i<L.length;i+=N){
  const n=Math.min(N,L.length-i),data=new Float32Array(n*CH);
  data.set(L.subarray(i,i+n),0);data.set(R.subarray(i,i+n),n);
  const ad=new AudioData({format:"f32-planar",sampleRate:SR,numberOfFrames:n,numberOfChannels:CH,timestamp:Math.round(i/SR*1e6),data});
  enc.encode(ad);ad.close();
  if(failure)break;
 }
 await enc.flush();try{enc.close()}catch(_){}
 if(failure)throw failure;
}
/** blob → Promise<Blob(video/mp4)>. onProgress(0..1) isteğe bağlı. opts.music={file,volume,offset} isteğe bağlı. */
async function convert(blob,onProgress,opts){
 opts=opts||{};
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
  let ac=null,musicBuf=null;
  if(opts.music&&opts.music.file&&duration>0){
   try{ac=await pickAudioCodec();if(ac)musicBuf=await renderMusic(opts.music,duration)}
   catch(e){console.warn("Müzik eklenemedi:",e);ac=null;musicBuf=null}
   if(!musicBuf){opts.musicResult="unsupported"}
  }
  const target=new Mp4Muxer.ArrayBufferTarget();
  const muxer=new Mp4Muxer.Muxer({target,video:{codec:"avc",width,height,frameRate:FPS},
   ...(musicBuf?{audio:{codec:ac.mux,numberOfChannels:CH,sampleRate:SR}}:{}),fastStart:"in-memory",firstTimestampBehavior:"offset"});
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
  if(musicBuf){await encodeMusic(musicBuf,ac,muxer);opts.musicResult="ok:"+ac.mux}
  muxer.finalize();
  if(onProgress)try{onProgress(1)}catch(_){}
  return new Blob([target.buffer],{type:"video/mp4"});
 }finally{
  try{if(encoder&&encoder.state!=="closed")encoder.close()}catch(_){}
  v.pause();v.removeAttribute("src");try{v.load()}catch(_){}
  v.remove();URL.revokeObjectURL(url);
 }
}
window.MulkmatikWhatsappMp4={convert,supported,audioSupported,pickAudioCodec};
})();
