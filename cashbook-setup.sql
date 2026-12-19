-- TECH X Cashbook v1
-- Run after pos-setup.sql and orders-upgrade.sql.
-- All amounts are Myanmar Kyat (Ks). Opening balances are entered per day and payment channel.

alter table public.orders
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists paid_at timestamptz,
  add column if not exists paid_method text,
  add column if not exists delivery_status text not null default 'pending';

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('unpaid','paid','refunded'));
alter table public.orders drop constraint if exists orders_delivery_status_check;
alter table public.orders add constraint orders_delivery_status_check
  check (delivery_status in ('pending','shipped','delivered','returned'));

create table if not exists public.cashbook_openings (
  id uuid primary key default gen_random_uuid(),
  business_date date not null,
  payment_method text not null check (payment_method in ('Cash','KPay','WavePay','Bank Transfer')),
  opening_amount numeric(14,2) not null default 0 check (opening_amount >= 0),
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (business_date,payment_method)
);

create table if not exists public.cashbook_entries (
  id uuid primary key default gen_random_uuid(),
  business_date date not null default (now() at time zone 'Asia/Yangon')::date,
  direction text not null check (direction in ('in','out')),
  entry_type text not null check (entry_type in ('pos_sale','website_order','expense','other_income','adjustment')),
  payment_method text not null check (payment_method in ('Cash','KPay','WavePay','Bank Transfer')),
  amount numeric(14,2) not null check (amount > 0),
  description text not null,
  reference_id uuid,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists cashbook_entries_date_idx on public.cashbook_entries(business_date,payment_method);
create index if not exists orders_payment_status_idx on public.orders(payment_status,delivery_status);

alter table public.cashbook_openings enable row level security;
alter table public.cashbook_entries enable row level security;
drop policy if exists "Authenticated can read cashbook openings" on public.cashbook_openings;
create policy "Authenticated can read cashbook openings" on public.cashbook_openings for select to authenticated using (true);
drop policy if exists "Authenticated can manage cashbook openings" on public.cashbook_openings;
create policy "Authenticated can manage cashbook openings" on public.cashbook_openings for all to authenticated using (true) with check (true);
drop policy if exists "Authenticated can read cashbook entries" on public.cashbook_entries;
create policy "Authenticated can read cashbook entries" on public.cashbook_entries for select to authenticated using (true);
drop policy if exists "Authenticated can add cashbook entries" on public.cashbook_entries;
create policy "Authenticated can add cashbook entries" on public.cashbook_entries for insert to authenticated with check (true);

-- A POS sale automatically becomes a cashbook inflow exactly once.
create or replace function public.cashbook_record_pos_sale()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.cashbook_entries(direction,entry_type,payment_method,amount,description,reference_id,created_by)
  values ('in','pos_sale',new.payment_method,new.total,
    'POS Receipt #'||new.receipt_no,new.id,new.created_by);
  return new;
end; $$;
drop trigger if exists trg_cashbook_pos_sale on public.pos_sales;
create trigger trg_cashbook_pos_sale after insert on public.pos_sales
for each row execute function public.cashbook_record_pos_sale();

-- A website order is recorded only when an admin changes payment_status to paid.
-- COD can therefore be marked paid only after delivery; the UI enforces that workflow.
create or replace function public.cashbook_record_paid_order()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_method text;
begin
  if new.payment_status='paid' and old.payment_status is distinct from 'paid' then
    v_method := coalesce(new.paid_method,
      case when new.payment_method='online' then 'KPay' else 'Cash' end);
    if v_method not in ('Cash','KPay','WavePay','Bank Transfer') then
      raise exception 'Choose a valid received payment method';
    end if;
    insert into public.cashbook_entries(direction,entry_type,payment_method,amount,description,reference_id)
    values ('in','website_order',v_method,new.total,
      'Website Order '||left(new.id::text,8),new.id);
    new.paid_at := coalesce(new.paid_at,now());
  end if;
  return new;
end; $$;
drop trigger if exists trg_cashbook_paid_order on public.orders;
create trigger trg_cashbook_paid_order before update of payment_status on public.orders
for each row execute function public.cashbook_record_paid_order();

-- Daily opening balance and manual cashbook entries are entered by the admin UI.
-- Do not create a second cashbook entry for a POS sale or a paid website order manually.
