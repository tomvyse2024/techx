-- TECH X online orders. Run once in Supabase SQL Editor.
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(),
 customer_name text not null,
 customer_phone text not null,
 customer_address text,
 items jsonb not null,
 total numeric(14,2) not null check(total >= 0),
 status text not null default 'new' check(status in ('new','confirmed','completed','cancelled')),
 created_at timestamptz not null default now()
);
alter table public.orders enable row level security;
drop policy if exists "Customers can submit orders" on public.orders;
create policy "Customers can submit orders" on public.orders for insert to anon, authenticated with check (
 length(trim(customer_name)) between 1 and 100 and
 length(trim(customer_phone)) between 5 and 30 and
 jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 40
);
drop policy if exists "Admins can view orders" on public.orders;
create policy "Admins can view orders" on public.orders for select to authenticated using (true);
drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders" on public.orders for update to authenticated using (true) with check (true);
