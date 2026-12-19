-- TECH X order system upgrade. Run once in Supabase SQL Editor.
alter table public.orders add column if not exists payment_method text not null default 'cod';
alter table public.orders add column if not exists receipt_url text;
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
 check (status in ('new','confirmed','declined','completed','cancelled'));
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
 check (payment_method in ('cod','online'));

-- Public receipt URLs are used so the signed-in admin can view customer uploads.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('order-receipts','order-receipts',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Public can view order receipts" on storage.objects;
create policy "Public can view order receipts" on storage.objects
 for select using (bucket_id='order-receipts');
drop policy if exists "Customers can upload order receipts" on storage.objects;
create policy "Customers can upload order receipts" on storage.objects
 for insert to anon,authenticated with check (bucket_id='order-receipts');

-- Confirming is atomic: each item's stock is reduced once, and never below zero.
-- Orders above available stock are still accepted; stock is clamped at zero.
create or replace function public.confirm_techx_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
 v_order public.orders%rowtype;
 v_item jsonb;
 v_product_id uuid;
 v_quantity integer;
begin
 if auth.uid() is null then
   raise exception 'Authentication required';
 end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found'; end if;
 if v_order.status <> 'new' then raise exception 'Only new orders can be confirmed'; end if;
 for v_item in select value from jsonb_array_elements(v_order.items)
 loop
   v_product_id := nullif(v_item->>'product_id','')::uuid;
   v_quantity := greatest(0,coalesce((v_item->>'quantity')::integer,0));
   if v_product_id is not null and v_quantity > 0 then
     update public.products
       set stock=greatest(0,stock-v_quantity), updated_at=now()
       where id=v_product_id;
   end if;
 end loop;
 update public.orders set status='confirmed' where id=p_order_id;
end;
$$;
revoke all on function public.confirm_techx_order(uuid) from public;
grant execute on function public.confirm_techx_order(uuid) to authenticated;
