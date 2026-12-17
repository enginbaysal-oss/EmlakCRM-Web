/* Mulkmatik lansman fiyatı duyurusu.
 * - Açılış kartı (splash): sayfa açıldıktan kısa süre sonra ekranın ortasında, geri sayımlı.
 *   Günde bir kez gösterilir; abonelik satın alma sayfasında gösterilmez.
 * - Üst şerit: her sayfada; kapatılırsa o gün tekrar gösterilmez.
 * 31 Aralık 2026 23:59 (Türkiye) sonrasında hiçbiri gösterilmez. */
(function(){
  var END=Date.parse("2026-12-31T23:59:59+03:00");
  if(!(Date.now()<END))return;
  try{if(window.top!==window.self)return;}catch(_){return;}
  /* Android ve iPhone uygulamasında fiyat/satın alma duyurusu gösterilmez (mağaza ödeme kuralları). */
  try{if(window.EmlakCRMAndroid||/[?&]apk=/.test(location.search)||document.documentElement.classList.contains("play-app"))return;}catch(_){}
  var today=new Date().toISOString().slice(0,10);
  var BAR_KEY="mulkmatik-lansman-duyuru-kapali";
  var POP_KEY="mulkmatik-lansman-splash-gosterildi";
  function get(k){try{return localStorage.getItem(k);}catch(_){return null;}}
  function set(k,v){try{localStorage.setItem(k,v);}catch(_){}}
  var onBuyPage=/abonelik-satin-al\.html/.test(location.pathname);
  var BUY="abonelik-satin-al.html";

  var css=""+
  ".mk-lansman{position:relative;z-index:9998;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;"+
    "padding:11px 46px 11px 16px;background:linear-gradient(90deg,#ed6a18,#f2994a,#ed6a18);background-size:200% 100%;"+
    "animation:mkShine 6s linear infinite;color:#fff;font:700 15px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center;box-shadow:0 3px 14px rgba(0,0,0,.25)}"+
  ".mk-lansman b{color:#102e50}.mk-lansman a{display:inline-block;background:#102e50;color:#fff;text-decoration:none;font-weight:800;padding:7px 15px;border-radius:999px;white-space:nowrap}"+
  ".mk-lansman button{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:transparent;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:6px}"+
  "@keyframes mkShine{0%{background-position:0 0}100%{background-position:200% 0}}"+
  ".mk-pop-bg{position:fixed;inset:0;z-index:10000;background:rgba(6,18,34,.72);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);"+
    "display:flex;align-items:center;justify-content:center;padding:18px;animation:mkFade .35s ease both}"+
  ".mk-pop{position:relative;width:min(460px,100%);border-radius:26px;overflow:hidden;color:#fff;text-align:center;"+
    "background:radial-gradient(circle at 50% -10%,#2a6fd6 0,#163c6e 45%,#0c2240 100%);box-shadow:0 30px 80px rgba(0,0,0,.55);"+
    "font-family:system-ui,-apple-system,'Segoe UI',sans-serif;animation:mkPop .55s cubic-bezier(.2,1.4,.4,1) both}"+
  ".mk-pop-x{position:absolute;right:12px;top:10px;background:rgba(255,255,255,.14);border:0;color:#fff;width:36px;height:36px;border-radius:50%;font-size:22px;cursor:pointer}"+
  ".mk-pop-in{padding:30px 26px 26px}"+
  ".mk-tag{display:inline-block;background:#ed6a18;color:#fff;font-weight:900;font-size:13px;letter-spacing:.12em;padding:7px 14px;border-radius:999px;animation:mkPulse 1.6s ease-in-out infinite}"+
  ".mk-h{margin:16px 0 4px;font-size:27px;font-weight:900;line-height:1.15}"+
  ".mk-sub{margin:0 0 16px;font-size:15px;opacity:.88}"+
  ".mk-price{display:flex;align-items:flex-end;justify-content:center;gap:16px;margin:6px 0 4px}"+
  ".mk-now{font-size:64px;font-weight:900;line-height:1;color:#ffd27a;text-shadow:0 4px 24px rgba(255,190,80,.45)}"+
  ".mk-now small{font-size:24px}"+
  ".mk-later{font-size:14px;font-weight:700;opacity:.9;padding-bottom:10px;text-align:left;line-height:1.25}.mk-later b{display:block;font-size:20px;font-weight:900}"+
  ".mk-note{font-size:13.5px;opacity:.85;margin:4px 0 16px}"+
  ".mk-cd{display:flex;justify-content:center;gap:8px;margin:0 0 20px}"+
  ".mk-cd div{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:14px;min-width:66px;padding:9px 6px}"+
  ".mk-cd b{display:block;font-size:26px;font-weight:900;font-variant-numeric:tabular-nums}"+
  ".mk-cd span{font-size:11.5px;opacity:.8;text-transform:uppercase;letter-spacing:.06em}"+
  ".mk-cta{display:block;background:#ed6a18;color:#fff;text-decoration:none;font-weight:900;font-size:18px;padding:15px 18px;border-radius:16px;"+
    "box-shadow:0 10px 26px rgba(237,106,24,.45);animation:mkPulse 1.6s ease-in-out infinite}"+
  ".mk-cta:hover{background:#d4560a}"+
  ".mk-later-btn{margin-top:12px;background:none;border:0;color:#fff;opacity:.7;font-size:14px;cursor:pointer;text-decoration:underline}"+
  ".mk-conf{position:absolute;top:-12px;width:9px;height:14px;border-radius:2px;opacity:.9;animation:mkFall linear forwards}"+
  "@keyframes mkFade{from{opacity:0}to{opacity:1}}"+
  "@keyframes mkPop{0%{opacity:0;transform:scale(.6) translateY(30px)}100%{opacity:1;transform:none}}"+
  "@keyframes mkPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}"+
  "@keyframes mkFall{to{transform:translateY(620px) rotate(540deg);opacity:0}}"+
  "@media(max-width:600px){.mk-lansman{font-size:13.5px;padding:10px 40px 10px 12px}.mk-h{font-size:23px}.mk-now{font-size:54px}.mk-cd div{min-width:58px}}"+
  "@media(prefers-reduced-motion:reduce){.mk-pop,.mk-pop-bg,.mk-tag,.mk-cta,.mk-lansman{animation:none}.mk-conf{display:none}}";

  function addStyle(){
    if(document.getElementById("mk-lansman-css"))return;
    var st=document.createElement("style");st.id="mk-lansman-css";st.textContent=css;document.head.appendChild(st);
  }

  function showBar(){
    if(get(BAR_KEY)===today||document.querySelector(".mk-lansman"))return;
    var bar=document.createElement("div");bar.className="mk-lansman";bar.setAttribute("role","note");
    bar.innerHTML="<span>🎉 <b>Lansman fiyatında son günler!</b> 12 aylık abonelik <b>31 Aralık'a kadar 750 TL</b>, "+
      "1 Ocak'tan itibaren <b>1.000 TL</b>.</span>"+
      (onBuyPage?"":"<a href=\""+BUY+"\">Fırsatı kaçırma</a>")+
      "<button type=\"button\" aria-label=\"Duyuruyu kapat\">×</button>";
    bar.querySelector("button").addEventListener("click",function(){bar.remove();set(BAR_KEY,today);});
    document.body.insertBefore(bar,document.body.firstChild);
  }

  function pad(n){return (n<10?"0":"")+n;}
  function showPop(){
    if(onBuyPage||get(POP_KEY)===today||document.querySelector(".mk-pop-bg"))return;
    set(POP_KEY,today);
    var bg=document.createElement("div");bg.className="mk-pop-bg";
    bg.innerHTML="<div class=\"mk-pop\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"mkPopTitle\">"+
      "<button type=\"button\" class=\"mk-pop-x\" aria-label=\"Kapat\">×</button><div class=\"mk-pop-in\">"+
      "<span class=\"mk-tag\">LANSMAN FIRSATI · SON GÜNLER</span>"+
      "<h2 class=\"mk-h\" id=\"mkPopTitle\">Yeni yıl gelmeden<br>Mulkmatik'e geç!</h2>"+
      "<p class=\"mk-sub\">12 aylık abonelik, tüm modüller dahil</p>"+
      "<div class=\"mk-price\"><div class=\"mk-now\">750<small> TL</small></div><div class=\"mk-later\">Yeni yılda<b>1.000 TL</b></div></div>"+
      "<p class=\"mk-note\">31 Aralık'a kadar 750 TL · 1 Ocak 2027'den itibaren 1.000 TL (KDV dahil)</p>"+
      "<div class=\"mk-cd\" aria-label=\"Kampanyanın bitmesine kalan süre\"><div><b data-d>0</b><span>gün</span></div><div><b data-h>00</b><span>saat</span></div>"+
      "<div><b data-m>00</b><span>dakika</span></div><div><b data-s>00</b><span>saniye</span></div></div>"+
      "<a class=\"mk-cta\" href=\""+BUY+"\">Lansman fiyatıyla abone ol →</a>"+
      "<button type=\"button\" class=\"mk-later-btn\">Daha sonra</button>"+
      "</div></div>";
    var pop=bg.querySelector(".mk-pop");
    var colors=["#ed6a18","#ffd27a","#ffffff","#4aa3ff","#ff6b6b"];
    for(var i=0;i<26;i++){
      var c=document.createElement("i");c.className="mk-conf";
      c.style.left=Math.random()*100+"%";c.style.background=colors[i%colors.length];
      c.style.animationDuration=(2.2+Math.random()*2.2)+"s";c.style.animationDelay=(Math.random()*.8)+"s";
      pop.appendChild(c);
    }
    var els={d:bg.querySelector("[data-d]"),h:bg.querySelector("[data-h]"),m:bg.querySelector("[data-m]"),s:bg.querySelector("[data-s]")};
    function tick(){
      var r=Math.max(0,END-Date.now());var t=Math.floor(r/1000);
      els.d.textContent=Math.floor(t/86400);els.h.textContent=pad(Math.floor(t%86400/3600));
      els.m.textContent=pad(Math.floor(t%3600/60));els.s.textContent=pad(t%60);
    }
    tick();var timer=setInterval(tick,1000);
    function close(){clearInterval(timer);document.removeEventListener("keydown",onKey);bg.remove();}
    function onKey(e){if(e.key==="Escape")close();}
    bg.addEventListener("click",function(e){if(e.target===bg)close();});
    bg.querySelector(".mk-pop-x").addEventListener("click",close);
    bg.querySelector(".mk-later-btn").addEventListener("click",close);
    document.addEventListener("keydown",onKey);
    document.body.appendChild(bg);
    setTimeout(function(){try{bg.querySelector(".mk-cta").focus({preventScroll:true});}catch(_){}} ,600);
  }

  // 16 Ara 2026 (Engin: "sinir bozucu oluyor"): açılış kartı kaldırıldı; yalnız üst şerit kalır. showPop kodu duruyor ama çağrılmıyor.
  function start(){addStyle();showBar();}
  if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
})();
