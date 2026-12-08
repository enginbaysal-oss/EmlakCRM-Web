/** EmlakCRM fiyatlandırma: 01.01.2027 00:00 (Türkiye saati) itibarıyla tek fiyat.
 *  Bu tarihten sonra indirim, ofis paketi ve kupon yoktur; herkes 1.000 TL (KDV dahil) öder.
 *  RE/MAX İlyada 3 onayı yalnızca RE/MAX EmlakAsistan şablon paketine erişim verir.
 */
export const SINGLE_PRICE_FROM=Date.parse("2026-12-31T21:00:00Z"); // 2027-01-01 00:00 Europe/Istanbul
export const SINGLE_PRICE_KURUS=100000;
export const LEGACY_STANDARD_KURUS=75000;
export const LEGACY_OFFICE_KURUS=50000;
export const ALLOWED_AMOUNTS_KURUS=[LEGACY_OFFICE_KURUS,LEGACY_STANDARD_KURUS,SINGLE_PRICE_KURUS];
export const singlePriceActive=(now:number=Date.now())=>now>=SINGLE_PRICE_FROM;
/** Sunucunun tek fiyat kaynağı. officeApproved yalnızca 01.01.2027 öncesinde fiyatı etkiler. */
export function priceKurus(officeApproved:boolean,now:number=Date.now()):number{
 if(singlePriceActive(now))return SINGLE_PRICE_KURUS;
 return officeApproved?LEGACY_OFFICE_KURUS:LEGACY_STANDARD_KURUS;
}
export function shopierTier(officeApproved:boolean,now:number=Date.now()):"standard"|"ilyada3"{
 return !singlePriceActive(now)&&officeApproved?"ilyada3":"standard";
}
