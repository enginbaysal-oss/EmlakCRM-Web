-- Drone videosu: Android uygulamasında indirme/WhatsApp için kısa süreli özel bulut kopyası (24 Ara 2026).
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('mulkmatik-drone-paylas','mulkmatik-drone-paylas',false,157286400,array['video/mp4','video/webm'])
on conflict (id) do nothing;
create policy mulkmatik_drone_paylas_insert on storage.objects for insert to authenticated
 with check (bucket_id='mulkmatik-drone-paylas' and (storage.foldername(name))[1]=auth.uid()::text);
create policy mulkmatik_drone_paylas_update on storage.objects for update to authenticated
 using (bucket_id='mulkmatik-drone-paylas' and (storage.foldername(name))[1]=auth.uid()::text);
create policy mulkmatik_drone_paylas_select on storage.objects for select to authenticated
 using (bucket_id='mulkmatik-drone-paylas' and (storage.foldername(name))[1]=auth.uid()::text);
create policy mulkmatik_drone_paylas_delete on storage.objects for delete to authenticated
 using (bucket_id='mulkmatik-drone-paylas' and (storage.foldername(name))[1]=auth.uid()::text);
