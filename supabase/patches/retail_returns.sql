-- Retail returns. Safe to rerun after the existing sales migration.
begin;
alter table public.product_sales add column if not exists item_returns jsonb not null default '[]'::jsonb;

create or replace function public.return_retail_item(
 p_sale_id text, p_request_id uuid, p_quantity integer, p_reason text, p_restock boolean,
 p_expected_quantity integer, p_expected_paid numeric, p_expected_total numeric
) returns jsonb language plpgsql security invoker set search_path = '' as $return$
declare
 s public.product_sales;
 product public.products;
 entry jsonb;
 credit numeric;
 cash numeric;
 net numeric;
 paid numeric;
begin
 select * into strict s from public.product_sales where id=p_sale_id for update;
 select value into entry from jsonb_array_elements(s.item_returns) where value->>'id'=p_request_id::text;
 if found then
   if (entry->>'quantity')::integer is distinct from p_quantity or (entry->>'restock')::boolean is distinct from p_restock
      or entry->>'reason' is distinct from btrim(p_reason) then raise exception 'Return ID already used'; end if;
   select * into product from public.products where id=s.product_id;
   return jsonb_build_object('sale',s,'product',product,'result','retry');
 end if;
 if (s.quantity,s.paid_amount,s.total_amount) is distinct from (p_expected_quantity,p_expected_paid,p_expected_total) then
   select * into product from public.products where id=s.product_id;
   return jsonb_build_object('sale',s,'product',product,'result','conflict');
 end if;
 if p_request_id is null or p_quantity is null or p_quantity<1 or p_quantity>s.quantity or p_restock is null
   or coalesce(length(btrim(p_reason)),0) not between 1 and 250
   or s.selling_price<=0 or s.paid_amount not between 0 and s.total_amount
   or s.total_amount<>s.quantity*s.selling_price or round(s.selling_price,2)<>s.selling_price then
   raise exception using errcode='PST02',message='Invalid return or inconsistent sale totals';
 end if;
 credit:=s.selling_price*p_quantity;
 net:=s.total_amount-credit;
 paid:=least(net,s.paid_amount);
 cash:=s.paid_amount-paid;
 if p_restock then
   update public.products set stock_quantity=stock_quantity+p_quantity,updated_at=now()
    where id=s.product_id returning * into product;
   if not found then raise exception using errcode='PST03',message='Product unavailable for restocking'; end if;
 else
   select * into product from public.products where id=s.product_id;
 end if;
 entry:=jsonb_build_object('id',p_request_id,'quantity',p_quantity,'reason',btrim(p_reason),
   'restock',p_restock,'returnedAt',now(),'value',credit,'cash',cash,'paidBefore',s.paid_amount,
   'totalBefore',s.total_amount,'staffId',auth.uid());
 update public.product_sales set quantity=quantity-p_quantity,total_amount=net,
   paid_amount=paid,balance_amount=net-paid,payment_status=case when paid=net then 'paid' when paid>0 then 'partial' else 'unpaid' end,
   profit=profit-credit+case when p_restock then purchase_price*p_quantity else 0 end,
   item_returns=item_returns||jsonb_build_array(entry)
 where id=s.id returning * into strict s;
 return jsonb_build_object('sale',s,'product',product,'result','saved');
end;
$return$;
revoke all on function public.return_retail_item(text,uuid,integer,text,boolean,integer,numeric,numeric) from public,anon;
grant execute on function public.return_retail_item(text,uuid,integer,text,boolean,integer,numeric,numeric) to authenticated;
notify pgrst,'reload schema';
commit;
