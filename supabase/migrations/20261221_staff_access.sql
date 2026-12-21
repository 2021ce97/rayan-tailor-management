-- Shop data requires an administrator-provisioned Supabase Auth app_metadata claim.
begin;
do $$
declare t text;
begin
  foreach t in array array['fabrics','customers','orders','measurement_fields','design_categories',
    'shop_settings','products','product_sales','order_items','product_categories','product_vendors',
    'product_brands','garment_types','ui_preferences','expenses'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
    execute format('drop policy if exists authenticated_manage on public.%I',t);
    execute format('drop policy if exists shop_staff_only on public.%I',t);
    execute format('create policy shop_staff_only on public.%I as restrictive for all to authenticated
      using (auth.jwt()->''app_metadata''->''shop_staff'' = ''true''::jsonb and coalesce(auth.jwt()->>''is_anonymous'',''false'') = ''false'')
      with check (auth.jwt()->''app_metadata''->''shop_staff'' = ''true''::jsonb and coalesce(auth.jwt()->>''is_anonymous'',''false'') = ''false'')',t);
    execute format('create policy authenticated_manage on public.%I for all to authenticated using (true) with check (true)',t);
  end loop;
end $$;
drop policy if exists public_read_shop_settings on public.shop_settings;
drop function if exists public.lookup_public_orders(text);
commit;
