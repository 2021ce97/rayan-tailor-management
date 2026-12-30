-- Run manually after setup and migrations in a disposable demo database.
-- Stable identifiers make reruns safe and preserve edits to seeded records.
begin;

insert into public.customers (id, name, notes, total_orders_count, total_spent, total_balance)
values
  ('demo-customer-01', 'Ahmad Rahimi (Demo)', 'Demo tailoring customer', 2, 3150, 900),
  ('demo-customer-02', 'Maryam Noori (Demo)', 'Demo tailoring customer', 2, 2750, 650),
  ('demo-customer-03', 'Farid Safi (Demo)', 'Demo retail customer', 0, 1400, 0),
  ('demo-customer-04', 'Laila Azizi (Demo)', 'Demo tailoring and retail customer', 1, 3100, 800)
on conflict (id) do nothing;

-- Remaining stock includes fabric already used on the seeded bills.
insert into public.fabrics (id, code, name, color, type, price_per_meter, stock_meters, notes)
values
  ('demo-fabric-01', 'DEMO-F01', 'Kabul Cotton', 'Ivory', 'Cotton', 280, 36, 'Demo stock: 4 m used from 40 m'),
  ('demo-fabric-02', 'DEMO-F02', 'Herat Wash & Wear', 'Navy', 'Wash & Wear', 350, 21.5, 'Demo stock: 3.5 m used from 25 m'),
  ('demo-fabric-03', 'DEMO-F03', 'Winter Wool Blend', 'Charcoal', 'Wool blend', 620, 9, 'Demo low-stock fabric')
on conflict (id) do nothing;

insert into public.orders (
  id, order_number, customer_id, customer_name, garment_type, quantity,
  fabric_id, fabric_name, fabric_color, fabric_meters, is_customer_fabric,
  total_amount, paid_amount, balance_amount, payment_status, status,
  order_date, delivery_date, completed_date, delivered_date, created_at
)
values
  ('demo-order-01', '99001', 'demo-customer-01', 'Ahmad Rahimi (Demo)', 'Perahan Tunban', 1,
    'demo-fabric-01', 'Kabul Cotton', 'Ivory', 4, false, 1800, 1800, 0, 'paid', 'delivered',
    (current_date - 6)::text, (current_date - 2)::text, (current_date - 2)::text, (current_date - 2)::text, current_date - 6),
  ('demo-order-02', '99002', 'demo-customer-01', 'Ahmad Rahimi (Demo)', 'Waistcoat', 1,
    null, 'Customer fabric', 'Black', 0, true, 1350, 450, 900, 'partial', 'pending',
    current_date::text, (current_date + 5)::text, null, null, current_date),
  ('demo-order-03', '99003', 'demo-customer-02', 'Maryam Noori (Demo)', 'Perahan Tunban', 1,
    'demo-fabric-02', 'Herat Wash & Wear', 'Navy', 3.5, false, 2100, 2100, 0, 'paid', 'ready',
    (current_date - 4)::text, current_date::text, current_date::text, null, current_date - 4),
  ('demo-order-04', '99004', 'demo-customer-02', 'Maryam Noori (Demo)', 'Alteration', 1,
    null, 'Customer fabric', 'Blue', 0, true, 650, 0, 650, 'unpaid', 'in_progress',
    (current_date - 1)::text, (current_date + 2)::text, null, null, current_date - 1),
  ('demo-order-05', '99005', 'demo-customer-04', 'Laila Azizi (Demo)', 'Perahan Tunban', 2,
    null, 'Customer fabric', 'Green', 0, true, 2100, 1300, 800, 'partial', 'pending',
    current_date::text, (current_date + 7)::text, null, null, current_date)
on conflict (id) do nothing;

insert into public.product_categories (id, name)
values ('demo-category-01', 'Watches'), ('demo-category-02', 'Perfume')
on conflict do nothing;

insert into public.products (id, name, category, sku, purchase_price, stock_quantity, low_stock_threshold, description)
values
  ('demo-product-01', 'Silver Dial Watch', 'Watches', 'DEMO-W01', 850, 7, 3, 'Demo retail inventory'),
  ('demo-product-02', 'Amber Oud Perfume', 'Perfume', 'DEMO-P01', 540, 11, 4, 'Demo retail inventory'),
  ('demo-product-03', 'Rose Musk Perfume', 'Perfume', 'DEMO-P02', 500, 3, 4, 'Demo low-stock item')
on conflict (id) do nothing;

insert into public.product_sales (
  id, product_id, product_name, category, quantity, purchase_price, selling_price,
  total_amount, paid_amount, balance_amount, payment_status, profit, customer_id,
  customer_name, sale_date, payment_method, notes
)
values
  ('demo-sale-01', 'demo-product-01', 'Silver Dial Watch', 'Watches', 1, 850, 1400,
    1400, 1400, 0, 'paid', 550, 'demo-customer-03', 'Farid Safi (Demo)', current_date::text, 'cash', 'Demo sale'),
  ('demo-sale-02', 'demo-product-02', 'Amber Oud Perfume', 'Perfume', 1, 540, 1000,
    1000, 1000, 0, 'paid', 460, 'demo-customer-04', 'Laila Azizi (Demo)', (current_date - 1)::text, 'cash', 'Demo sale')
on conflict (id) do nothing;

insert into public.expenses (id, title, category, amount, date, spent_by, payment_method, receipt_number)
values
  ('demo-expense-01', 'Sewing supplies (Demo)', 'other', 350, current_date, 'Demo staff', 'cash', 'DEMO-E01'),
  ('demo-expense-02', 'Workshop electricity (Demo)', 'utilities', 720, current_date - 2, 'Demo staff', 'cash', 'DEMO-E02')
on conflict (id) do nothing;

commit;
