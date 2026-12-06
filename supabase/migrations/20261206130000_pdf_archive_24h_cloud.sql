-- PDF Arşivim: kalıcı kopya cihazda, bulut kopyası yalnızca 24 saat.
-- Satırlar silinmez (aynı belge tekrar eklenmesin diye); bulut dosyası silinince cloud_deleted_at dolar.

alter table public.emlakcrm_pdf_archive
  add column if not exists uploaded_at timestamptz not null default now(),
  add column if not exists cloud_deleted_at timestamptz;

create index if not exists emlakcrm_pdf_archive_cloud_expiry_idx
  on public.emlakcrm_pdf_archive (uploaded_at) where cloud_deleted_at is null;

-- Kullanıcı yalnızca kendi satırının cloud_deleted_at alanını doldurabilir (cihazdan silince).
drop policy if exists "pdf_arsiv_kayit_guncelleme" on public.emlakcrm_pdf_archive;
create policy "pdf_arsiv_kayit_guncelleme" on public.emlakcrm_pdf_archive
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.emlakcrm_pdf_archive from authenticated;
grant update (cloud_deleted_at) on public.emlakcrm_pdf_archive to authenticated;

-- Zamanlayıcı anahtarı yalnızca Vault'ta üretilir ve saklanır.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'pdf_archive_cron_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'pdf_archive_cron_token',
      'Mulkmatik PDF Arşivim 24 saatlik bulut temizliği zamanlayıcı anahtarı');
  end if;
end $$;

create or replace function public.emlakcrm_pdf_archive_cron_token_ok(p_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'pdf_archive_cron_token' and decrypted_secret = p_token
  );
$$;
revoke all on function public.emlakcrm_pdf_archive_cron_token_ok(text) from public, anon, authenticated;
grant execute on function public.emlakcrm_pdf_archive_cron_token_ok(text) to service_role;

-- Her saat başı (17. dakikada) 24 saati geçen bulut kopyalarını sildir.
select cron.unschedule('mulkmatik-pdf-arsiv-temizle')
where exists (select 1 from cron.job where jobname = 'mulkmatik-pdf-arsiv-temizle');
select cron.schedule('mulkmatik-pdf-arsiv-temizle', '17 * * * *', $cron$
  select net.http_post(
    url := 'https://tffvwxskvjuxoekwgdef.supabase.co/functions/v1/mulkmatik-pdf-arsiv-temizle',
    -- Fonksiyonda JWT doğrulaması açık; herkese açık publishable anahtar ağ geçidini geçer, asıl yetki x-cron-token'dır.
    headers := jsonb_build_object('content-type', 'application/json',
      'apikey', 'sb_publishable_ADLnhwviFBqWtBkq94Adag_ULlAuzUe',
      'authorization', 'Bearer sb_publishable_ADLnhwviFBqWtBkq94Adag_ULlAuzUe',
      'x-cron-token',
      (select decrypted_secret from vault.decrypted_secrets where name = 'pdf_archive_cron_token')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000)
$cron$);
