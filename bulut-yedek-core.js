/* Mulkmatik: date/time recovery point planning and safe, non-destructive merging. */
export const KINDS=["clients","portfolios","external_portfolios","tasks"];
const normal=s=>String(s??"").trim().toLocaleLowerCase("tr-TR");
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const validDate=x=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const validID=x=>x!==undefined&&x!==null&&String(x).trim().length>0;
export function buildRestorePoints(rows){
 if(!Array.isArray(rows))throw Error("Yedek geçmişi okunamadı.");
 const filtered=rows.filter(row=>row&&KINDS.includes(row.kind)&&validDate(row.created_at)&&typeof row.id==="string"&&
    Number.isSafeInteger(row.item_count)&&row.item_count>=0);
 filtered.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
 const seen=new Set(),points=[];
 for(const row of filtered){
  const cutoff=Date.parse(row.created_at);
  const minute=Math.floor(cutoff/60000);
  if(seen.has(minute))continue;
  seen.add(minute);
  const snapshots={};
  for(const kind of KINDS){
   // Each kind uses its own most recent snapshot not later than the selected time.
   const latest=filtered.find(v=>v.kind===kind&&Date.parse(v.created_at)<=cutoff);
   if(!latest)continue;
   snapshots[kind]=latest;
  }
  if(Object.keys(snapshots).length===0)continue;
  points.push({
   date:row.created_at,
   minute,
   snapshots,
   counts:KINDS.map(kind=>(snapshots[kind]?.item_count??0))
  });
 }
 return points;
}
export function validateBackupRow(row,version){
 if(!row||row.id!==version.id||row.kind!==version.kind||!Array.isArray(row.payload)||
    !Number.isSafeInteger(row.item_count)||row.item_count!==row.payload.length)
  throw Error("Yedek sürümü doğrulanamadı: "+version.kind);
 if(row.payload.length>(row.kind==="external_portfolios"?1000:20000)||
    row.payload.some(x=>!obj(x)))throw Error("Yedekte geçersiz kayıt var: "+version.kind);
 if(row.kind!=="external_portfolios"&&row.kind!=="tasks"&&row.payload.some(x=>!validID(x.id)))
  throw Error("Yedekte kimliksiz kayıt var: "+version.kind);
 if(row.kind==="external_portfolios"&&row.payload.some(x=>!normal(x.url)&&!normal(x.title)))
  throw Error("Yedekte geçersiz çekilen ilan var.");
 return row.payload;
}
const emptyValue=x=>x===undefined||x===null||(typeof x==="string"&&x.trim()==="")||(Array.isArray(x)&&x.length===0);
// Aynı kayıt iki cihazda da varsa: buluttaki daha yeniyse onu al; tarih bilgisi yoksa yalnızca bu cihazda boş kalan alanları buluttan tamamla.
function refreshExisting(existing,v){
 const cloudT=Date.parse(v.updatedAt||""),localT=Date.parse(existing.updatedAt||"");
 if(Number.isFinite(cloudT)&&(!Number.isFinite(localT)||cloudT>localT))
  return JSON.stringify(existing)===JSON.stringify(v)?null:{...v};
 if(Number.isFinite(cloudT)||Number.isFinite(localT))return null;
 let next=null;
 for(const [k,val] of Object.entries(v)){
  if(k==="id"||emptyValue(val)||!emptyValue(existing[k]))continue;
  next=next||{...existing};next[k]=val;
 }
 return next;
}
function mergeById(local,incoming,kind,updateExisting=false){
 const result=local.slice(),ids=new Map(),added=[],duplicates=[];let updated=0;
 for(const v of result)if(obj(v)&&validID(v.id))ids.set(String(v.id),v);
 for(const v of incoming){
  const id=String(v.id);
  const existing=ids.get(id);
  if(existing){
   if(kind==="clients"&&normal(existing.name)!==normal(v.name)&&
      (!normal(existing.phone)||!normal(v.phone)||normal(existing.phone)!==normal(v.phone)))
    throw Error("Aynı kimliğe sahip farklı müşteriler bulundu; yükleme durduruldu.");
   const fresh=updateExisting&&obj(existing)?refreshExisting(existing,v):null;
   if(fresh){result[result.indexOf(existing)]=fresh;ids.set(id,fresh);updated++;continue}
   duplicates.push(v);continue;
  }
  if(kind==="clients"&&result.some(x=>obj(x)&&normal(x.phone)&&normal(v.phone)&&
     normal(x.phone)===normal(v.phone)&&normal(x.name)===normal(v.name))){duplicates.push(v);continue}
  if(kind==="portfolios"&&result.some(x=>obj(x)&&
     ((normal(x.listingUrl)&&normal(x.listingUrl)===normal(v.listingUrl))||
      (normal(x.title)&&normal(x.title)===normal(v.title)&&normal(x.location)===normal(v.location))))){
   duplicates.push(v);continue;
  }
  ids.set(id,v);result.push(v);added.push(v);
 }
 return {data:result,added:added.length,duplicates:duplicates.length,updated};
}
// Ajanda: never overwrite or delete; add only tasks missing on this device.
function taskKey(t){
 return validID(t.id)?"id:"+String(t.id):"t:"+normal(t.title)+"|"+String(t.date??"")+"|"+String(t.clientId??"");
}
function mergeTasks(local,incoming){
 const result=local.slice(),keys=new Set(result.filter(obj).map(taskKey));
 let added=0,duplicates=0;
 for(const v of incoming){
  const k=taskKey(v);
  if(keys.has(k)){duplicates++;continue}
  result.push(v);keys.add(k);added++;
 }
 return {data:result,added,duplicates};
}
function mergeExternal(local,incoming){
 const result=local.slice(),keys=new Set(result.filter(obj).map(x=>String(x.url||"")+"|"+String(x.title||"")));
 let added=0,duplicates=0;
 for(const v of incoming){
  const id=String(v.url||"")+"|"+String(v.title||"");
  if(keys.has(id)){duplicates++;continue}
  result.push(v);keys.add(id);added++;
 }
 if(result.length>1000)throw Error("Çekilen portföylerde 1000 kayıt sınırı aşılıyor.");
 return {data:result,added,duplicates};
}
export function mergeAll(local,backups,options={}){
 const updateExisting=options.updateExisting===true;
 if(!obj(local)||!obj(backups))throw Error("Eksik geri yükleme bilgisi.");
 const crm=local.clients===null?{clients:[],tasks:[],offices:[],members:[]}:local.clients;
 const portfolio=local.portfolios===null?{portfolios:[],advisor:{},drafts:{},siteCatalog:[]}:local.portfolios;
 const external=local.external_portfolios===null?[]:local.external_portfolios;
 if(!obj(crm)||!Array.isArray(crm.clients)||!Array.isArray(crm.tasks)||
    !obj(portfolio)||!Array.isArray(portfolio.portfolios)||!Array.isArray(external))
  throw Error("Mevcut cihaz kayıtları okunamadı. Üzerine yazma yapılmayacak.");
 const c=Array.isArray(backups.clients)?mergeById(crm.clients,backups.clients,"clients",updateExisting):{data:crm.clients,added:0,duplicates:0,updated:0};
 const p=Array.isArray(backups.portfolios)?mergeById(portfolio.portfolios,backups.portfolios,"portfolios",updateExisting):{data:portfolio.portfolios,added:0,duplicates:0,updated:0};
 const e=Array.isArray(backups.external_portfolios)?mergeExternal(external,backups.external_portfolios):{data:external,added:0,duplicates:0};
 const t=Array.isArray(backups.tasks)?mergeTasks(crm.tasks,backups.tasks):{data:crm.tasks,added:0,duplicates:0};
 return {
  updated:{
   clients:{...crm,clients:c.data,tasks:t.data},
   portfolios:{...portfolio,portfolios:p.data},
   external_portfolios:e.data
  },
  stats:{clients:c,portfolios:p,external_portfolios:e,tasks:t},
  added:c.added+p.added+e.added+t.added,
  refreshed:(c.updated||0)+(p.updated||0)
 };
}
