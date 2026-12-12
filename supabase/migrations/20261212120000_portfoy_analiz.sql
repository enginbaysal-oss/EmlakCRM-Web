-- Portföy Fiyat Analizi: yalnızca süper yönetici okuyabilir; yazma yalnızca SQL/servis rolüyle.
create table if not exists public.emlakcrm_portfoy_analiz(
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.emlakcrm_portfoy_analiz enable row level security;
revoke all on public.emlakcrm_portfoy_analiz from anon, authenticated;
grant select on public.emlakcrm_portfoy_analiz to authenticated;
drop policy if exists emlakcrm_portfoy_analiz_super_admin_select on public.emlakcrm_portfoy_analiz;
create policy emlakcrm_portfoy_analiz_super_admin_select on public.emlakcrm_portfoy_analiz
  for select to authenticated
  using (exists (select 1 from public.emlakcrm_super_admins sa where sa.user_id = auth.uid()));
