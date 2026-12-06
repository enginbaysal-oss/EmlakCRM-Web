-- Mulkmatik PDF Arşivim: uygulamada üretilen PDF'lerin kullanıcıya özel bulut arşivi.
-- Dosyalar özel (public olmayan) bucket'ta <kullanıcı-id>/<uuid>.pdf yolunda durur;
-- görünen ad, kaynak modül ve tarih emlakcrm_pdf_archive tablosunda tutulur.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mulkmatik-pdf-arsiv', 'mulkmatik-pdf-arsiv', false, 26214400, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Kişi başı sınır: 200 MB ve 5000 belge (mevcut dosyalara göre denetlenir).
create or replace function public.emlakcrm_pdf_archive_quota_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
     and coalesce(sum((o.metadata->>'size')::bigint), 0) < 209715200
     and count(*) < 5000
  from storage.objects o
  where o.bucket_id = 'mulkmatik-pdf-arsiv'
    and o.name like (auth.uid()::text || '/%');
$$;
revoke all on function public.emlakcrm_pdf_archive_quota_ok() from public, anon;
grant execute on function public.emlakcrm_pdf_archive_quota_ok() to authenticated;

drop policy if exists "pdf_arsiv_kendi_dosyasini_okur" on storage.objects;
create policy "pdf_arsiv_kendi_dosyasini_okur" on storage.objects
  for select to authenticated
  using (bucket_id = 'mulkmatik-pdf-arsiv' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "pdf_arsiv_kendi_klasorune_yukler" on storage.objects;
create policy "pdf_arsiv_kendi_klasorune_yukler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'mulkmatik-pdf-arsiv'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.emlakcrm_pdf_archive_quota_ok()
  );

drop policy if exists "pdf_arsiv_kendi_dosyasini_siler" on storage.objects;
create policy "pdf_arsiv_kendi_dosyasini_siler" on storage.objects
  for delete to authenticated
  using (bucket_id = 'mulkmatik-pdf-arsiv' and (storage.foldername(name))[1] = auth.uid()::text);

create table if not exists public.emlakcrm_pdf_archive (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  source text not null check (source in ('emlakasistan', 'pdf-imzala', 'portfoy-rapor', 'yukleme', 'diger')),
  source_ref text check (source_ref is null or char_length(source_ref) <= 200),
  storage_path text not null unique check (char_length(storage_path) <= 300),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  created_at timestamptz not null default now(),
  constraint emlakcrm_pdf_archive_source_ref_unique unique (user_id, source, source_ref)
);
create index if not exists emlakcrm_pdf_archive_user_created_idx
  on public.emlakcrm_pdf_archive (user_id, created_at desc);

alter table public.emlakcrm_pdf_archive enable row level security;

drop policy if exists "pdf_arsiv_kayit_okuma" on public.emlakcrm_pdf_archive;
create policy "pdf_arsiv_kayit_okuma" on public.emlakcrm_pdf_archive
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "pdf_arsiv_kayit_ekleme" on public.emlakcrm_pdf_archive;
create policy "pdf_arsiv_kayit_ekleme" on public.emlakcrm_pdf_archive
  for insert to authenticated
  with check (user_id = auth.uid() and storage_path like (auth.uid()::text || '/%'));

drop policy if exists "pdf_arsiv_kayit_silme" on public.emlakcrm_pdf_archive;
create policy "pdf_arsiv_kayit_silme" on public.emlakcrm_pdf_archive
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.emlakcrm_pdf_archive from anon;
grant select, insert, delete on public.emlakcrm_pdf_archive to authenticated;
