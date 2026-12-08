-- Mulkmatik sözleşme v6 (hukuk onayı Engin Baysal'a iletildi, 9 Aralık 2026). SQL editöründe çalıştırıldı.
-- v6 = v5 metinlerinin aynısı; yalnızca mesafeli satış 3. madde: herkes için tek fiyat 1.000 TL (KDV dahil),
-- indirim/ofis fiyatı/kupon yok, İlyada 3 onayı yalnızca RE/MAX şablon paketi. teslimat-iade.html değişmedi.
-- v6 'approved' eklendi ama emlakcrm_record_checkout_consent 01.01.2027 00:00 (TR) öncesinde v6'yı seçmez; o ana kadar v5 seçilir.
-- Aynı adımda onay kaydı 100000 kuruşu (1.000 TL) kabul edecek şekilde genişletildi.
BEGIN;
ALTER TABLE public.emlakcrm_checkout_consent_events DROP CONSTRAINT emlakcrm_checkout_consent_events_amount_kurus_check;
ALTER TABLE public.emlakcrm_checkout_consent_events ADD CONSTRAINT emlakcrm_checkout_consent_events_amount_kurus_check CHECK (amount_kurus IN (50000,75000,100000));
DO $do$
DECLARE d text; old_amt text := 'not in (50000,75000)'; old_ver text := 'where status=''approved'' order by created_at desc limit 1';
BEGIN
 SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p WHERE p.proname='emlakcrm_record_checkout_consent' AND p.pronamespace='public'::regnamespace;
 IF position(old_amt in d)=0 OR position(old_ver in d)=0 THEN RAISE EXCEPTION 'beklenmeyen_fonksiyon_metni'; END IF;
 d := replace(d, old_amt, 'not in (50000,75000,100000)');
 d := replace(d, old_ver, 'where status=''approved'' and (version<>''mulkmatik-legal-2027-01-01-v6'' or now()>=timestamptz ''2027-01-01 00:00:00+03'') order by created_at desc limit 1');
 EXECUTE d;
END $do$;
WITH v5 AS (SELECT document_snapshots d FROM public.emlakcrm_legal_bundle_versions WHERE version='mulkmatik-legal-2026-12-06-v5'),
o AS (SELECT $o$<p>12 aylık standart abonelik bedeli <strong>750 TL (KDV dâhil)</strong>, onaylı İlyada 3 danışmanlarına uygulanan özel bedel <strong>500 TL (KDV dâhil)</strong> olarak belirlenmiştir. Kullanıcıya geçerli tutar satın alma ekranında gösterilir. Ödeme Shopier aracılığıyla gerçekleştirilir.</p>$o$ t),
nw AS (SELECT $n$<p>12 aylık abonelik bedeli tüm alıcılar için tek fiyat olarak <strong>1.000 TL (KDV dâhil)</strong>'dir. İndirim, ofis veya kurum fiyatı ya da indirim kuponu uygulanmaz. RE/MAX İlyada 3 danışmanlarının ofis onayı yalnızca ek ücret alınmaksızın RE/MAX EmlakAsistan şablon paketine erişim sağlar; abonelik bedelini değiştirmez. Alıcıya ödenecek toplam tutar ödeme öncesinde satın alma ekranında gösterilir. Ödeme Shopier aracılığıyla gerçekleştirilir.</p>$n$ t),
s AS (SELECT jsonb_build_object('mesafeli-satis-sozlesmesi.html', replace(v5.d->>'mesafeli-satis-sozlesmesi.html', o.t, nw.t), 'teslimat-iade.html', v5.d->>'teslimat-iade.html') j,
      position(o.t in v5.d->>'mesafeli-satis-sozlesmesi.html') found FROM v5, o, nw)
INSERT INTO public.emlakcrm_legal_bundle_versions (version, status, document_snapshots, snapshot_sha256)
SELECT 'mulkmatik-legal-2027-01-01-v6','approved', j, encode(sha256(convert_to(j::text,'UTF8')),'hex') FROM s WHERE found>0;
COMMIT;
