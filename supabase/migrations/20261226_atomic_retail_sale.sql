begin;
-- A sale ID identifies one checkout, including retries after a lost response.
create or replace function public.record_retail_sale(p_sale jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  request public.product_sales := jsonb_populate_record(null::public.product_sales, p_sale);
  sale public.product_sales;
  product public.products;
  buyer public.customers;
  digits text := regexp_replace(coalesce(request.customer_phone,''), '[^0-9]', '', 'g');
begin
  if nullif(trim(request.id),'') is null then raise exception 'Missing checkout ID'; end if;
  perform pg_advisory_xact_lock(hashtextextended(request.id, 0));
  select * into sale from public.product_sales where id=request.id;
  if found then
    if (sale.product_id,sale.quantity,sale.selling_price,sale.paid_amount,sale.sale_date)
       is distinct from (request.product_id,request.quantity,request.selling_price,request.paid_amount,request.sale_date) then
      raise exception 'This checkout ID is already in use for a different sale';
    end if;
    select * into product from public.products where id=sale.product_id;
    select * into buyer from public.customers where id=sale.customer_id;
  else
    if request.quantity is null or request.quantity < 1 or request.selling_price is null or request.selling_price <= 0
       or request.paid_amount is null or request.paid_amount < 0 or request.paid_amount > request.quantity * request.selling_price then
      raise exception 'Invalid quantity, selling price or payment';
    end if;
    update public.products set stock_quantity=stock_quantity-request.quantity, updated_at=now()
    where id=request.product_id and stock_quantity>=request.quantity returning * into product;
    if not found then raise exception using errcode='PST01', message='Not enough stock. This item may have just been sold. Your sale was not saved.'; end if;
    if request.customer_id is not null then
      select * into strict buyer from public.customers where id=request.customer_id;
    elsif nullif(trim(request.customer_name),'') is not null then
      if digits<>'' then
        perform pg_advisory_xact_lock(hashtextextended(digits,1));
        select * into buyer from public.customers where regexp_replace(phone,'[^0-9]','','g')=digits;
      end if;
      if buyer.id is null then
        insert into public.customers(id,name,phone,whatsapp) values ('buyer_'||request.id,trim(request.customer_name),request.customer_phone,request.customer_phone) returning * into buyer;
      end if;
    end if;
    if request.paid_amount < request.quantity*request.selling_price and buyer.id is null then
      raise exception 'A customer is required for an outstanding balance';
    end if;
    insert into public.product_sales(id,product_id,product_name,category,quantity,purchase_price,selling_price,total_amount,paid_amount,balance_amount,payment_status,profit,customer_id,customer_name,customer_phone,sale_date,payment_method,notes)
    values(request.id,product.id,product.name,product.category,request.quantity,product.purchase_price,request.selling_price,request.quantity*request.selling_price,
      request.paid_amount,request.quantity*request.selling_price-request.paid_amount,
      case when request.paid_amount=request.quantity*request.selling_price then 'paid' when request.paid_amount=0 then 'unpaid' else 'partial' end,
      request.quantity*(request.selling_price-product.purchase_price),buyer.id,buyer.name,buyer.phone,request.sale_date,request.payment_method,request.notes)
    returning * into sale;
  end if;
  return jsonb_build_object('sale',to_jsonb(sale),'product',to_jsonb(product),'customer',to_jsonb(buyer));
end;
$$;
revoke all on function public.record_retail_sale(jsonb) from public, anon;
grant execute on function public.record_retail_sale(jsonb) to authenticated;
commit;
