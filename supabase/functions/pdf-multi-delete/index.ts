import { createClient } from "npm:@supabase/supabase-js@2.57.0";
/**
 * PDF İmzala — belgeyi kalıcı siler (Engin onayı, 25 Ara 2026).
 * Yalnız belgenin sahibi, yalnız kendi belgesi. Sıra: imzaya kapat, dosyaları sil, kalmadığını doğrula, kaydı sil.
 * Dosya silinemezse kayıt durur; kullanıcı yeniden deneyebilir. Aboneliği bitmiş üye de kendi belgesini silebilir.
 */
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{autoRefreshToken:false,persistSession:false}});
const BUCKET="pdf-multi-private";
const ORIGINS=new Set(["https://emlkcrm.com.tr","https://enginbaysal-oss.github.io"]);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function dosyalar(klasorler:string[]){
 const yollar:string[]=[];
 for(const k of klasorler){
  const {data,error}=await db.storage.from(BUCKET).list(k,{limit:1000});
  if(error||!data)throw Error("Belgenin dosyaları okunamadı; hiçbir kayıt silinmedi. Tekrar deneyin.");
  for(const f of data)if(f.id)yollar.push(k+"/"+f.name);
 }
 return yollar;
}

Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const h:Record<string,string>={"Content-Type":"application/json;charset=utf-8","Cache-Control":"no-store","Vary":"Origin",
  "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"};
 if(ORIGINS.has(origin))h["Access-Control-Allow-Origin"]=origin;
 const yanit=(veri:unknown,durum=200)=>new Response(JSON.stringify(veri),{status:durum,headers:h});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:h});
 if(req.method!=="POST")return yanit({error:"Yalnızca POST isteği kabul edilir."},405);
 try{
  const jeton=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
  if(!jeton)return yanit({error:"Giriş gerekli."},401);
  const {data:oturum,error:oturumHatasi}=await db.auth.getUser(jeton);
  if(oturumHatasi||!oturum?.user)return yanit({error:"Oturum geçersiz. Yeniden giriş yapın."},401);
  const uid=oturum.user.id;
  const id=String((await req.json().catch(()=>({})))?.id||"");
  if(!UUID.test(id))return yanit({error:"Geçersiz belge."},400);
  const {data:belge,error:belgeHatasi}=await db.from("pdf_multi_documents").select("id,status").eq("id",id).eq("owner_id",uid).maybeSingle();
  if(belgeHatasi)throw Error("Belge okunamadı. Tekrar deneyin.");
  if(!belge)return yanit({error:"Belge bulunamadı veya erişim yok."},404);
  if(belge.status==="finalizing")return yanit({error:"PDF şu anda birleştiriliyor. Biraz sonra tekrar deneyin."},409);
  if(belge.status==="pending"){
   const {data:kapandi,error}=await db.from("pdf_multi_documents").update({status:"cancelled"}).eq("id",id).eq("owner_id",uid).eq("status","pending").select("id").maybeSingle();
   if(error||!kapandi)return yanit({error:"Belge şu anda değişiyor. Listeyi yenileyip tekrar deneyin."},409);
  }
  const {data:imzacilar,error:imzaciHatasi}=await db.from("pdf_multi_signers").select("id").eq("document_id",id);
  if(imzaciHatasi||!imzacilar)throw Error("İmza kayıtları okunamadı; hiçbir şey silinmedi. Tekrar deneyin.");
  // Bütün dosyalar bu iki yerde durur: <üye>/<belge>/ ve <belge>/<imzacı>/
  const klasorler=[uid+"/"+id,...imzacilar.map((s:{id:string})=>id+"/"+s.id)];
  const yollar=await dosyalar(klasorler);
  for(let i=0;i<yollar.length;i+=100){
   const {error}=await db.storage.from(BUCKET).remove(yollar.slice(i,i+100));
   if(error)throw Error("Dosyaların tamamı silinemedi. Tekrar deneyin.");
  }
  if((await dosyalar(klasorler)).length)throw Error("Dosyaların tamamı silinemedi. Tekrar deneyin.");
  await db.from("pdf_multi_upload_intents").delete().eq("owner_id",uid).eq("object_path",uid+"/"+id+"/orijinal.pdf");
  const {error:kayitHatasi}=await db.from("pdf_multi_documents").delete().eq("id",id).eq("owner_id",uid);
  if(kayitHatasi)throw Error("Dosyalar silindi, kayıt silinemedi. Tekrar deneyin.");
  return yanit({deleted:true,files:yollar.length});
 }catch(e){
  console.error("pdf-multi-delete:",e instanceof Error?e.message:String(e));
  return yanit({error:e instanceof Error?e.message:"Bilinmeyen sunucu hatası"},500);
 }
});
