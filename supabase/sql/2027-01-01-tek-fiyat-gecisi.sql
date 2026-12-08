-- 01.01.2027 00:00 sonrası, Shopier'de 52694231 numaralı ürünün fiyatı 1.000 TL yapıldıktan HEMEN SONRA çalıştırın.
-- Bu SQL çalışana kadar sitedeki ödeme düğmesi kapalı kalır ("price_update_pending"); yanlış fiyattan satış olmaz.
BEGIN;
UPDATE public.emlakcrm_shopier_product_config
   SET expected_amount_kurus=100000, updated_at=now()
 WHERE tier='standard';
-- 500 TL'lik İlyada 3 ürünü artık kullanılmaz; bu ürünle gelen ödemeler otomatik aktive edilmez, incelemeye düşer.
UPDATE public.emlakcrm_shopier_product_config
   SET status='retired', updated_at=now()
 WHERE tier='ilyada3';
COMMIT;
-- Kontrol:
SELECT tier,status,expected_amount_kurus,product_id FROM public.emlakcrm_shopier_product_config ORDER BY tier;
