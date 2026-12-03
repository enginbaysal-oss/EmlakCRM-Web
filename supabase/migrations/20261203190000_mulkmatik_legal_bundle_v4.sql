-- Mulkmatik: marka adı değişikliği sonrası hukuk onaylı sözleşme sürümü (3 Aralık 2026)
-- Uygulama SQL editöründe yapıldı:
-- 1) emlakcrm-legal-2026-11-29-v3 -> status 'retired'
-- 2) mulkmatik-legal-2026-12-03-v4 (approved) = sitedeki
--    mesafeli-satis-sozlesmesi.html (sha256 356edc6c...2751) ve
--    teslimat-iade.html (sha256 bf462b42...958e) dosyalarının birebir kopyası;
--    snapshot_sha256 = sha256(document_snapshots::text)
-- 3) Daha önce v3 metnini onaylayan alıcıların e-postası aksamasın diye
--    hazırlama/alma işlevleri emekli sürümleri de kabul eder:
do $$
declare f text; d text; old text:='b.version=c.legal_version AND b.status=''approved''';
begin
 foreach f in array array['emlakcrm_prepare_legal_delivery_jobs','emlakcrm_claim_legal_delivery_job'] loop
  select pg_get_functiondef(p.oid) into d from pg_proc p
   where p.proname=f and p.pronamespace='public'::regnamespace limit 1;
  if position(old in d)>0 then
   execute replace(d,old,'b.version=c.legal_version AND b.status IN (''approved'',''retired'')');
  end if;
 end loop;
end $$;
