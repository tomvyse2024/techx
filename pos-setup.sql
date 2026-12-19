-- TECH X POS v1. Run once in Supabase SQL Editor after backing up your project.
alter table public.products add column if not exists cost_price numeric(14,2) not null default 0 check (cost_price >= 0);

create table if not exists public.pos_sales (
 id uuid primary key default gen_random_uuid(),
 receipt_no bigint generated always as identity unique,
 payment_method text not null check (payment_method in ('Cash','KPay','WavePay','Bank Transfer')),
 subtotal numeric(14,2) not null check (subtotal >= 0),
 discount numeric(14,2) not null default 0 check (discount >= 0),
 total numeric(14,2) not null check (total >= 0),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.pos_sale_items (
 id bigint generated always as identity primary key,
 sale_id uuid not null references public.pos_sales(id) on delete cascade,
 product_id uuid not null references public.products(id),
 item_code text not null,
 product_name text not null,
 quantity integer not null check (quantity > 0),
 unit_price numeric(14,2) not null check (unit_price >= 0),
 unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
 line_total numeric(14,2) not null check (line_total >= 0)
);
alter table public.pos_sales enable row level security;
alter table public.pos_sale_items enable row level security;
drop policy if exists "Authenticated staff can read POS sales" on public.pos_sales;
create policy "Authenticated staff can read POS sales" on public.pos_sales for select to authenticated using (true);
drop policy if exists "Authenticated staff can read POS sale items" on public.pos_sale_items;
create policy "Authenticated staff can read POS sale items" on public.pos_sale_items for select to authenticated using (true);

create or replace function public.create_techx_pos_sale(
 p_items jsonb, p_payment_method text, p_discount numeric default 0
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_sale_id uuid; v_subtotal numeric(14,2):=0; v_total numeric(14,2); v_item jsonb;
 v_product public.products%rowtype; v_qty integer; v_discount numeric(14,2);
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if p_payment_method not in ('Cash','KPay','WavePay','Bank Transfer') then raise exception 'Invalid payment method'; end if;
 if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 100 then raise exception 'Invalid cart'; end if;
 v_discount:=greatest(0,coalesce(p_discount,0));
 for v_item in select value from jsonb_array_elements(p_items) loop
   v_qty:=coalesce((v_item->>'quantity')::integer,0);
   if v_qty < 1 then raise exception 'Invalid quantity'; end if;
   select * into v_product from public.products where id=(v_item->>'product_id')::uuid and active=true for update;
   if not found then raise exception 'Product unavailable'; end if;
   if v_product.stock < v_qty then raise exception 'Insufficient stock for %',v_product.name; end if;
   v_subtotal:=v_subtotal+(v_product.price*v_qty);
 end loop;
 if v_discount > v_subtotal then raise exception 'Discount exceeds subtotal'; end if;
 v_total:=v_subtotal-v_discount;
 insert into public.pos_sales(payment_method,subtotal,discount,total,created_by)
 values(p_payment_method,v_subtotal,v_discount,v_total,auth.uid()) returning id into v_sale_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
   v_qty:=(v_item->>'quantity')::integer;
   select * into v_product from public.products where id=(v_item->>'product_id')::uuid for update;
   insert into public.pos_sale_items(sale_id,product_id,item_code,product_name,quantity,unit_price,unit_cost,line_total)
   values(v_sale_id,v_product.id,v_product.item_code,v_product.name,v_qty,v_product.price,v_product.cost_price,v_product.price*v_qty);
   update public.products set stock=stock-v_qty,updated_at=now() where id=v_product.id;
 end loop;
 return v_sale_id;
end; $$;
revoke all on function public.create_techx_pos_sale(jsonb,text,numeric) from public;
grant execute on function public.create_techx_pos_sale(jsonb,text,numeric) to authenticated;
