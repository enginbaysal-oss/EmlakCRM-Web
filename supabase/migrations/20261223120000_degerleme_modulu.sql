-- DeğerPlan değerleme modülü (23 Ara 2026, test: yalnız süper yönetici)
-- Uygulama dosyası (bölge fiyat verisiyle birlikte) herkese açık depoya KONMAZ; özel bucket'ta durur.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('mulkmatik-degerleme','mulkmatik-degerleme',false,10485760,ARRAY['text/html']::text[])
ON CONFLICT (id) DO UPDATE SET public=false,file_size_limit=10485760,allowed_mime_types=ARRAY['text/html']::text[];

DROP POLICY IF EXISTS mulkmatik_degerleme_read ON storage.objects;
CREATE POLICY mulkmatik_degerleme_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='mulkmatik-degerleme' AND name='degerplan.html'
  AND EXISTS (SELECT 1 FROM public.emlakcrm_super_admins WHERE user_id=auth.uid()));

DROP POLICY IF EXISTS mulkmatik_degerleme_insert ON storage.objects;
CREATE POLICY mulkmatik_degerleme_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='mulkmatik-degerleme' AND name='degerplan.html'
  AND EXISTS (SELECT 1 FROM public.emlakcrm_super_admins WHERE user_id=auth.uid()));

DROP POLICY IF EXISTS mulkmatik_degerleme_update ON storage.objects;
CREATE POLICY mulkmatik_degerleme_update ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id='mulkmatik-degerleme' AND name='degerplan.html'
  AND EXISTS (SELECT 1 FROM public.emlakcrm_super_admins WHERE user_id=auth.uid()))
WITH CHECK (bucket_id='mulkmatik-degerleme' AND name='degerplan.html'
  AND EXISTS (SELECT 1 FROM public.emlakcrm_super_admins WHERE user_id=auth.uid()));
