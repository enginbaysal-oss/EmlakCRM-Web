-- Tek fiyat hazırlığı (01.01.2027'den itibaren herkes 1.000 TL, KDV dahil).
-- Bu migration bugünden uygulanabilir; fiyatı DEĞİŞTİRMEZ, yalnızca 01.01.2027 geçişine izin verir.
-- Geçişin kendisi: supabase/sql/2027-01-01-tek-fiyat-gecisi.sql (Shopier ürün fiyatı 1.000 TL yapıldıktan hemen sonra çalıştırılır).
ALTER TABLE public.emlakcrm_shopier_product_config DROP CONSTRAINT IF EXISTS product_price_by_tier;
ALTER TABLE public.emlakcrm_shopier_product_config ADD CONSTRAINT product_price_by_tier CHECK(
 (tier='standard' AND expected_amount_kurus IN (75000,100000)) OR
 (tier='ilyada3' AND expected_amount_kurus=50000)
);
ALTER TABLE public.emlakcrm_shopier_product_config DROP CONSTRAINT IF EXISTS emlakcrm_shopier_product_config_status_check;
ALTER TABLE public.emlakcrm_shopier_product_config ADD CONSTRAINT emlakcrm_shopier_product_config_status_check
 CHECK(status IN ('creating','ready','retired'));
COMMENT ON TABLE public.emlakcrm_shopier_product_config IS
 'Shopier ürünleri. 01.01.2027 itibarıyla tek ürün: standard 1.000 TL; ilyada3 (500 TL) ürünü retired. İlyada 3 onayı yalnızca RE/MAX şablon paketine erişim verir.';
