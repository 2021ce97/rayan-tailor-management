-- Run after setup on a disposable database. All test rows roll back.
begin;
do $$
declare t text;
begin
  foreach t in array array['fabrics','customers','orders','measurement_fields','design_categories',
    'shop_settings','products','product_sales','order_items','product_categories','product_vendors',
    'product_brands','garment_types','ui_preferences','expenses'] loop
    if has_table_privilege('anon','public.'||t,'SELECT') or has_table_privilege('authenticated','public.'||t,'TRUNCATE')
      or not exists(select 1 from pg_policies where schemaname='public' and tablename=t and policyname='shop_staff_only' and permissive='RESTRICTIVE') then
      raise exception 'Unexpected access policy on %',t;
    end if;
  end loop;
  if to_regprocedure('public.lookup_public_orders(text)') is not null then raise exception 'Anonymous lookup still present'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","app_metadata":{"shop_staff":true}}',true);
insert into public.customers(id,name) values ('security-test-fixture','Access verification');
do $$ begin
  if not exists(select 1 from public.customers where id='security-test-fixture') then raise exception 'Staff read failed'; end if;
end $$;
select set_config('request.jwt.claims','{"role":"authenticated","user_metadata":{"shop_staff":true}}',true);
do $$ begin
  if exists(select 1 from public.customers where id='security-test-fixture') then raise exception 'Nonstaff read allowed'; end if;
  begin
    insert into public.customers(id,name) values ('security-test-denied','Access verification');
    raise exception 'Nonstaff write allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":true,"app_metadata":{"shop_staff":true}}',true);
do $$ begin
  if exists(select 1 from public.customers where id='security-test-fixture') then raise exception 'Anonymous session read allowed'; end if;
end $$;
rollback;