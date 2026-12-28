/* Mulkmatik: belge doldururken para ve tarih alanlarını yazarken biçimlendirir.
   Para: 1500000 -> 1.500.000 (kuruş için virgül: 1.500,50). Tarih: 01122026 -> 01.12.2026.
   Harf içeren değerlere (ör. "on beş bin", "15 Ocak 2027") dokunulmaz. */
(function(){
 "use strict";
 const lower=s=>String(s||"").toLocaleLowerCase("tr-TR");
 function kindFromLabel(label){
  const l=lower(label);
  if(/tarih/.test(l)&&!/(sayı|numara|\bno\b)/.test(l))return "date";
  if(/(bedel|tutar|fiyat|miktar|ücret|peşinat|depozito|kapora|kaparo|karşılığı|rakamla|aidat|\btl\b|₺)/.test(l)&&
     !/(oran|yazıyla|yöntem|şekl|ödeneceği|ödeme şekli|tarih|%|yüzde|gün|ayın|süre|müddet|adet|sayısı|şekil|zaman|nasıl|durum)/.test(l))return "money";
  return "";
 }
 function formatMoney(v){
  const m=String(v).match(/^\s*([\d.\s]*)(,\d{0,2})?\s*(tl|₺)?\s*$/i);
  if(!m)return v;
  const digits=m[1].replace(/\D/g,"");
  if(!digits)return v;
  const grouped=digits.replace(/^0+(?=\d)/,"").replace(/\B(?=(\d{3})+(?!\d))/g,".");
  return grouped+(m[2]||"")+(m[3]?" "+m[3].toUpperCase():"");
 }
 function formatDate(v){
  const s=String(v);
  if(/[^\d.\/\-\s]/.test(s))return v;
  const iso=s.match(/^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/);
  if(iso)return iso[3].padStart(2,"0")+"."+iso[2].padStart(2,"0")+"."+iso[1];
  if(/^\d{1,2}\s$/.test(s))return v; // "28 " → ay adı yazılacak olabilir ("28 Aralık 2026")
  if(/[.\/\-\s]/.test(s)){
   // Kullanıcı ayırıcıyı kendisi yazdıysa parçaları koru, ayırıcıyı noktaya çevir.
   // Gün/ay dolunca fazla rakam silinmez, sonraki parçaya geçer (28.12 + 2 → 28.12.2).
   const parts=s.split(/[.\/\-\s]+/);
   for(let i=0;i<2&&i<parts.length;i++){
    if(parts[i].length>2){
     const rest=parts[i].slice(2);parts[i]=parts[i].slice(0,2);
     parts[i+1]=rest+(parts[i+1]||"");
    }
   }
   return parts.slice(0,3).map((p,i)=>p.slice(0,i<2?2:4)).join(".");
  }
  const d=s.replace(/\D/g,"").slice(0,8);
  let out=d.slice(0,2);
  if(d.length>2)out+="."+d.slice(2,4);
  if(d.length>4)out+="."+d.slice(4,8);
  return out;
 }
 // Yalnızca imleç sondayken biçimlendirir; ortadan düzeltme yapan kullanıcının yazısını bozmaz.
 function apply(input,kind){
  if(!input||!kind)return input?.value;
  const v=input.value;
  if(typeof input.selectionStart==="number"&&input.selectionStart!==v.length)return v;
  const next=kind==="money"?formatMoney(v):kind==="date"?formatDate(v):v;
  if(next!==v){input.value=next;try{input.setSelectionRange(next.length,next.length)}catch(_){}}
  return input.value;
 }
 function hint(input,kind){
  if(!input||!kind)return;
  input.setAttribute("inputmode",kind==="money"?"decimal":"numeric");
  if(!input.placeholder)input.placeholder=kind==="money"?"Örn. 1.500.000":"GG.AA.YYYY";
 }
 window.emlakcrmInputFormat={kindFromLabel,formatMoney,formatDate,apply,hint};
})();
