-- Invoice Tracker — database schema
-- Run this in the Supabase SQL editor (SQL Editor -> New query -> paste -> Run).
-- Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE where possible.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('staff', 'manager');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('Paid', 'PartiallyPaid', 'Pending');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.invoice_type as enum ('GST', 'NonGST');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- profiles  (one row per auth user; holds the role)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role public.user_role not null default 'staff',
  created_at timestamptz not null default now()
);

-- Auto-create a profile row when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: is the current user a manager?
create or replace function public.is_manager()
returns boolean
language sql
stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

-- ---------------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  vendor_name text,
  invoice_number text,
  invoice_date date,
  due_date date,
  invoice_type public.invoice_type,
  gstin text,
  subtotal_amount numeric(14, 2),
  tax_amount numeric(14, 2),
  total_amount numeric(14, 2),
  currency text not null default 'INR',
  payment_status public.payment_status not null default 'Pending',
  payment_method text,
  amount_paid numeric(14, 2) not null default 0,
  paid_date date,
  notes text,
  file_path text,
  file_type text check (file_type in ('image', 'pdf')),
  payment_receipt_path text,
  archived_at timestamptz,
  raw_extraction jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- For databases created before these columns were added:
alter table public.invoices add column if not exists payment_receipt_path text;
alter table public.invoices add column if not exists archived_at timestamptz;

create index if not exists invoices_created_at_idx on public.invoices (created_at desc);
create index if not exists invoices_status_idx on public.invoices (payment_status);
create index if not exists invoices_vendor_idx on public.invoices (vendor_name);
create index if not exists invoices_invoice_date_idx on public.invoices (invoice_date);
create index if not exists invoices_archived_idx on public.invoices (archived_at);

-- Keep updated_at fresh.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists invoices_touch_updated_at on public.invoices;
create trigger invoices_touch_updated_at
  before update on public.invoices
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.invoices enable row level security;

-- profiles: a user can read their own profile (used for role lookup).
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = auth.uid());

-- invoices: any authenticated user can read all invoices.
drop policy if exists "invoices_select_all" on public.invoices;
create policy "invoices_select_all" on public.invoices
  for select to authenticated
  using (true);

-- invoices: any authenticated user can create (must stamp themselves).
drop policy if exists "invoices_insert" on public.invoices;
create policy "invoices_insert" on public.invoices
  for insert to authenticated
  with check (created_by = auth.uid());

-- invoices: any authenticated user can update invoice data.
-- (Manager-only payment fields are additionally enforced in the server action.)
drop policy if exists "invoices_update" on public.invoices;
create policy "invoices_update" on public.invoices
  for update to authenticated
  using (true)
  with check (true);

-- invoices: only managers can delete.
drop policy if exists "invoices_delete_manager" on public.invoices;
create policy "invoices_delete_manager" on public.invoices
  for delete to authenticated
  using (public.is_manager());

-- ---------------------------------------------------------------------------
-- vendors  (supervisor-managed list; staff select from it)
-- ---------------------------------------------------------------------------
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  gstin text,
  created_at timestamptz not null default now()
);

alter table public.vendors enable row level security;

-- Any authenticated user can read the vendor list (staff need it to select).
drop policy if exists "vendors_select_all" on public.vendors;
create policy "vendors_select_all" on public.vendors
  for select to authenticated using (true);

-- Only managers can add / edit / remove vendors.
drop policy if exists "vendors_insert_manager" on public.vendors;
create policy "vendors_insert_manager" on public.vendors
  for insert to authenticated with check (public.is_manager());

drop policy if exists "vendors_update_manager" on public.vendors;
create policy "vendors_update_manager" on public.vendors
  for update to authenticated using (public.is_manager());

drop policy if exists "vendors_delete_manager" on public.vendors;
create policy "vendors_delete_manager" on public.vendors
  for delete to authenticated using (public.is_manager());

-- ---------------------------------------------------------------------------
-- Storage: private bucket for original uploaded invoice files
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('invoices', 'invoices', false)
on conflict (id) do nothing;

-- Authenticated users can read/list (files are served via short-lived signed URLs).
drop policy if exists "invoice_files_read" on storage.objects;
create policy "invoice_files_read" on storage.objects
  for select to authenticated
  using (bucket_id = 'invoices');

-- Authenticated users can upload to the invoices bucket.
drop policy if exists "invoice_files_insert" on storage.objects;
create policy "invoice_files_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invoices');

-- Only managers can delete files.
drop policy if exists "invoice_files_delete_manager" on storage.objects;
create policy "invoice_files_delete_manager" on storage.objects
  for delete to authenticated
  using (bucket_id = 'invoices' and public.is_manager());
