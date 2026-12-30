// Ajanda: haftalık takvim görünümü (28 Ara 2026); günlük görünüm (30 Ara 2026).
// Günler sütun, saatler satır. Boş hücreye tıklayınca o gün/saatle yeni hatırlatma formu açılır,
// hatırlatmaya tıklayınca detay kartı açılır. Kayıt/düzenleme/silme index.html'deki mevcut işleyicileri kullanır.
(function(){
 "use strict";
 const MOD_KEY="mulkmatik_ajanda_gorunum_v1";
 const GUNLER=["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"];
 const GUN_UZUN=["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
 const AYLAR=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
 const $=id=>document.getElementById(id);
 const h=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const iki=n=>String(n).padStart(2,"0");
 const gunStr=d=>d.getFullYear()+"-"+iki(d.getMonth()+1)+"-"+iki(d.getDate());
 function haftaBasi(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
 let hafta=haftaBasi(new Date());
 let gun=(()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate(),12)})();
 const takvimModu=m=>m==="takvim"||m==="gun";
 let mod=(()=>{try{return localStorage.getItem(MOD_KEY)||"takvim"}catch{return "takvim"}})();

 function veri(){try{return (typeof data!=="undefined"&&data&&Array.isArray(data.tasks))?data:null}catch{return null}}
 function musteri(d,t){return d.clients.find(c=>String(c.id)===String(t.clientId))||null}
 function durum(t){
  const bugun=gunStr(new Date()),g=String(t.date).slice(0,10);
  if(t.done)return {k:"bitti",ad:"Tamamlandı"};
  if(g<bugun)return {k:"gecikti",ad:"Gecikti"};
  if(g===bugun)return {k:"bugun",ad:"Bugün"};
  return {k:"yakin",ad:"Yaklaşan"};
 }

 function stilEkle(){
  if($("ajTakvimStil"))return;
  const st=document.createElement("style");st.id="ajTakvimStil";
  st.textContent=`
#agendaView.ajTakvimModu #ajListeAlani{display:none!important}
#agendaView:not(.ajTakvimModu) #ajTakvim{display:none!important}
.ajMod{display:flex;gap:6px;margin:4px 0 12px;flex-wrap:wrap}
.ajMod button{flex:0 0 auto}
.ajMod button.aktif{background:#12375f!important;color:#fff!important}
.ajUst{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.ajUst .ajBaslik{font-weight:800;font-size:17px;color:#12375f}
.ajUst .ajNav{display:flex;gap:6px}
.ajOzet{font-size:13px;color:#4a6276;margin:0 0 8px}
.ajIzgaraKap{overflow:auto;max-height:72vh;border:1px solid #d5e2ec;border-radius:12px;background:#fff;-webkit-overflow-scrolling:touch}
.ajIzgara{display:grid;grid-template-columns:52px repeat(7,minmax(118px,1fr));min-width:878px}
.ajIzgara.gunluk{grid-template-columns:60px 1fr;min-width:0}
.ajIzgara.gunluk .ajHucre{min-height:58px;padding:4px 8px}
.ajIzgara.gunluk .ajKayit{font-size:14px;padding:7px 10px}
.ajIzgara.gunluk .ajKayit span{font-size:12.5px;white-space:normal}
.ajBas[data-aj-gun]{cursor:pointer}.ajBas[data-aj-gun]:hover{background:#e3eef7}.ajBas.bugun[data-aj-gun]:hover{background:#1c4a78}
.ajIzgara>div{border-right:1px solid #e6eef4;border-bottom:1px solid #e6eef4;min-height:54px}
.ajBas{position:sticky;top:0;z-index:3;background:#f3f8fb;text-align:center;padding:6px 4px;min-height:0!important;font-size:13px;color:#2b4a63}
.ajBas b{display:block;font-size:18px;color:#12375f}
.ajBas.bugun{background:#12375f;color:#dfeefa}.ajBas.bugun b{color:#fff}
.ajKose{position:sticky;left:0;top:0;z-index:4;background:#f3f8fb;min-height:0!important}
.ajSaat{position:sticky;left:0;z-index:2;background:#f8fbfd;font-size:12px;color:#62798b;text-align:right;padding:4px 6px 0 0}
.ajHucre{padding:3px;cursor:pointer;position:relative}
.ajHucre:hover{background:#f2f8fd}
.ajHucre.bugunSut{background:#fffaf0}
.ajHucre:empty:hover::after{content:"+";position:absolute;right:6px;top:2px;color:#9fb6c7;font-weight:800}
.ajKayit{display:block;width:100%;text-align:left;border:0!important;border-left:4px solid #1d6fb8!important;background:#e7f1fb!important;background-image:none!important;color:#123552;border-radius:7px;padding:4px 6px;margin:0 0 3px;font:600 12px/1.25 system-ui,sans-serif;cursor:pointer;box-shadow:0 1px 2px rgba(16,46,80,.12)}
.ajKayit span{display:block;font-weight:500;color:#4d6679;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ajKayit.gecikti{border-left-color:#c41e2c!important;background:#fdecee!important}
.ajKayit.bugun{border-left-color:#e8590c!important;background:#fff1e6!important}
.ajKayit.bitti{border-left-color:#2b8a3e!important;background:#ebf7ee!important;color:#5d7466;text-decoration:line-through}
.ajKart{position:fixed;inset:0;z-index:9999;background:rgba(10,30,50,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.ajKart .ic{background:#fff;border-radius:16px;max-width:430px;width:100%;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.35);max-height:90vh;overflow:auto}
.ajKart h3{margin:0 0 6px;font-size:20px;color:#12375f}
.ajKart .zaman{font-size:15px;font-weight:700;color:#24496a;margin-bottom:8px}
.ajKart .rozet{display:inline-block;border-radius:20px;padding:3px 10px;font-size:12px;font-weight:700;color:#fff;background:#1d6fb8}
.ajKart .rozet.gecikti{background:#c41e2c}.ajKart .rozet.bugun{background:#e8590c}.ajKart .rozet.bitti{background:#2b8a3e}
.ajKart .musteri{margin:12px 0;padding:10px 12px;border-radius:10px;background:#f3f8fb;font-size:14px;line-height:1.5}
.ajKart .musteri a{font-weight:700}
.ajKart .eylem{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.ajKart .eylem button{flex:1 1 auto}
@media(max-width:640px){.ajIzgara:not(.gunluk){grid-template-columns:44px repeat(7,minmax(104px,1fr));min-width:772px}.ajUst .ajBaslik{font-size:15px}}
`;
  document.head.appendChild(st);
 }

 function kur(){
  const view=$("agendaView");if(!view||$("ajTakvim"))return !!$("ajTakvim");
  const kart=$("taskList")?.closest("section.card");if(!kart)return false;
  stilEkle();
  // Liste görünümüne ait öğeleri bir kaba al (form dışında kalanlar).
  const liste=document.createElement("div");liste.id="ajListeAlani";
  const filtre=kart.querySelector("[data-task-view]")?.parentElement;
  [filtre,$("taskSearch"),$("taskSummary"),$("taskList")].filter(Boolean).forEach((el,i,arr)=>{if(i===0)el.before(liste);liste.appendChild(el)});
  const modBar=document.createElement("div");modBar.className="ajMod";
  modBar.innerHTML='<button type="button" class="secondary" data-aj-mod="gun">🗓️ Günlük</button><button type="button" class="secondary" data-aj-mod="takvim">📅 Haftalık</button><button type="button" class="secondary" data-aj-mod="liste">📋 Liste</button>';
  liste.before(modBar);
  const tk=document.createElement("div");tk.id="ajTakvim";
  tk.innerHTML='<div class="ajUst"><div class="ajBaslik" id="ajBaslik"></div><div class="ajNav"><button type="button" class="secondary" data-aj-git="-1" id="ajGeri">‹ Önceki</button><button type="button" class="secondary" data-aj-git="0" id="ajSimdi">Bu hafta</button><button type="button" class="secondary" data-aj-git="1" id="ajIleri">Sonraki ›</button></div></div><p class="ajOzet" id="ajOzet"></p><div class="ajIzgaraKap" id="ajIzgaraKap"><div class="ajIzgara" id="ajIzgara"></div></div><p class="mini" style="margin-top:8px"><span style="color:#1d6fb8">■</span> Yaklaşan · <span style="color:#e8590c">■</span> Bugün · <span style="color:#c41e2c">■</span> Geciken · <span style="color:#2b8a3e">■</span> Tamamlanan<br><span id="ajIpucuHafta">Telefonda günler arasında parmağınızla sağa-sola kaydırın. Gün başlığına dokununca o günün günlük görünümü açılır. </span>Boş bir saate dokunarak o gün ve saate hatırlatma ekleyin. Kayda dokununca ayrıntılar açılır.</p>';
  modBar.after(tk);
  modBar.addEventListener("click",e=>{const b=e.target.closest("[data-aj-mod]");if(!b)return;mod=b.dataset.ajMod;try{localStorage.setItem(MOD_KEY,mod)}catch{}ciz()});
  tk.addEventListener("click",e=>{
   const git=e.target.closest("[data-aj-git]");
   if(git){const n=Number(git.dataset.ajGit);
    if(mod==="gun"){if(n===0){const x=new Date();gun=new Date(x.getFullYear(),x.getMonth(),x.getDate(),12)}else gun.setDate(gun.getDate()+n);hafta=haftaBasi(gun)}
    else{if(n===0)hafta=haftaBasi(new Date());else hafta.setDate(hafta.getDate()+7*n)}
    ciz(true);return}
   const gb=e.target.closest("[data-aj-gun]");
   if(gb){const [y,a,g]=gb.dataset.ajGun.split("-").map(Number);gun=new Date(y,a-1,g,12);mod="gun";try{localStorage.setItem(MOD_KEY,mod)}catch{}ciz(true);return}
   const kayit=e.target.closest("[data-aj-kayit]");
   if(kayit){kartAc(kayit.dataset.ajKayit);return}
   const hucre=e.target.closest("[data-aj-hucre]");
   if(hucre)yeniKayit(hucre.dataset.ajHucre);
  });
  return true;
 }

 function yeniKayit(zaman){
  try{if(typeof editingTaskId!=="undefined"&&editingTaskId&&typeof resetTaskEditor==="function")resetTaskEditor()}catch{}
  const form=$("taskForm");if(!form)return;
  form.classList.remove("hide");
  $("taskDate").value=zaman;$("taskTitle").focus();
  form.scrollIntoView({behavior:"smooth",block:"center"});
 }

 function ciz(saataKaydir){
  if(!kur())return;
  const view=$("agendaView");view.classList.toggle("ajTakvimModu",takvimModu(mod));
  document.querySelectorAll("[data-aj-mod]").forEach(b=>b.classList.toggle("aktif",b.dataset.ajMod===mod));
  if(!takvimModu(mod))return;
  const gunluk=mod==="gun";
  const d=veri();const izgara=$("ajIzgara");if(!izgara)return;
  if(gunluk)hafta=haftaBasi(gun);
  const gunler=gunluk?[new Date(gun)]:[...Array(7)].map((_,i)=>{const x=new Date(hafta);x.setDate(x.getDate()+i);return x});
  izgara.classList.toggle("gunluk",gunluk);
  $("ajGeri").setAttribute("aria-label",gunluk?"Önceki gün":"Önceki hafta");$("ajIleri").setAttribute("aria-label",gunluk?"Sonraki gün":"Sonraki hafta");
  $("ajSimdi").textContent=gunluk?"Bugün":"Bu hafta";$("ajIpucuHafta").style.display=gunluk?"none":"";
  const ilk=gunler[0],son=gunler[6];
  if(gunluk)$("ajBaslik").textContent=GUN_UZUN[(ilk.getDay()+6)%7]+", "+ilk.getDate()+" "+AYLAR[ilk.getMonth()]+" "+ilk.getFullYear()+(gunStr(ilk)===gunStr(new Date())?" · Bugün":"");
  else $("ajBaslik").textContent=ilk.getDate()+(ilk.getMonth()!==son.getMonth()?" "+AYLAR[ilk.getMonth()]:"")+(ilk.getFullYear()!==son.getFullYear()?" "+ilk.getFullYear():"")+" – "+son.getDate()+" "+AYLAR[son.getMonth()]+" "+son.getFullYear();
  const gunSet=new Set(gunler.map(gunStr));
  const kayitlar=(d?d.tasks:[]).filter(t=>typeof t.date==="string"&&gunSet.has(t.date.slice(0,10))).sort((a,b)=>a.date.localeCompare(b.date));
  const saatOf=t=>{const m=/T(\d{2})/.exec(t.date);return m?Number(m[1]):9};
  let bas=8,bit=20;kayitlar.forEach(t=>{const s=saatOf(t);bas=Math.min(bas,s);bit=Math.max(bit,s)});
  const bugun=gunStr(new Date());
  const geciken=kayitlar.filter(t=>durum(t).k==="gecikti").length,acik=kayitlar.filter(t=>!t.done).length;
  const donem=gunluk?"Bu gün":"Bu hafta";
  $("ajOzet").textContent=kayitlar.length?(donem+" "+kayitlar.length+" hatırlatma · "+acik+" açık"+(geciken?" · "+geciken+" geciken":"")):(gunluk?"Bu gün":"Bu hafta")+" için kayıtlı hatırlatma yok.";
  let html='<div class="ajKose"></div>'+gunler.map(g=>'<div class="ajBas'+(gunStr(g)===bugun?' bugun':'')+'"'+(gunluk?'':' data-aj-gun="'+gunStr(g)+'" title="Günlük görünümde aç"')+'>'+(gunluk?GUN_UZUN:GUNLER)[(g.getDay()+6)%7]+'<b>'+g.getDate()+(gunluk?' '+AYLAR[g.getMonth()]:'')+'</b></div>').join("");
  for(let s=bas;s<=bit;s++){
   html+='<div class="ajSaat" data-aj-saat="'+s+'">'+iki(s)+':00</div>';
   gunler.forEach(g=>{
    const gs=gunStr(g);
    const icerik=kayitlar.filter(t=>t.date.slice(0,10)===gs&&saatOf(t)===s).map(t=>{
     const m=d?musteri(d,t):null,dr=durum(t);
     return '<button type="button" class="ajKayit '+dr.k+'" data-aj-kayit="'+h(t.id)+'" title="'+h(t.title)+'">'+h(t.date.slice(11,16))+' '+h(t.title)+(m?'<span>'+h(m.name)+'</span>':'')+'</button>';
    }).join("");
    html+='<div class="ajHucre'+(gs===bugun?' bugunSut':'')+'" data-aj-hucre="'+gs+'T'+iki(s)+':00">'+icerik+'</div>';
   });
  }
  izgara.innerHTML=html;
  if(saataKaydir!==false){
   const hedef=kayitlar.find(t=>!t.done)||null,s=hedef?saatOf(hedef):Math.min(Math.max(new Date().getHours(),bas),bit);
   const el=izgara.querySelector('[data-aj-saat="'+s+'"]'),kap=$("ajIzgaraKap");
   if(el&&kap&&saataKaydir)kap.scrollTop=Math.max(0,el.offsetTop-60);
  }
 }

 function kartKapat(){document.querySelector(".ajKart")?.remove()}
 function kartAc(id){
  const d=veri();if(!d)return;const t=d.tasks.find(x=>String(x.id)===String(id));if(!t)return;
  kartKapat();
  const dt=new Date(t.date.slice(0,10)+"T12:00:00"),dr=durum(t),m=musteri(d,t);
  let musteriHtml="";
  if(m){
   const tel=String(m.phone||"");let n=tel.replace(/\D/g,"");if(n.length===10&&n.startsWith("5"))n="90"+n;else if(n.length===11&&n.startsWith("05"))n="9"+n;
   const talep=[m.type,m.dealType,m.propertyType,[m.city,m.district,m.neighborhood].filter(Boolean).join(" / ")].filter(Boolean).join(" · ");
   musteriHtml='<div class="musteri">👤 <b>'+h(m.name)+'</b>'+(talep?'<br><span class="mini">'+h(talep)+'</span>':'')+(tel?'<br>☎ <a href="tel:'+h(tel.replace(/[^0-9+]/g,""))+'">'+h(tel)+'</a>'+(/^\d{11,15}$/.test(n)?' · <a href="https://wa.me/'+n+'" target="_blank" rel="noopener">WhatsApp</a>':''):'')+(m.note?'<br><span class="mini">Not: '+h(String(m.note).slice(0,200))+'</span>':'')+'</div>';
  }else musteriHtml='<div class="musteri">Genel hatırlatma (müşteriye bağlı değil)</div>';
  const kap=document.createElement("div");kap.className="ajKart";kap.setAttribute("role","dialog");kap.setAttribute("aria-modal","true");
  kap.innerHTML='<div class="ic"><span class="rozet '+dr.k+'">'+dr.ad+'</span><h3>'+h(t.title)+'</h3><div class="zaman">📅 '+GUN_UZUN[(dt.getDay()+6)%7]+', '+dt.getDate()+' '+AYLAR[dt.getMonth()]+' '+dt.getFullYear()+' · ⏰ '+h(t.date.slice(11,16))+'</div>'+musteriHtml+
   '<div class="eylem"><button type="button" class="secondary" data-edit-task="'+h(t.id)+'">✏️ Düzenle</button><button type="button" data-toggle-task="'+h(t.id)+'">'+(t.done?'↩ Geri al':'✓ Tamamla')+'</button><button type="button" class="danger" data-task="'+h(t.id)+'">Sil</button><button type="button" class="secondary" data-aj-kapat>Kapat</button></div></div>';
  kap.addEventListener("click",e=>{
   if(e.target===kap||e.target.closest("[data-aj-kapat]")){kartKapat();return}
   // Düzenle/Tamamla/Sil: mevcut belge işleyicileri çalışsın, ardından kart kapansın.
   if(e.target.closest("[data-edit-task],[data-toggle-task],[data-task]"))setTimeout(kartKapat,0);
  });
  document.body.appendChild(kap);
  kap.querySelector("[data-aj-kapat]").focus();
 }
 document.addEventListener("keydown",e=>{if(e.key==="Escape")kartKapat()});

 // Ana render her çalıştığında takvimi de tazele.
 function sar(){
  if(typeof render!=="function"||render.__ajSarili)return false;
  const eski=render;
  const yeni=function(){const r=eski.apply(this,arguments);try{ciz(false)}catch(e){console.warn("Ajanda takvimi",e)}return r};
  yeni.__ajSarili=true;
  try{render=yeni}catch{return false}
  return true;
 }
 function basla(){sar();ciz(true)}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",basla);else basla();
 window.addEventListener("hashchange",()=>{if(location.hash==="#agenda")ciz(true)});
 window.mulkmatikAjandaTakvim={ciz,kartAc};
})();
