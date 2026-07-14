-- ============================================================
-- Invoice Tracker — reset to a clean slate (purge test data)
-- Run this in the Supabase SQL editor (Dashboard -> SQL Editor).
-- It runs as the postgres role, so RLS does not block it.
--
-- Clears:  public.invoices, public.vendors
-- Keeps:   public.profiles + auth.users  (your logins stay intact)
--
-- NOTE: also wipe the Google Drive files so no orphaned invoice
--       documents/receipts remain:  node scripts/wipe-drive.mjs --yes
-- ============================================================

truncate table public.invoices, public.vendors;

-- Verify — both counts should be 0:
select 'invoices' as table_name, count(*) as rows from public.invoices
union all
select 'vendors' as table_name, count(*) as rows from public.vendors;
