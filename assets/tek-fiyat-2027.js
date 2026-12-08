/* Mulkmatik tek fiyat: 01.01.2027 00:00 (TR) itibarıyla herkes 1.000 TL (KDV dahil), indirim yok.
   Sayfadaki data-fiyat-2027 öğelerinin metnini yeni fiyata çevirir, data-gizle-2027 öğelerini gizler.
   Fiyatın kendisi sunucuda belirlenir; bu dosya yalnızca görüntüyü tarihe göre uyarlar. */
(function(){
 var GECIS=Date.parse("2026-12-31T21:00:00Z");
 function uygula(){
  if(Date.now()<GECIS)return;
  var i,el,l=document.querySelectorAll("[data-fiyat-2027]");
  for(i=0;i<l.length;i++){el=l[i];el.innerHTML=el.getAttribute("data-fiyat-2027");}
  l=document.querySelectorAll("[data-gizle-2027]");
  for(i=0;i<l.length;i++){l[i].hidden=true;l[i].style.display="none";}
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",uygula);else uygula();
})();
