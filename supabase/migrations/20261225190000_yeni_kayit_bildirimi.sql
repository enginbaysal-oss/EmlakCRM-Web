-- Yeni üye bildirimi (Engin onayı, 25 Ara 2026). Kayıt akışına tetikleyici KONMAZ; 10 dakikada bir arka planda bakılır.
create table if not exists public.emlakcrm_signup_notices (
  user_id uuid primary key references auth.users(id) on delete cascade,
  notified_at timestamptz not null default now()
);
alter table public.emlakcrm_signup_notices enable row level security;
revoke all on public.emlakcrm_signup_notices from public, anon, authenticated;

-- Mevcut üyeler bildirilmiş sayılır.
insert into public.emlakcrm_signup_notices (user_id) select id from auth.users on conflict do nothing;

do $$ begin
  if not exists (select 1 from vault.secrets where name = 'signup_notice_cron_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'signup_notice_cron_token',
      'Mulkmatik yeni üye bildirimi zamanlayıcı anahtarı');
  end if;
end $$;

create or replace function public.emlakcrm_signup_notice_pending(p_token text)
returns table (user_id uuid, email text, created_at timestamptz, user_agent text, toplam bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from vault.decrypted_secrets d where d.name = 'signup_notice_cron_token' and d.decrypted_secret = p_token) then
    raise exception 'unauthorized';
  end if;
  return query
    select u.id, u.email::text, u.created_at,
      (select s.user_agent from auth.sessions s where s.user_id = u.id order by s.created_at desc limit 1),
      (select count(*) from auth.users x where x.email_confirmed_at is not null)
    from auth.users u
    where u.email_confirmed_at is not null
      and not exists (select 1 from public.emlakcrm_signup_notices n where n.user_id = u.id)
    order by u.created_at limit 20;
end $$;

create or replace function public.emlakcrm_signup_notice_done(p_token text, p_ids uuid[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from vault.decrypted_secrets d where d.name = 'signup_notice_cron_token' and d.decrypted_secret = p_token) then
    raise exception 'unauthorized';
  end if;
  insert into public.emlakcrm_signup_notices (user_id)
    select u.id from auth.users u where u.id = any(p_ids) on conflict do nothing;
end $$;
revoke all on function public.emlakcrm_signup_notice_pending(text) from public, anon, authenticated;
revoke all on function public.emlakcrm_signup_notice_done(text, uuid[]) from public, anon, authenticated;
grant execute on function public.emlakcrm_signup_notice_pending(text) to service_role;
grant execute on function public.emlakcrm_signup_notice_done(text, uuid[]) to service_role;

-- Bekleyen kayıt yoksa fonksiyon hiç çağrılmaz.
select cron.unschedule('mulkmatik-yeni-kayit-bildir') where exists (select 1 from cron.job where jobname = 'mulkmatik-yeni-kayit-bildir');
select cron.schedule('mulkmatik-yeni-kayit-bildir', '3-59/10 * * * *', $cron$
  select net.http_post(
    url := 'https://tffvwxskvjuxoekwgdef.supabase.co/functions/v1/mulkmatik-yeni-kayit-bildir',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-token',
      (select decrypted_secret from vault.decrypted_secrets where name = 'signup_notice_cron_token')),
    body := '{}'::jsonb, timeout_milliseconds := 30000)
  where exists (select 1 from auth.users u where u.email_confirmed_at is not null
    and not exists (select 1 from public.emlakcrm_signup_notices n where n.user_id = u.id))
$cron$);
