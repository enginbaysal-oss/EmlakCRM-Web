import "jsr:@supabase/functions-js/edge-runtime.d.ts";
/**
 * Mulkmatik PDF Arşivim — 24 saatlik bulut temizliği.
 * PDF'lerin kalıcı kopyası kullanıcının cihazındadır; bulut kopyası yalnızca cihazlar arası geçiş içindir.
 * Saatlik pg_cron işi (mulkmatik-pdf-arsiv-temizle) bu fonksiyonu x-cron-token ile çağırır.
 * Yalnızca Vault'taki pdf_archive_cron_token ile çalışır; yalnızca 24 saati geçmiş dosyaları siler.
 */
const env=(n:string)=>Deno.env.get(n)||"";
const HOST=env("SUPABASE_URL"),SR=env("SUPABASE_SERVICE_ROLE_KEY");
const BUCKET="mulkmatik-pdf-arsiv",TABLE="emlakcrm_pdf_archive";
const json=(code:number,data:Record<string,unknown>)=>new Response(JSON.stringify(data),{status:code,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const H=()=>({apikey:SR,authorization:"Bearer "+SR});

async function tokenOk(req:Request):Promise<boolean>{
 const t=req.headers.get("x-cron-token")||"";
 if(!/^[0-9a-f]{64}$/.test(t)||!HOST||!SR)return false;
 const r=await fetch(HOST+"/rest/v1/rpc/emlakcrm_pdf_archive_cron_token_ok",{method:"POST",
  headers:{...H(),"content-type":"application/json"},body:JSON.stringify({p_token:t}),signal:AbortSignal.timeout(7000)});
 return r.ok&&(await r.json())===true;
}

Deno.serve(async(req)=>{
 if(req.method!=="POST")return json(405,{error:"method_not_allowed"});
 try{if(!(await tokenOk(req)))return json(401,{error:"unauthorized"})}catch(_){return json(401,{error:"unauthorized"})}
 const cutoff=new Date(Date.now()-24*3600*1000).toISOString();
 let removed=0,failed=0;
 for(let round=0;round<10;round++){
  const q=await fetch(HOST+"/rest/v1/"+TABLE+"?select=id,storage_path&cloud_deleted_at=is.null&uploaded_at=lt."+encodeURIComponent(cutoff)+"&order=uploaded_at.asc&limit=100",{headers:H()});
  if(!q.ok)return json(500,{error:"list_failed",status:q.status,removed});
  const rows=await q.json() as {id:string,storage_path:string}[];
  if(!rows.length)break;
  const del=await fetch(HOST+"/storage/v1/object/"+BUCKET,{method:"DELETE",headers:{...H(),"content-type":"application/json"},
   body:JSON.stringify({prefixes:rows.map(r=>r.storage_path)})});
  if(!del.ok){failed+=rows.length;break}
  const ids=rows.map(r=>r.id).join(",");
  const upd=await fetch(HOST+"/rest/v1/"+TABLE+"?id=in.("+ids+")",{method:"PATCH",
   headers:{...H(),"content-type":"application/json",prefer:"return=minimal"},body:JSON.stringify({cloud_deleted_at:new Date().toISOString()})});
  if(!upd.ok){failed+=rows.length;break}
  removed+=rows.length;
  if(rows.length<100)break;
 }
 return json(200,{removed,failed,cutoff});
});
