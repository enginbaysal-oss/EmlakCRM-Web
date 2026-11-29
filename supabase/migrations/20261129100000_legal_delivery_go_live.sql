-- EmlakCRM: sözleşme e-postası canlıya geçiş (29 Kasım 2026)
-- 1) Hukuk onaylı metin sürümü sitedeki güncel iki belgeden ayrıca (SQL editöründe) eklenir:
--    emlakcrm-legal-2026-11-29-v3 = {mesafeli-satis-sozlesmesi.html, teslimat-iade.html}
-- 2) Ödeme ekranındaki üç onay kutusu bu işlevle zaman damgalı kaydedilir.
create or replace function public.emlakcrm_record_checkout_consent(
 p_amount_kurus integer,p_agreement_ack boolean,p_preinfo_ack boolean,p_early_start_ack boolean)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_uid uuid:=auth.uid(); v_version text; v_sha text; v_id uuid; v_recent integer;
begin
 if v_uid is null then raise exception 'auth_required' using errcode='42501'; end if;
 if not (coalesce(p_agreement_ack,false) and coalesce(p_preinfo_ack,false) and coalesce(p_early_start_ack,false))
 then raise exception 'all_acks_required' using errcode='22023'; end if;
 if p_amount_kurus is null or p_amount_kurus not in (50000,75000)
 then raise exception 'invalid_amount' using errcode='22023'; end if;
 select count(*) into v_recent from public.emlakcrm_checkout_consent_events
  where user_id=v_uid and created_at>now()-interval '1 day';
 if v_recent>=20 then raise exception 'too_many_attempts' using errcode='54000'; end if;
 select version,snapshot_sha256 into v_version,v_sha from public.emlakcrm_legal_bundle_versions
  where status='approved' order by created_at desc limit 1;
 if v_version is null then raise exception 'no_approved_legal_bundle' using errcode='55000'; end if;
 insert into public.emlakcrm_checkout_consent_events(user_id,amount_kurus,legal_version,legal_snapshot_sha256,
  preinfo_ack,agreement_ack,early_start_ack)
 values(v_uid,p_amount_kurus,v_version,v_sha,true,true,true) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.emlakcrm_record_checkout_consent(integer,boolean,boolean,boolean) from public,anon;
grant execute on function public.emlakcrm_record_checkout_consent(integer,boolean,boolean,boolean) to authenticated;

-- 3) Aynı kullanıcı ödeme ekranını birden çok kez açarsa, siparişten önceki EN SON onay kullanılır
--    (eskiden birden çok onay varsa e-posta hiç gönderilmiyordu).
do $$
declare d text;
begin
 select pg_get_functiondef('public.emlakcrm_prepare_legal_delivery_jobs(integer)'::regprocedure) into d;
 if position('(array_agg(c.id))[1]' in d)=0 or position('IF v_count=1 THEN' in d)=0 then
  raise exception 'prepare_function_changed_unexpectedly'; end if;
 d:=replace(d,'(array_agg(c.id))[1]','(array_agg(c.id ORDER BY c.created_at DESC))[1]');
 d:=replace(d,'IF v_count=1 THEN','IF v_count>=1 THEN');
 execute d;
end $$;

-- 4) Zamanlanmış çalıştırma için veritabanında üretilen, kimsenin görmediği bir anahtar.
create extension if not exists pg_cron;
create extension if not exists pg_net;
do $$ begin
 if not exists(select 1 from vault.secrets where name='legal_delivery_cron_token') then
  perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'legal_delivery_cron_token',
   'EmlakCRM sözleşme e-postası zamanlayıcı anahtarı');
 end if;
end $$;
create or replace function public.emlakcrm_legal_cron_token_ok(p_token text)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.role()='service_role' and length(coalesce(p_token,''))>=32 and exists(
  select 1 from vault.decrypted_secrets where name='legal_delivery_cron_token' and decrypted_secret=p_token)
$$;
revoke all on function public.emlakcrm_legal_cron_token_ok(text) from public,anon,authenticated;
grant execute on function public.emlakcrm_legal_cron_token_ok(text) to service_role;
-- Zamanlayıcı ve control.enabled=true ayrıca, deneme başarılı olduktan sonra açılır.
