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
    @media(max-width:700px){
      dialog{box-sizing:border-box;width:96vw;max-width:96vw;padding:12px;max-height:92dvh}
      article{padding:10px}button,label.pick,article a{box-sizing:border-box;max-width:100%;min-height:44px;overflow-wrap:anywhere}
      section button,label.pick{width:100%;text-align:center}h2{font-size:19px}small{font-size:14px}
    }
  </style><dialog><button id="close">Kapat</button><h2>Haftalık raporlar</h2>
  <p id="info"></p><p>Yalnızca bu haftanın klasörünü seçin. Raporlar cihazınızda kalır. Aynı alıcının PDF’leri ayrı ekler olarak hazırlanır.</p>
  <label class="pick">Haftanın klasörünü seç<input hidden type="file" webkitdirectory id="folder"></label>
  <label class="pick">PDF seç<input hidden type="file" multiple accept="application/pdf,.pdf" id="files"></label>
  <button id="reset" hidden>Seçimi temizle</button><p id="summary" role="status"></p><div id="warning"></div><main></main></dialog>`;
  const q=s=>root.querySelector(s),dialog=q('dialog'),urls=[];
  const android=/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android';
  let selection=[];
  if(android){
    q('#folder').parentElement.hidden=true;
    q('#files').parentElement.firstChild.textContent='PDF’leri seç veya ekle';
    q('#info + p').textContent='Dosyalar’dan bu haftanın raporlarını seçin. Çoklu seçim için ilk PDF’ye basılı tutup diğerlerine dokunun. PDF’leri tek tek de ekleyebilirsiniz.';
  }
  q('#reset').onclick=()=>clear();
  let generation=0;
  function clear(){
    selection=[];q('#reset').hidden=true;generation++;urls.splice(0).forEach(url=>URL.revokeObjectURL(url));q('main').replaceChildren();
    for(const sel of ['#summary','#warning','#info','#files','#folder']){let node=q(sel);if(node.tagName==='INPUT')node.value='';else node.textContent=''}
  }
  function close(){clear();dialog.close()}
  function revoke(){close();btn.remove();host.remove();clearInterval(timer)}
  const timer=setInterval(()=>{if(!current())revoke()},1000);
  window.addEventListener('storage',()=>{if(!current())revoke()});
  window.addEventListener('pagehide',close);
  dialog.oncancel=clear;q('#close').onclick=close;
  btn.onclick=async()=>{
    if(!await verify()){revoke();return}
    clear();q('#info').textContent=filteredPortfolios().length+' portföy • Excel’e Aktar ile aynı liste. Sayfadaki filtreler geçerlidir.';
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
  async function load(){
    const incoming=Array.from(this.files).filter(f=>/\.pdf$/i.test(f.name));
    if(!incoming.length){q('#warning').textContent='PDF seçilmedi. Dosyalar uygulamasından PDF seçin.';return}
    const files=android?[...selection]:[];
    for(const f of incoming){
      if(android&&files.some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified))continue;
      files.push(f)
    }
    clear();const version=generation;
    if(android){selection=files;q('#reset').hidden=false}
    q('#summary').textContent='Portföyler kontrol ediliyor…';
    if(!await verify()){revoke();return}
    if(version!==generation)return;
    const all=await Promise.all(filteredPortfolios().map(contact));
    if(version!==generation||!current())return;
    const bad=[],matches=[],groups=new Map();
    for(const f of files){
      const m=f.name.match(/^Ilerleme-Raporu-(.+)-(\d{4}-\d\d-\d\d)\.pdf$/i),key=slug(m?.[1]);
      const hits=all.filter(p=>p.keys.some(k=>key&&(k===key||(key.length>=28&&k.startsWith(key)))));
      if(!m||hits.length!==1||!f.size||!hits[0].name||!/^905\d{9}$/.test(hits[0].phone)){bad.push(f.name);continue}
      matches.push({...hits[0],f,date:m[2]})
    }
    for(const item of matches){
      const xs=groups.get(item.phone)||[];xs.push(item);groups.set(item.phone,xs)
    }
    for(const [phone,xs] of groups){
      if(new Set(xs.map(x=>x.id)).size!==xs.length||new Set(xs.map(x=>x.name)).size!==1){
        bad.push(...xs.map(x=>x.f.name));groups.delete(phone);continue
      }
      const key='weekly:'+uid+':'+await hash(JSON.stringify([phone,xs.map(x=>[x.id,x.date]).sort()]));
      if(version!==generation||!current())return;
      render(xs,key)
    }
    q('#info').textContent=all.length+' portföy • Sayfadaki filtreler geçerlidir.';
    q('#summary').textContent=files.length+' PDF • '+groups.size+' alıcı • '+bad.length+' dosya ayrıldı';
    q('#warning').textContent=bad.length?'Eksik bilgi, belirsiz eşleşme veya tekrar nedeniyle gönderime alınmadı\n'+bad.join('\n'):''
  }
  for(const input of root.querySelectorAll('input'))input.onchange=function(){load.call(this).catch(()=>{clear();q('#warning').textContent='Liste okunamadı. Oturumu ve klasörü kontrol edin.'})};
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


