/* Mulkmatik lansman fiyatı duyurusu.
 * 31 Aralık 2026 23:59 (Türkiye) sonrasında kendiliğinden gösterilmez.
 * Kapatılırsa aynı gün içinde tekrar gösterilmez. */
(function(){
  var END=Date.parse("2026-12-31T23:59:59+03:00");
  if(!(Date.now()<END))return;
  try{if(window.top!==window.self)return;}catch(_){return;}
  var KEY="mulkmatik-lansman-duyuru-kapali";
  var today=new Date().toISOString().slice(0,10);
  try{if(localStorage.getItem(KEY)===today)return;}catch(_){}
  var onBuyPage=/abonelik-satin-al\.html/.test(location.pathname);
  var css=".mk-lansman{position:relative;z-index:9999;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;"+
    "padding:11px 46px 11px 16px;background:linear-gradient(90deg,#102e50,#1f5fbf);color:#fff;font:600 15px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center}"+
    ".mk-lansman b{color:#ffd27a}.mk-lansman a{display:inline-block;background:#ed6a18;color:#fff;text-decoration:none;font-weight:800;padding:7px 14px;border-radius:999px;white-space:nowrap}"+
    ".mk-lansman a:hover{background:#d4560a}.mk-lansman button{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:transparent;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:6px;opacity:.85}"+
    "@media(max-width:600px){.mk-lansman{font-size:13.5px;padding:10px 40px 10px 12px}}";
  function show(){
    if(document.querySelector(".mk-lansman"))return;
    var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
    var bar=document.createElement("div");bar.className="mk-lansman";bar.setAttribute("role","note");
    bar.innerHTML="<span>🎉 <b>Lansman fiyatında son günler!</b> 12 aylık Mulkmatik aboneliği <b>31 Aralık'a kadar 750 TL</b>. "+
      "1 Ocak 2027'den itibaren <b>1.000 TL</b> olacak.</span>"+
      (onBuyPage?"":"<a href=\"abonelik-satin-al.html\">Fırsatı kaçırma</a>")+
      "<button type=\"button\" aria-label=\"Duyuruyu kapat\">×</button>";
    bar.querySelector("button").addEventListener("click",function(){
      bar.remove();try{localStorage.setItem(KEY,today);}catch(_){}
    });
    document.body.insertBefore(bar,document.body.firstChild);
  }
  if(document.body)show();else document.addEventListener("DOMContentLoaded",show);
})();
