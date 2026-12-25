import "jsr:@supabase/functions-js/edge-runtime.d.ts";
/**
 * Mulkmatik — yeni üye bildirimi.
 * E-postasını doğrulamış yeni hesapları destek adresine tek e-postada bildirir.
 * pg_cron (mulkmatik-yeni-kayit-bildir) yalnız bekleyen kayıt varsa x-cron-token ile çağırır.
 * Kayıt akışına dokunmaz: burası hata verse de üyelik etkilenmez.
 */
const env=(n:string)=>Deno.env.get(n)||"";
const HOST=env("SUPABASE_URL"),SR=env("SUPABASE_SERVICE_ROLE_KEY");
const ALICI="destek@mulkmatik.com";
const json=(code:number,data:Record<string,unknown>)=>new Response(JSON.stringify(data),{status:code,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const rpc=(ad:string,govde:unknown)=>fetch(HOST+"/rest/v1/rpc/"+ad,{method:"POST",
 headers:{apikey:SR,authorization:"Bearer "+SR,"content-type":"application/json"},body:JSON.stringify(govde),signal:AbortSignal.timeout(10000)});
const saat=(s:string)=>new Date(s).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul",dateStyle:"short",timeStyle:"short"});
const cihaz=(ua:string|null)=>!ua?"bilinmiyor":/; wv\)/.test(ua)?"Android uygulaması":/iPhone|iPad/.test(ua)?"iPhone / iPad":/Android/.test(ua)?"Android tarayıcı":/Windows|Macintosh|Linux/.test(ua)?"Bilgisayar":"diğer";
type Kayit={user_id:string,email:string,created_at:string,user_agent:string|null,toplam:number};

Deno.serve(async(req)=>{
 if(req.method!=="POST")return json(405,{error:"method_not_allowed"});
 const token=req.headers.get("x-cron-token")||"";
 if(!/^[0-9a-f]{64}$/.test(token)||!HOST||!SR)return json(401,{error:"unauthorized"});
 // Anahtar yanlışsa fonksiyon hata döndürür; kayıt listesi verilmez.
 const r=await rpc("emlakcrm_signup_notice_pending",{p_token:token});
 if(!r.ok)return json(401,{error:"unauthorized"});
 const liste=await r.json() as Kayit[];
 if(!liste.length)return json(200,{sent:0});
 const key=env("RESEND_API_KEY"),from=env("LEGAL_MAIL_FROM");
 if(!key||!from)return json(500,{error:"mail_not_configured"});
 const tek=liste.length===1;
 const text=[tek?"Mulkmatik'e yeni bir üye kaydoldu.":"Mulkmatik'e "+liste.length+" yeni üye kaydoldu.","",
  ...liste.flatMap(k=>["E-posta: "+k.email,"Kayıt: "+saat(k.created_at),"Cihaz: "+cihaz(k.user_agent),""]),
  "Toplam üye: "+liste[0].toplam,"","Ayrıntı: Mulkmatik > Süper Yönetici Paneli",
  "Tanımadığınız kişilerin kaydolması normaldir; uygulama mağazada herkese açık.",
  "Bu e-posta otomatik gönderildi."].join("\n");
 const ids=liste.map(k=>k.user_id).sort();
 const ozet=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ids.join(","))))).map(b=>b.toString(16).padStart(2,"0")).join("");
 const m=await fetch("https://api.resend.com/emails",{method:"POST",
  headers:{authorization:"Bearer "+key,"content-type":"application/json","idempotency-key":"yeni-kayit-"+ozet},
  body:JSON.stringify({from,to:[ALICI],subject:tek?"Yeni üye: Mulkmatik":liste.length+" yeni üye: Mulkmatik",text}),signal:AbortSignal.timeout(15000)});
 if(!m.ok)return json(502,{error:"mail_failed",status:m.status});
 const d=await rpc("emlakcrm_signup_notice_done",{p_token:token,p_ids:ids});
 return json(d.ok?200:500,{sent:liste.length,marked:d.ok});
});
