(()=>{"use strict";
const $=id=>document.getElementById(id);
const DB="emlakcrm_pdf_archive_v1__owner_"+(window.emlakcrmAccountDataScope?.currentUserId()||"anonymous");
function store(mode,item){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore("docs",{keyPath:"id"});req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction("docs",mode==="all"?"readonly":"readwrite"),s=tx.objectStore("docs"),q=mode==="all"?s.getAll():mode==="del"?s.delete(item):s.put(item);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);tx.oncomplete=()=>db.close()}})}
function b64(bytes){let result="";for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(result)}
async function save(doc){const bytes=new Uint8Array(await doc.file.arrayBuffer());if(window.EmlakCRMAndroid?.savePdf)window.EmlakCRMAndroid.savePdf(b64(bytes),doc.name);else{const url=URL.createObjectURL(doc.file),a=document.createElement("a");a.href=url;a.download=doc.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}}
async function share(doc){const bytes=new Uint8Array(await doc.file.arrayBuffer());if(window.EmlakCRMAndroid?.sharePdf){window.EmlakCRMAndroid.sharePdf(b64(bytes),doc.name);return}const f=new File([bytes],doc.name,{type:"application/pdf"});if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else alert("Önce Kaydet ile PDF'yi indirip WhatsApp'ta belge olarak gönderin.")}
let archivePreviewUrl=null;
function closeArchivePreview(){
 const target=$("archivePreview");
 if(target){target.replaceChildren();target.hidden=true;}
 if(archivePreviewUrl){URL.revokeObjectURL(archivePreviewUrl);archivePreviewUrl=null;}
}
// Önizleme tarayıcının kendi PDF görüntüleyicisine bırakılmaz: bazı bilgisayarlarda (eski tarayıcı veya
// "PDF'leri indir" ayarı) iframe boş kalıyordu. Sayfalar pdf.js ile resim olarak çizilir; olmazsa iframe'e düşülür.
let archivePdfjs=null;
async function archiveLoadPdfjs(){
 if(archivePdfjs)return archivePdfjs;
 const v="4.10.38",modern=typeof Promise.withResolvers==="function"&&typeof Array.prototype.at==="function";
 const builds=[];
 for(const cdn of ["https://cdn.jsdelivr.net/npm/pdfjs-dist@"+v,"https://unpkg.com/pdfjs-dist@"+v]){if(modern)builds.push(cdn+"/build/");builds.push(cdn+"/legacy/build/");}
 let last=null;
 for(const base of builds){
  try{const pdfjs=await import(base+"pdf.min.mjs");pdfjs.GlobalWorkerOptions.workerSrc=base+"pdf.worker.min.mjs";archivePdfjs=pdfjs;return pdfjs;}
  catch(e){last=e;console.warn("Arşiv PDF okuyucu yüklenemedi:",base,e);}
 }
 throw last||Error("PDF okuyucu yüklenemedi");
}
async function previewArchivedDocument(doc){
 const panel=$("archivePreview");
 closeArchivePreview();
 if(!(doc.file instanceof Blob)){alert("Arşiv belgesi bu cihazda okunamadı.");return;}
 archivePreviewUrl=URL.createObjectURL(doc.file);
 const myUrl=archivePreviewUrl;
 const heading=document.createElement("div");
 heading.className="archiveHeader";
 const title=document.createElement("strong");title.textContent=doc.name||"PDF Belgesi";
 const open=document.createElement("a");
 open.textContent="Yeni sekmede aç";open.href=archivePreviewUrl;open.target="_blank";open.rel="noopener noreferrer";
 const close=document.createElement("button");close.type="button";close.textContent="Önizlemeyi Kapat";
 close.className="archiveClose";close.onclick=closeArchivePreview;
 // Android uygulamasının içinde yeni sekme açılamaz; orada bu bağlantı gösterilmez (İndir kullanılır).
 heading.append(title);if(!window.EmlakCRMAndroid)heading.append(open);heading.append(close);
 const pages=document.createElement("div");
 pages.className="archivePages";
 pages.style.cssText="max-height:75vh;overflow:auto;background:#e9eef3;padding:10px;border-radius:10px;display:grid;gap:10px;justify-items:center";
 const note=document.createElement("p");note.className="note";note.textContent="Belge hazırlanıyor…";
 pages.append(note);
 panel.append(heading,pages);panel.hidden=false;
 panel.scrollIntoView({behavior:"smooth",block:"start"});
 try{
  const pdfjs=await archiveLoadPdfjs();
  const pdf=await pdfjs.getDocument({data:new Uint8Array(await doc.file.arrayBuffer())}).promise;
  if(archivePreviewUrl!==myUrl)return;
  note.remove();
  const width=Math.min(1000,Math.max(320,(pages.clientWidth||800)-20));
  const ratio=Math.min(2,window.devicePixelRatio||1);
  for(let n=1;n<=pdf.numPages;n++){
   if(archivePreviewUrl!==myUrl)return;
   const page=await pdf.getPage(n);
   const base=page.getViewport({scale:1});
   const scale=Math.min(2.2,(width*ratio)/base.width);
   const vp=page.getViewport({scale});
   const canvas=document.createElement("canvas");
   canvas.width=Math.floor(vp.width);canvas.height=Math.floor(vp.height);
   canvas.style.cssText="width:"+width+"px;max-width:100%;height:auto;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15)";
   canvas.setAttribute("aria-label",(doc.name||"PDF")+" sayfa "+n);
   await page.render({canvasContext:canvas.getContext("2d"),viewport:vp}).promise;
   pages.append(canvas);
   page.cleanup();
  }
 }catch(e){
  console.warn("Arşiv önizlemesi çizilemedi, tarayıcı görüntüleyicisi deneniyor:",e);
  if(archivePreviewUrl!==myUrl)return;
  pages.replaceChildren();
  const iframe=document.createElement("iframe");
  iframe.title=(doc.name||"PDF")+" — arşiv önizleme";
  iframe.src=myUrl;
  pages.append(iframe);
  const tip=document.createElement("p");tip.className="note";
  tip.textContent="Önizleme açılmazsa İndir ile belgeyi cihazınıza kaydedebilirsiniz.";
  pages.append(tip);
 }
}
async function archive(){
 const panel=$("pdfArchiveItems"),status=$("archiveStatus"),count=$("archiveCount");
 panel.replaceChildren();status.textContent="Kayıtlı belgeler yükleniyor…";
 try{
  const docs=(await store("all")).sort((a,b)=>String(b.time||"").localeCompare(String(a.time||"")));
  count.textContent=docs.length+" belge";
  if(!docs.length){
   status.textContent="Bu hesap için bu cihazda henüz kayıtlı PDF bulunamadı.";
   return;
  }
  status.textContent=docs.length+" kayıt bulundu. Açmak istediğin belgeyi aşağıdan seç.";
  for(const doc of docs){
   const row=document.createElement("article");row.className="archiveRow";
   const meta=document.createElement("div");meta.className="archiveMeta";
   const title=document.createElement("div");title.className="archiveName";
   title.textContent=doc.name||"İsimsiz PDF";
   const date=document.createElement("small");date.className="archiveDate";
   const parsed=new Date(doc.time);
   date.textContent=Number.isNaN(parsed.getTime())?"Tarih kaydı yok":parsed.toLocaleString("tr-TR",{dateStyle:"short",timeStyle:"short"});
   if(typeof doc.file?.size==="number")date.textContent+=" · "+Math.max(1,Math.round(doc.file.size/1024))+" KB";
   meta.append(title,date);
   const actions=document.createElement("div");actions.className="archiveActions";
   const choices=[
    ["Görüntüle",()=>previewArchivedDocument(doc),false],
    ["İndir",()=>save(doc),false],
    ["WhatsApp",()=>share(doc),false],
    ["Sil",async()=>{
     if(!confirm((doc.name||"Bu belge")+" arşivden kalıcı olarak silinsin mi?"))return;
     if(latest?.id===doc.id){latest=null;$("pdfActions").hidden=true;}
     closeArchivePreview();
     await store("del",doc.id);
     await archive();
    },true]
   ];
   for(const [label,task,danger] of choices){
    const button=document.createElement("button");button.type="button";button.textContent=label;
    if(danger)button.className="archiveDelete";
    button.onclick=async()=>{
     button.disabled=true;
     try{await task()}catch(error){status.textContent="Belge işlemi yapılamadı: "+String(error?.message||error)}
     finally{button.disabled=false;}
    };
    actions.append(button);
   }
   row.append(meta,actions);panel.append(row);
  }
 }catch(error){
  status.textContent="Arşiv listelenemedi: "+String(error?.message||error);
 }
}
function image(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error("Belge görseli açılamadı"));im.src=src})}
// The archived PDF is generated here (not by the HTML print stylesheet).
// A4 output: 1240px raster is drawn onto a 595.28pt PDF page.
const PDF_NAVY="#1653A3";
const PDF_RENDER_VERSION="Lacivert PDF v7";
const PDF_WIDTH=1240,PDF_HEIGHT=1754,PDF_A4_PT=595.28;
// The PDF renderer uses exactly 9pt; no tiny-font fallback.
function wrappedText(ctx,text,width){
 const lines=[];
 for(const paragraph of String(text).replace(/\r/g,"").split("\n")){
  if(!paragraph.trim()){lines.push("");continue;}
  let line="";
  for(const word of paragraph.trim().split(/\s+/)){
   if(line && ctx.measureText(line+" "+word).width<=width){line+=" "+word;continue;}
   if(line){lines.push(line);line="";}
   if(ctx.measureText(word).width<=width){line=word;continue;}
   let segment="";
   for(const char of word){
    if(segment && ctx.measureText(segment+char).width>width){lines.push(segment);segment=char;}
    else segment+=char;
   }
   line=segment;
  }
  lines.push(line);
 }
 return lines;
}
// PDF layout is measured in A4 raster pixels, not the mobile preview's CSS pixels.
function fieldLayout(ctx,text,width,height,points=9){
 const usableWidth=width-4,usableHeight=height-1;
 if(!Number.isFinite(usableWidth)||!Number.isFinite(usableHeight)||usableWidth<=0||usableHeight<=0)return null;
 const pixels=points*PDF_WIDTH/PDF_A4_PT;
 ctx.font="700 "+pixels+"px Arial";
 const lines=wrappedText(ctx,text,usableWidth),lineHeight=pixels*1.02;
 const neededHeight=pixels+(Math.max(0,lines.length-1)*lineHeight);
 if(neededHeight<=usableHeight+.5&&lines.every(line=>ctx.measureText(line).width<=usableWidth+.5))
  return {pixels,lineHeight,lines,points};
 return null;
}
// Tarihler kendi kutusunda tek satır kalır: yandaki sözleşme metnine taşmak yerine en çok 6,5 puntoya küçülür.
function dateLayout(ctx,field,text,width,height){
 if(window.emlakcrmInputFormat?.kindFromLabel(field?.label)!=="date")return null;
 for(let points=9;points>=6.5;points-=.5){
  const layout=fieldLayout(ctx,text,width,height,points);
  if(layout&&layout.lines.length===1)return layout;
 }
 return null;
}
// Altında basılı "…/…/20…" olan dar tarih kutuları: tarih yazılınca basılı noktalar örtülür (Rmx Kiralık Yetki, madde 7).
const COVER_PRINTED_DOTS=new Set(["f_1785879437057_po07o"]);
// Find an area on the same page for 9pt text without modifying the original template.
// The rest of the template's fillable boxes remain reserved, even if they are empty.
function autoFieldRect(ctx,field,content,allFields,alreadyPlaced){
 const base={x:PDF_WIDTH*Number(field.xPct)/100,y:PDF_HEIGHT*Number(field.yPct)/100,
   w:PDF_WIDTH*Number(field.wPct)/100,h:PDF_HEIGHT*Number(field.hPct)/100};
 if(!Object.values(base).every(Number.isFinite)||base.w<=0||base.h<=0)return null;
 const original=dateLayout(ctx,field,content,base.w,base.h)||fieldLayout(ctx,content,base.w,base.h);
 if(original)return {rect:base,layout:original,expanded:false};
 const pixelSize=9*PDF_WIDTH/PDF_A4_PT;
 ctx.font="700 "+pixelSize+"px Arial";
 const obstacles=allFields.filter(o=>o.id!==field.id&&Number(o.page)===Number(field.page)).map(o=>({
  x:PDF_WIDTH*Number(o.xPct)/100,
  y:PDF_HEIGHT*Number(o.yPct)/100,
  w:PDF_WIDTH*Number(o.wPct)/100,
  h:PDF_HEIGHT*Number(o.hPct)/100
 })).concat(alreadyPlaced);
 function clashes(rect){
  return obstacles.some(o=>[o.x,o.y,o.w,o.h].every(Number.isFinite)&&
   rect.x<o.x+o.w+2&&rect.x+rect.w>o.x-2&&rect.y<o.y+o.h+2&&rect.y+rect.h>o.y-2);
 }
 let best=null;
 const maxAdditionalW=Math.min(PDF_WIDTH*.30,PDF_WIDTH-base.w);
 const maxAdditionalH=Math.min(PDF_HEIGHT*.065,PDF_HEIGHT-base.h);
 for(let dw=0;dw<=maxAdditionalW+0.01;dw+=PDF_WIDTH*.01){
  for(const horizontal of (dw===0?["right"]:["right","left"])){
   const x=base.x-(horizontal==="left"?dw:0),w=base.w+dw;
   if(x<5||x+w>PDF_WIDTH-5)continue;
   const lines=wrappedText(ctx,content,w-4);
   if(lines.some(line=>ctx.measureText(line).width>w-3))continue;
   const needed=pixelSize+Math.max(0,lines.length-1)*pixelSize*1.02+1;
   const dh=Math.max(0,needed-base.h);
   if(dh>maxAdditionalH)continue;
   for(const vertical of (dh<.5?["down"]:["down","up"])){
    const y=base.y-(vertical==="up"?dh:0),height=base.h+dh;
    if(y<5||y+height>PDF_HEIGHT-5)continue;
    const rect={x,y,w,h:height};
    if(clashes(rect))continue;
    const layout=fieldLayout(ctx,content,w,height);
    if(!layout)continue;
    const score=dw/PDF_WIDTH+dh/PDF_HEIGHT*2+
     (horizontal==="left"?.006:0)+(vertical==="up"?.004:0);
    if(!best||score<best.score)best={rect,layout,expanded:true,score};
   }
  }
 }
 return best;
}
async function navySignature(src,width,height){
 const img=await image(src);
 const mask=document.createElement("canvas");
 mask.width=Math.max(1,Math.round(width));mask.height=Math.max(1,Math.round(height));
 const ink=mask.getContext("2d");
 ink.drawImage(img,0,0,mask.width,mask.height);
 ink.globalCompositeOperation="source-in";
 ink.fillStyle=PDF_NAVY;
 ink.fillRect(0,0,mask.width,mask.height);
 ink.globalCompositeOperation="source-over";
 return mask;
}
let lastAutoExpandedFields=0;
async function makePdf(){
 lastAutoExpandedFields=0;
 if(!window.PDFLib)throw Error("PDF motoru yüklenemedi");
 const t=templates[selected];
 if(!t)throw Error("Önce bir belge şablonu seçiniz.");
 const pdf=await PDFLib.PDFDocument.create();
 for(let pi=0;pi<t.pages.length;pi++){
  const canvas=document.createElement("canvas");
  canvas.width=PDF_WIDTH;canvas.height=PDF_HEIGHT;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("PDF çizim alanı oluşturulamadı.");
  ctx.drawImage(await image(t.pages[pi]),0,0,PDF_WIDTH,PDF_HEIGHT);
  const plannedRects=[];
  for(const f of t.fields.filter(x=>Number(x.page)===pi&&values[x.id])){
   const pos=f.type==="signature"?signaturePositions[f.id]:null;
   const x=PDF_WIDTH*Number(pos?.xPct??f.xPct)/100,y=PDF_HEIGHT*Number(pos?.yPct??f.yPct)/100;
   const w=PDF_WIDTH*Number(f.wPct)/100,h=PDF_HEIGHT*Number(f.hPct)/100;
   if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)throw Error("Şablonda geçersiz alan ölçüsü bulundu.");
   if(f.type==="signature"&&String(values[f.id]).startsWith("data:image/")){
    const sigRect={x,y,w,h};
    // Recolor saved older signatures as well, without editing their stored originals.
    ctx.drawImage(await navySignature(values[f.id],w,h),x,y,w,h);
    plannedRects.push(sigRect);
   }else{
    const content=String(values[f.id]);
    const plan=autoFieldRect(ctx,f,content,t.fields,plannedRects);
    if(!plan){
     const label=String(f.label||"Belge alanı").slice(0,90);
     throw Error("“"+label+"” alanındaki metin 9 puntoda diğer alanlara taşmadan sığdırılamıyor. Lütfen metni kısaltın veya şablon alanını düzenleyin. PDF oluşturulmadı.");
    }
    if(plan.expanded)lastAutoExpandedFields++;
    const {rect,layout}=plan;
    plannedRects.push(rect);
    ctx.save();
    const covered=COVER_PRINTED_DOTS.has(f.id);
    if(covered){ctx.fillStyle="#fff";ctx.fillRect(x+2,y,w-2,h)}
    const top=covered&&layout.lines.length===1?Math.max(1,h-layout.pixels):1;
    ctx.font="700 "+layout.pixels+"px Arial";
    ctx.fillStyle=PDF_NAVY;ctx.textBaseline="top";
    layout.lines.forEach((line,i)=>ctx.fillText(line,rect.x+2,rect.y+top+i*layout.lineHeight));
    ctx.restore();
   }
  }
  const png=await pdf.embedPng(canvas.toDataURL("image/png"));
  const page=pdf.addPage([PDF_A4_PT,841.89]);
  page.drawImage(png,{x:0,y:0,width:PDF_A4_PT,height:841.89});
 }
 return new Blob([await pdf.save()],{type:"application/pdf"});
}
let latest=null;
$("print").textContent="PDF Oluştur";
const pdfVersionBadge=document.createElement("span");
pdfVersionBadge.id="pdfRendererVersion";
pdfVersionBadge.className="badge";
pdfVersionBadge.style.cssText="display:inline-flex;align-items:center;gap:5px;color:#1653A3;background:#edf4ff;border:1px solid #93b8e6;font-weight:750";
pdfVersionBadge.textContent="● "+PDF_RENDER_VERSION+" · 9 punto · otomatik sığdırma";
$("print").after(pdfVersionBadge);
$("print").onclick=async()=>{const b=$("print");b.disabled=true;b.textContent="PDF hazırlanıyor…";try{const file=await makePdf(),name=String(templates[selected].name||"Belge").replace(/[\\/:*?"<>|]/g," ").slice(0,80)+".pdf";latest={id:String(Date.now())+"-"+Math.random(),name,time:new Date().toISOString(),file};await store("put",latest);void window.MulkmatikPdfArsiv?.archiveInBackground(file,{name,source:"emlakasistan",sourceRef:latest.id,createdAt:latest.time});$("pdfActions").hidden=false;$("status").textContent="✓ PDF kaydedildi · Sabit 9 punto · "+PDF_RENDER_VERSION+" · "+(lastAutoExpandedFields?lastAutoExpandedFields+" alan otomatik sığdırıldı. Belgeyi arşivden kontrol edin.":"Tüm alanlar sığdı.")+" Önceden basılmış şablon metinleri korunur.";await archive();$("pdfActions").scrollIntoView({block:"center"})}catch(e){alert("PDF oluşturulamadı: "+e.message)}finally{b.disabled=false;b.textContent="PDF Oluştur"}};
$("pdfSave").onclick=()=>latest&&save(latest).catch(e=>alert(e.message));
$("pdfShare").onclick=()=>latest&&share(latest).catch(e=>alert(e.message));
$("archiveOpen").onclick=async()=>{
 const panel=$("pdfArchive"),button=$("archiveOpen");
 panel.hidden=false;button.setAttribute("aria-expanded","true");
 button.textContent="📂 Belge Arşivi Açık";
 closeArchivePreview();await archive();
 panel.scrollIntoView({behavior:"smooth",block:"start"});
};
$("archiveClose").onclick=()=>{
 const panel=$("pdfArchive"),button=$("archiveOpen");
 panel.hidden=true;button.setAttribute("aria-expanded","false");
 button.textContent="📂 Belge Arşivini Aç";
 closeArchivePreview();
};
})();