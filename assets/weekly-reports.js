// Private pilot. Contact data comes only from the signed-in user's own portfolio list.
(async function weeklyReports(){
  'use strict';
  const ownerHash='4b25da6c8deecc8349c80cf51621f974b21cf526d0718d5ff930772f357a0921';
  const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
  const uid=window.emlakcrmAccountDataScope?.currentUserId?.();
  if(!uid || !window.crypto?.subtle || await hash(uid)!==ownerHash)return;
  const current=()=>window.emlakcrmAccountDataScope?.currentUserId?.()===uid && localStorage.getItem('emlakcrm_active_account_v1')===uid;
  async function verify(){
    try{return current() && (await externalSourceVerified())?.uid===uid && current()}catch{return false}
  }
  const anchor=document.getElementById('exportPortfolios');
  if(!anchor||!await verify())return;
  const btn=document.createElement('button');
  btn.type='button';btn.textContent='Haftalık WhatsApp raporları';anchor.after(btn);
  const host=document.createElement('div'), root=host.attachShadow({mode:'closed'});
  document.body.append(host);
  root.innerHTML=`<style>
    dialog{border:0;background:#f2f6fa;color:#153455;border-radius:16px;width:min(850px,90vw);max-height:85vh;padding:18px;font:15px/1.5 system-ui}
    dialog::backdrop{background:#10234199}h2{margin:0 0 8px}button,a,label.pick{display:inline-block;background:#185797;color:white;text-decoration:none;font:inherit;cursor:pointer;border:none;border-radius:7px;padding:9px;margin:4px 4px 4px 0}
    button:disabled{opacity:.5;cursor:default}article{background:white;border-radius:10px;padding:14px;margin:12px 0;overflow-wrap:anywhere}
    article a{background:#e3edf6;color:#153455}article a.web,button.send{background:#08745c;color:white}
    [hidden]{display:none!important}#close{float:right}#warning{color:#a42735;white-space:pre-wrap;overflow-wrap:anywhere}
    small{display:block}summary{cursor:pointer}input[type=checkbox]{width:19px;height:19px;vertical-align:middle}
    article.done{border-left:6px solid #058054}p{margin:8px 0}
    #records,#review{overflow-wrap:anywhere;padding:8px 0}#records div,#review div{max-height:200px;overflow:auto}#review button{padding:5px;margin:3px}
    @media(max-width:700px){
      dialog{box-sizing:border-box;width:96vw;max-width:96vw;padding:12px;max-height:92dvh}
      article{padding:10px}button,label.pick,article a{box-sizing:border-box;max-width:100%;min-height:44px;overflow-wrap:anywhere}
      section button,label.pick{width:100%;text-align:center}h2{font-size:19px}small{font-size:14px}
    }
  </style><dialog><button id="close">Kapat</button><h2>Haftalık raporlar</h2>
  <p id="info"></p><p>Yalnızca bu haftanın klasörünü seçin. Raporlar cihazınızda kalır. Aynı alıcının PDF’leri ayrı ekler olarak hazırlanır.</p>
  <label class="pick">Haftanın klasörünü seç<input hidden type="file" webkitdirectory id="folder"></label>
  <label class="pick">PDF seç<input hidden type="file" multiple accept="application/pdf,.pdf" id="files"></label>
  <label class="pick" hidden>Tek PDF ekle<input hidden type="file" accept="application/pdf" id="single"></label>
  <label class="pick">ZIP’ten PDF ekle<input hidden type="file" accept=".zip,application/zip,application/x-zip-compressed" id="zip"></label>
  <details id="review" hidden><summary>Seçilen PDF’leri kontrol et</summary><div></div></details>
  <details id="records"><summary>Portföy listesini kontrol et</summary><div></div></details>
  <button id="reset" hidden>Seçimi temizle</button><p id="summary" role="status"></p><div id="warning"></div><main></main></dialog>`;
  const q=s=>root.querySelector(s),dialog=q('dialog'),urls=[];
  const android=/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android'||(navigator.maxTouchPoints>0&&matchMedia('(max-width: 850px)').matches);
  let selection=[];
  q('#single').parentElement.hidden=false;
  if(android){
    q('#folder').parentElement.hidden=true;
    q('#files').parentElement.firstChild.textContent='Toplu PDF seç';
    q('#files').parentElement.before(q('#single').parentElement);
    q('#info + p').textContent='Her PDF’den sonra Aç’a basın. Sonraki dosya için tekrar PDF ekleyin. Tüm haftayı tek seferde almak için ZIP seçebilirsiniz.';
  }
  q('#reset').onclick=()=>{clear();showRecords(inventory())};
  let generation=0;
  function clear(){
    q('#review').hidden=true;q('#review div').replaceChildren();q('#records div').replaceChildren();
    q('#single').parentElement.firstChild.textContent='Tek PDF ekle';
    selection=[];q('#reset').hidden=true;generation++;urls.splice(0).forEach(url=>URL.revokeObjectURL(url));q('main').replaceChildren();
    for(const sel of ['#summary','#warning','#info','#files','#folder','#single']){let node=q(sel);if(node.tagName==='INPUT')node.value='';else node.textContent=''}
  }
  function close(){clear();dialog.close()}
  function revoke(){close();btn.remove();host.remove();clearInterval(timer)}
  const timer=setInterval(()=>{if(!current())revoke()},1000);
  window.addEventListener('storage',()=>{if(!current())revoke()});
  window.addEventListener('pagehide',close);
  dialog.oncancel=clear;q('#close').onclick=close;
  btn.onclick=async()=>{
    if(!await verify()){revoke();return}
    clear();showRecords(inventory());
    dialog.showModal()
  };
  const slug=s=>String(s||'').replaceAll('²','2').toUpperCase().replaceAll('İ','I').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'');
  async function contact(p){
    let phone=String(p.phone||'').replace(/\D/g,'').replace(/^(0090|90|0)?(5\d{9})$/,'90$2');
    // Private pilot correction for the previously confirmed stale number.
    if(await hash(phone)==='3028b4e0ea9b33c6662a7d8e3523d83daba7d50d59303d8666ed87da3f746fbb')phone=phone.slice(0,-2)+'53';
    const keys=[slug(p.title)];
    if(/\/P02544763(?:[/?#]|$)/.test(p.listingUrl||''))keys.push('UNCUBOZKOY-DE-6-1-ASANSORLU-DUBLEKS-DAIRE','UNCUBOZKOY-DE-IZMIRDEN-DAIRE-TAKASLI-6-1-ASANSORLU-DUBLEKS-DAIRE');
    return {phone,keys,name:String(p.owner||'').trim(),id:p.id||keys[0],title:p.title}
  }
  function inventory(){
    const raw=filteredPortfolios(),seen=new Set(),list=[];
    for(const p of raw){
      const ref=String(p.listingUrl||'').match(/\/(P\d{6,})(?:[/?#]|$)/i)?.[1]?.toUpperCase()||p.id;
      const k=JSON.stringify([ref,slug(p.title),String(p.owner||'').trim(),String(p.phone||'').replace(/\D/g,'')]);
      if(ref&&seen.has(k))continue;
      seen.add(k);list.push(p)
    }
    return {raw,list}
  }
  function showRecords({raw,list},matched){
    q('#info').textContent='Bu cihazdaki filtreli liste • '+raw.length+' kayıt'+(raw.length===list.length?'':' • '+(raw.length-list.length)+' aynı kayıt tek sayıldı');
    const box=q('#records div');box.replaceChildren();
    list.forEach((p,i)=>{
      const row=document.createElement('p');
      row.textContent=(i+1)+'. '+(matched?(matched.has(i)?'✓ ':'PDF eşleşmedi · '):'')+(p.title||'Başlıksız');
      box.append(row)
    });
    q('#records summary').textContent='Portföy listesini kontrol et ('+list.length+')'
  }
  async function readReportsZip(file){
    const limit=80*1024*1024;
    if(file.size>limit)throw Error('ZIP 80 MB sınırını aşıyor.');
    const raw=await file.arrayBuffer(),view=new DataView(raw);
    const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    let end=raw.byteLength-22;
    while(end>=0 && end>=raw.byteLength-65557 && u32(end)!==0x06054b50)end--;
    if(end<0||u32(end)!==0x06054b50||u16(end+10)>1000)throw Error('Standart bir ZIP dosyası seçin.');
    let offset=u32(end+16),total=0;
    const result=[],decoder=new TextDecoder();
    for(let n=0;n<u16(end+10);n++){
      if(u32(offset)!==0x02014b50)throw Error('ZIP dizini okunamadı.');
      const start=u32(offset+42),packed=u32(offset+20),size=u32(offset+24),method=u16(offset+10),flags=u16(offset+8),length=u16(offset+28),crc=u32(offset+16);
      const path=decoder.decode(new Uint8Array(raw,offset+46,length));
      offset+=46+length+u16(offset+30)+u16(offset+32);
      const name=path.split(/[\\/]/).pop();
      if(!/\.pdf$/i.test(name)||name.startsWith('._')||path.startsWith('__MACOSX/'))continue;
      if((flags&1)||![0,8].includes(method))throw Error('Şifresiz ve standart sıkıştırılmış ZIP seçin.');
      if(u32(start)!==0x04034b50||result.length>=100||(total+=size)>limit)throw Error('ZIP içeriği geçersiz veya 100 PDF / 80 MB sınırını aşıyor.');
      const pos=start+30+u16(start+26)+u16(start+28);
      if(pos+packed>raw.byteLength)throw Error('ZIP eksik.');
      let stream=new Blob([new Uint8Array(raw,pos,packed)]).stream();
      if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
      const reader=stream.getReader(),pieces=[];
      let bytes=0,check=-1;
      while(true){
        const {done,value}=await reader.read();if(done)break;
        if((bytes+=value.length)>size){await reader.cancel();throw Error('Geçersiz ZIP boyutu.')}
        for(const byte of value){check^=byte;for(let j=0;j<8;j++)check=(check>>>1)^((check&1)?0xedb88320:0)}
        pieces.push(value)
      }
      if(bytes!==size||((~check)>>>0)!==crc)throw Error('ZIP içinde hasarlı dosya var.');
      const pdf=new File(pieces,name,{type:'application/pdf',lastModified:file.lastModified});
      if(await pdf.slice(0,5).text()!=='%PDF-')throw Error('Geçersiz PDF • '+name);
      result.push(pdf)
    }
    if(!result.length)throw Error('ZIP içinde PDF bulunamadı.');
    return result
  }
  async function load(){
    const selected=Array.from(this.files);
    if(!selected.length)return;
    const source=this.id,version=generation;
    const fresh=this.cloneNode(false);
    fresh.value='';fresh.onchange=this.onchange;this.replaceWith(fresh);
    let incoming=selected.filter(f=>/\.pdf$/i.test(f.name));
    if(source==='zip'){
      q('#warning').textContent='ZIP açılıyor…';
      try{incoming=await readReportsZip(selected[0])}
      catch(err){if(version===generation)q('#warning').textContent='ZIP açılamadı. '+err.message;return}
      if(version!==generation||!current())return
    }
    if(!incoming.length){q('#warning').textContent='PDF seçilmedi. Dosyalar uygulamasından PDF seçin.';return}
    const files=source==='folder'?[]:[...selection];
    for(const f of incoming){
      if(source!=='folder'&&files.some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified))continue;
      files.push(f)
    }
    return refresh(files);
  }
  async function refresh(files){
    clear();const version=generation;
    if(!files.length){showRecords(inventory());return}
    {
      q('#review').hidden=false;
      q('#review summary').textContent='Seçilen PDF’ler ('+files.length+') • Kontrol et veya çıkar';
      files.forEach((f,i)=>{
        const row=document.createElement('p'),remove=document.createElement('button');
        remove.textContent='Çıkar';remove.onclick=()=>refresh(files.filter((_,j)=>i!==j)).catch(()=>{q('#warning').textContent='Seçim yenilenemedi.'});
        row.append(remove,f.name);q('#review div').append(row)
      })
    }
    selection=files;q('#reset').hidden=false;
    q('#single').parentElement.firstChild.textContent='Sıradaki PDF’yi ekle ('+files.length+' seçildi)';
    q('#summary').textContent='Portföyler kontrol ediliyor…';
    if(!await verify()){revoke();return}
    if(version!==generation)return;
    const records=inventory(),all=await Promise.all(records.list.map(contact));
    if(version!==generation||!current())return;
    const bad=[],matches=[],groups=new Map(),matched=new Set();
    for(const f of files){
      const m=f.name.replace(/ *\(\d+\)(?=\.pdf$)/i,'').match(/^Ilerleme-Raporu-(.+)-(\d{4}-\d\d-\d\d)\.pdf$/i),key=slug(m?.[1]);
      const hits=all.filter(p=>p.keys.some(k=>key&&(k===key||(key.length>=28&&k.startsWith(key)))));
      const issue=!m?'Rapor adı tanınmadı':!hits.length?'Portföy bulunamadı':hits.length>1?'Birden fazla portföy eşleşti':!f.size?'Dosya boş':!hits[0].name||!/^905\d{9}$/.test(hits[0].phone)?'Alıcı veya telefon eksik':'';
      if(issue){bad.push(issue+' • '+f.name);continue}
      matched.add(all.indexOf(hits[0]));
      matches.push({...hits[0],f,date:m[2]})
    }
    for(const item of matches){
      const xs=groups.get(item.phone)||[];xs.push(item);groups.set(item.phone,xs)
    }
    for(const [phone,xs] of groups){
      if(new Set(xs.map(x=>x.id)).size!==xs.length||new Set(xs.map(x=>x.name)).size!==1){
        const error=new Set(xs.map(x=>x.id)).size!==xs.length?'Aynı portföy için birden çok PDF var. Fazla PDF’yi çıkarın.':'Aynı numarada farklı isimler var.';
        bad.push(error+' '+xs.map(x=>x.f.name).join(' • '));groups.delete(phone);continue
      }
      const key='weekly:'+uid+':'+await hash(JSON.stringify([phone,xs.map(x=>[x.id,x.date]).sort()]));
      if(version!==generation||!current())return;
      render(xs,key)
    }
    showRecords(records,matched);
    q('#summary').textContent=files.length+' PDF • '+matched.size+' portföy eşleşti • '+groups.size+' alıcı • '+bad.length+' dosya ayrıldı';
    q('#warning').textContent=bad.length?'Eksik bilgi, belirsiz eşleşme veya tekrar nedeniyle gönderime alınmadı\n'+bad.join('\n'):''
  }
  for(const input of root.querySelectorAll('input'))input.onchange=function(){
    const task=load.call(this),v=generation;
    task.catch(()=>{if(v===generation){q('#summary').textContent='Liste okunamadı. Oturumu kontrol edin.';q('main').replaceChildren()}})
  };
  function render(xs,key){
    const {name,phone}=xs[0],files=xs.map(x=>x.f),e=document.createElement('article');
    const msg='Sayın '+name+',\n\n'+(xs.length>1?'Gayrimenkullerinizin haftalık ilerleme raporlarını':'Gayrimenkulünüzün haftalık ilerleme raporunu')+' ekte paylaşıyorum. Sorularınız için bana ulaşabilirsiniz.\n\nSaygılarımla,\nEngin Baysal\nRE/MAX İlyada 3';
    e.innerHTML='<b></b><div></div><details><summary>Mesajı göster</summary><p style="white-space:pre-wrap"></p></details><label><input type="checkbox"> Alıcı, tarih ve PDF’leri kontrol ettim</label><section hidden><a class="web" target="_blank" rel="noopener noreferrer">WhatsApp Web’de mesajı aç</a><button class="names">PDF adlarını kopyala</button><button class="copy">Mesajı kopyala</button><button class="send">Cihazdan PDF paylaş</button></section><small role="status"></small><button class="mark"></button>';
    q('main').append(e);
    const get=s=>e.querySelector(s),check=get('input'),mark=get('.mark'),note=get('small'),share=get('.send');
    get('b').textContent=name+' • +'+phone+' • '+xs.length+' PDF';get('p').textContent=msg;
    for(const x of xs){
      const a=document.createElement('a');a.href=URL.createObjectURL(x.f);urls.push(a.href);a.target='_blank';a.rel='noopener';a.textContent=x.f.name;get('div').append(a)
    }
    const extension='gljjgcoggoeclmdmmcpbhecmaaicjcoa';
    if(window.chrome?.runtime?.sendMessage){
      chrome.runtime.sendMessage(extension,{type:'ping'},response=>{
        if(chrome.runtime.lastError||!response?.ready||!e.isConnected)return;
        const auto=document.createElement('button');auto.className='send';auto.textContent=response.version?'WhatsApp Web’e PDF ekle • '+response.version:'WhatsApp Web’e PDF ekle • 1.0';
        get('section').prepend(auto);
        auto.onclick=async()=>{
          if(!current()||!check.checked||auto.disabled)return;
          auto.disabled=true;note.textContent='PDF dosyaları okunuyor…';
          function limit(p,ms,text){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(text)),ms)})]).finally(()=>clearTimeout(timer))}
          try{
            if(files.length>20||files.reduce((sum,f)=>sum+f.size,0)>24*1024*1024)throw Error('Tek işlemde en fazla 20 PDF ve toplam 24 MB seçin.');
            const pdf=[];
            for(const f of files){
              const data=await limit(new Promise((resolve,reject)=>{
                const reader=new FileReader();reader.onerror=()=>reject(Error('Klasörü tekrar seçin.'));
                reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(f)
              }),10000,'PDF okunamadı. Klasörü yeniden seçin.');
              if(!data.startsWith('JVBERi0'))throw Error('Geçersiz PDF. Dosyayı kontrol edin.');
              pdf.push({name:f.name,data})
            }
            note.textContent='Mulkmatik oturumu doğrulanıyor…';
            if(!await limit(verify(),12000,'Oturum doğrulanamadı. Ana sayfadan tekrar giriş yapın.')||!e.isConnected||!check.checked||!current())throw Error('Oturumu kontrol edin.');
            note.textContent='WhatsApp Web sekmesi açılıyor. Sekmeye geçip alıcıyı kontrol edin.';
            const res=await limit(chrome.runtime.sendMessage(extension,{type:'prepare',phone,name,msg,pdf}),response.version?42000:175000,'WhatsApp sekmesinden yanıt alınamadı. Tekrar denemeden önce açılan sohbeti kontrol edin.');
            note.textContent=res?.received?res.message:res?.preview?'Önizleme açıldı. Ekleri kontrol edip WhatsApp’ta gönderin.':res?.error||'WhatsApp sekmesini kontrol edin.';
          }catch(err){note.textContent=err.message||'Eklentiye bağlanılamadı.'}
          finally{auto.disabled=false}
        };
      })
    }
    let supported=false;try{supported=!!navigator.share&&navigator.canShare({files})}catch{}
    share.hidden=!supported;
    if(android){
      get('.web').hidden=true;get('.names').hidden=true;
      share.textContent='PDF’leri paylaş • WhatsApp’ı seç';
      get('section').prepend(share);
      if(!supported){
        const chat=document.createElement('a');
        chat.href='https://wa.me/'+phone+'?text='+encodeURIComponent(msg);
        chat.textContent='WhatsApp’ı aç • yalnızca mesaj';chat.target='_blank';chat.rel='noopener noreferrer';
        get('section').prepend(chat)
      }
    }
    const web=get('.web');web.href='https://web.whatsapp.com/send?phone='+phone+'&text='+encodeURIComponent(msg);
    web.onclick=()=>{if(!current()||!check.checked)return false;note.textContent='Sohbeti kontrol edin. + → Belge ile rapor klasörünü açın ve '+files.length+' PDF seçin. Ekleri kontrol edip gönderin.'};
    get('.names').onclick=async()=>{
      if(!current()||!check.checked)return;
      const names=files.map(f=>'"'+f.name+'"').join(' ');
      try{
        await navigator.clipboard.writeText(names);
        note.textContent=files.length+' PDF adı kopyalandı. WhatsApp Web → + → Belge ile rapor klasörüne gidin. Dosya adı alanına Ctrl+V yapıp Aç’a basın. Ekleri kontrol edin.';
      }catch{note.textContent='Kopyalama yapılamadı. PDF’leri rapor klasöründen sohbete sürükleyin.'}
    };
    share.onclick=async()=>{
      if(!current()||!check.checked)return;
      try{await navigator.share({files,text:msg});note.textContent='WhatsApp’ta alıcıyı ve gönderimi doğrulayın.'}
      catch(err){note.textContent=err.name==='AbortError'?'Paylaşım iptal edildi.':android?'Paylaşım açılamadı. Mesajı kopyalayıp WhatsApp’ta belgeleri ekleyin.':'Paylaşım tamamlanmadı. Web seçeneğini kullanabilirsiniz.'}
    };
    get('.copy').onclick=async()=>{try{await navigator.clipboard.writeText(msg);note.textContent='Mesaj kopyalandı.'}catch{note.textContent='Mesajı göster bölümünden metni kopyalayın.'}};
    function update(){
      const sent=localStorage.getItem(key)==='1';e.classList.toggle('done',sent);
      check.disabled=sent;get('section').hidden=sent||!check.checked;
      mark.disabled=!sent&&!check.checked;mark.textContent=sent?'Gönderildi işaretini kaldır':'Gönderdim';
      note.textContent=sent?'Gönderildi olarak işaretlediniz.':android?(supported?'Paylaşım menüsünde WhatsApp’ı ve doğru alıcıyı seçin. Mesaj aktarılmazsa Mesajı kopyala düğmesini kullanın.':'Bu tarayıcı seçilen ekleri paylaşamıyor. WhatsApp’ta ataç → Belge ile PDF ekleyin.'):'WhatsApp Web mesajı hazırlar. PDF’leri klasörden sohbete sürükleyin veya PDF adlarını kopyalayıp + → Belge ile ekleyin.'
    }
    mark.onclick=()=>{if(!current())return;if(localStorage.getItem(key))localStorage.removeItem(key);else localStorage.setItem(key,'1');check.checked=false;update()};
    check.onchange=update;update()
  }
})().catch(()=>{ /* A failed session check keeps the pilot hidden. */ });


