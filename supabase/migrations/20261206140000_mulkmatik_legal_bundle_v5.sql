-- Mulkmatik: destek e-postası değişikliği sonrası hukuk onaylı sözleşme sürümü (6 Aralık 2026, onay: Engin Baysal)
-- Uygulama SQL editöründe yapıldı. v5 = v4 metinlerinin birebir aynısı, yalnızca
-- destek@emlkcrm.com.tr -> destek@mulkmatik.com. Sitedeki dosyalarla eşleşme (sha256):
--   mesafeli-satis-sozlesmesi.html 53ff9c39718dc70f356f2ce863ba2a0cf5c5e941e96ee4237e324a0cad0d0bd4
--   teslimat-iade.html             075656398b09f5d6ca2ee9927f19b1609d50c54c328f4b979c3f183edfb08e3c
-- v4 emekliye alındı; önceki onaylar (v3/v4) e-posta teslimi için geçerli kalır.
with v4 as (select document_snapshots d from public.emlakcrm_legal_bundle_versions where version='mulkmatik-legal-2026-12-03-v4'),
n as (select jsonb_build_object(
  'mesafeli-satis-sozlesmesi.html', replace(d->>'mesafeli-satis-sozlesmesi.html','destek@emlkcrm.com.tr','destek@mulkmatik.com'),
  'teslimat-iade.html', replace(d->>'teslimat-iade.html','destek@emlkcrm.com.tr','destek@mulkmatik.com')) s from v4),
ins as (insert into public.emlakcrm_legal_bundle_versions (version, status, document_snapshots, snapshot_sha256)
  select 'mulkmatik-legal-2026-12-06-v5', 'approved', s, encode(sha256(convert_to(s::text,'UTF8')),'hex') from n
  returning version)
update public.emlakcrm_legal_bundle_versions set status='retired'
 where version='mulkmatik-legal-2026-12-03-v4' and exists (select 1 from ins);
