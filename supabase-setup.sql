-- TECH X Store database setup
-- Run this in Supabase Dashboard > SQL Editor.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  item_code text not null unique,
  name text not null,
  category text not null default 'Accessories',
  brand text,
  condition text not null default 'New',
  price numeric(14,2) not null default 0,
  old_price numeric(14,2),
  stock integer not null default 0 check (stock >= 0),
  description text,
  image_urls text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products enable row level security;
drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products" on public.products
  for select using (active = true or auth.uid() is not null);
drop policy if exists "Admin can insert products" on public.products;
create policy "Admin can insert products" on public.products
  for insert to authenticated with check (true);
drop policy if exists "Admin can update products" on public.products;
create policy "Admin can update products" on public.products
  for update to authenticated using (true) with check (true);
drop policy if exists "Admin can delete products" on public.products;
create policy "Admin can delete products" on public.products
  for delete to authenticated using (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;
drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images" on storage.objects
  for select using (bucket_id = 'product-images');
drop policy if exists "Authenticated can upload product images" on storage.objects;
create policy "Authenticated can upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images');
drop policy if exists "Authenticated can update product images" on storage.objects;
create policy "Authenticated can update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images');
drop policy if exists "Authenticated can delete product images" on storage.objects;
create policy "Authenticated can delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images');

-- IMPORTANT:
-- In Supabase Authentication settings, disable public sign-ups.
-- Create exactly one admin user manually in Authentication > Users.
-- Keep the password private. The dashboard account is the only admin login.
