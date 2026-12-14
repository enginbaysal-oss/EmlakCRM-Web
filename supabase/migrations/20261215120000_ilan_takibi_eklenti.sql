-- Mulkmatik İlan Takibi (Chrome eklentisi): her kullanıcının kendi ilan istatistikleri.
-- Eklenti, kullanıcının kendi Chrome oturumunda sahibinden / Hepsiemlak / MyREMAX ilan panellerini haftada bir okur
-- ve sonucu emlakcrm_ilan_eklenti_kaydet ile buraya yazar. Eklentiye site oturumunun jetonu VERİLMEZ
-- (yenileme jetonu dönüşümlü olduğu için sitedeki oturumu düşürürdü); ayrı, iptal edilebilir bir bağlantı
-- anahtarı verilir. Veritabanında yalnız anahtarın SHA-256 özeti tutulur.

create table if not exists public.emlakcrm_ilan_istatistik(
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"kaynaklar":{}}'::jsonb,
  onceki jsonb not null default '{"kaynaklar":{}}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.emlakcrm_ilan_istatistik enable row level security;
revoke all on public.emlakcrm_ilan_istatistik from anon, authenticated;
grant select on public.emlakcrm_ilan_istatistik to authenticated;
drop policy if exists emlakcrm_ilan_istatistik_own_select on public.emlakcrm_ilan_istatistik;
create policy emlakcrm_ilan_istatistik_own_select on public.emlakcrm_ilan_istatistik
  for select to authenticated using (user_id = auth.uid());

create table if not exists public.emlakcrm_ilan_eklenti_baglanti(
  token_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists emlakcrm_ilan_eklenti_baglanti_user_idx on public.emlakcrm_ilan_eklenti_baglanti(user_id);
alter table public.emlakcrm_ilan_eklenti_baglanti enable row level security;
revoke all on public.emlakcrm_ilan_eklenti_baglanti from anon, authenticated;
-- Politika yok: tabloya yalnız aşağıdaki security definer fonksiyonları dokunur.

-- Oturum açmış kullanıcı için yeni bağlantı anahtarı üretir (en çok 3 tarayıcı; en eskisi düşer).
create or replace function public.emlakcrm_ilan_eklenti_baglan()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  delete from public.emlakcrm_ilan_eklenti_baglanti
   where token_hash in (
     select token_hash from public.emlakcrm_ilan_eklenti_baglanti
      where user_id = v_uid order by created_at desc offset 2);
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.emlakcrm_ilan_eklenti_baglanti(token_hash, user_id)
  values (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), v_uid);
  return v_token;
end;
$$;
revoke all on function public.emlakcrm_ilan_eklenti_baglan() from public, anon;
grant execute on function public.emlakcrm_ilan_eklenti_baglan() to authenticated;

-- Kullanıcının tüm eklenti bağlantılarını kaldırır (site içinden).
create or replace function public.emlakcrm_ilan_eklenti_baglantilari_kaldir()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  delete from public.emlakcrm_ilan_eklenti_baglanti where user_id = auth.uid();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.emlakcrm_ilan_eklenti_baglantilari_kaldir() from public, anon;
grant execute on function public.emlakcrm_ilan_eklenti_baglantilari_kaldir() to authenticated;

-- Eklentinin kendi anahtarıyla bir kaynağın (sahibinden.com / hepsiemlak.com / remax.com) ilanlarını yazar.
-- Okunmayan kaynakların verisine dokunmaz. Kaynağın önceki okuması (farklı tarihliyse) onceki'ye taşınır.
create or replace function public.emlakcrm_ilan_eklenti_kaydet(p_token text, p_kaynak text, p_veri jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_uid uuid;
  v_old jsonb;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'invalid_token' using errcode = '28000';
  end if;
  v_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  select user_id into v_uid from public.emlakcrm_ilan_eklenti_baglanti where token_hash = v_hash;
  if v_uid is null then
    raise exception 'invalid_token' using errcode = '28000';
  end if;
  if p_kaynak is null or p_kaynak not in ('sahibinden.com', 'hepsiemlak.com', 'remax.com') then
    raise exception 'invalid_source' using errcode = '22023';
  end if;
  if p_veri is null or jsonb_typeof(p_veri) <> 'object'
     or jsonb_typeof(p_veri -> 'ilanlar') is distinct from 'array'
     or jsonb_array_length(p_veri -> 'ilanlar') > 500
     or octet_length(p_veri::text) > 300000
     or coalesce(p_veri ->> 'tarih', '') !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  update public.emlakcrm_ilan_eklenti_baglanti set last_used_at = now() where token_hash = v_hash;
  insert into public.emlakcrm_ilan_istatistik(user_id) values (v_uid) on conflict (user_id) do nothing;
  select data -> 'kaynaklar' -> p_kaynak into v_old
    from public.emlakcrm_ilan_istatistik where user_id = v_uid for update;

  update public.emlakcrm_ilan_istatistik set
    onceki = case
      when v_old is not null and coalesce(v_old ->> 'tarih', '') <> (p_veri ->> 'tarih')
        then jsonb_set(jsonb_set(onceki, '{kaynaklar}', coalesce(onceki -> 'kaynaklar', '{}'::jsonb), true),
                       array['kaynaklar', p_kaynak], v_old, true)
      else onceki end,
    data = jsonb_set(jsonb_set(data, '{kaynaklar}', coalesce(data -> 'kaynaklar', '{}'::jsonb), true),
                     array['kaynaklar', p_kaynak], p_veri, true)
           || jsonb_build_object('tarih', p_veri ->> 'tarih'),
    updated_at = now()
  where user_id = v_uid;

  return jsonb_build_object('ok', true, 'kaynak', p_kaynak, 'ilan', jsonb_array_length(p_veri -> 'ilanlar'));
end;
$$;
revoke all on function public.emlakcrm_ilan_eklenti_kaydet(text, text, jsonb) from public;
grant execute on function public.emlakcrm_ilan_eklenti_kaydet(text, text, jsonb) to anon, authenticated;

-- Eklentideki "Bağlantıyı kaldır": yalnız o tarayıcının anahtarını siler.
create or replace function public.emlakcrm_ilan_eklenti_cikis(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_token is null or length(p_token) <> 64 then
    return false;
  end if;
  delete from public.emlakcrm_ilan_eklenti_baglanti
   where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  return found;
end;
$$;
revoke all on function public.emlakcrm_ilan_eklenti_cikis(text) from public;
grant execute on function public.emlakcrm_ilan_eklenti_cikis(text) to anon, authenticated;
