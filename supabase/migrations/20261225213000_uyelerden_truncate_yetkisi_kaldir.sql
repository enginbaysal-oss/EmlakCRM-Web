-- Engin onayı, 25 Ara 2026. Yalnız TRUNCATE; okuma/ekleme/düzenleme/silme yetkileri ve satır kuralları değişmez.
revoke truncate on table
  public.emlakcrm_account_deletion_requests, public.emlakcrm_announcement_reads, public.emlakcrm_announcements,
  public.emlakcrm_deleted_accounts, public.emlakcrm_external_source_urls, public.emlakcrm_pdf_archive,
  public.emlakcrm_records, public.parsel_arsiv
from anon, authenticated;
