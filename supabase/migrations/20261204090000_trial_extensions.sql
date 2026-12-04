-- 4 Aralık 2026: Play kapalı test / erken kullanıcılar için kişiye özel deneme uzatması.
create table if not exists public.emlakcrm_trial_extensions(
 user_id uuid primary key references auth.users(id) on delete cascade,
 expires_at timestamptz not null,
 note text,
 created_at timestamptz not null default now());
alter table public.emlakcrm_trial_extensions enable row level security;
revoke all on public.emlakcrm_trial_extensions from anon, authenticated;

CREATE OR REPLACE FUNCTION public.emlakcrm_trial_expires_at() RETURNS timestamp with time zone LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
 select greatest(
  (select case when cfg.enabled and u.created_at >= cfg.launched_at then u.created_at + (cfg.trial_hours * interval '1 hour') else null end
     from auth.users u cross join public.emlakcrm_trial_config cfg where cfg.id = 1 and u.id = (select auth.uid()) limit 1),
  (select e.expires_at from public.emlakcrm_trial_extensions e where e.user_id = (select auth.uid()))
 )
$f$;

-- Uygulanan veri: 4 Ara 2026 itibarıyla aboneliği/admini olmayan 14 kullanıcı 2026-12-31 23:59 (TR) tarihine uzatıldı.
