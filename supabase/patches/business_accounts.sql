
-- Business Accounts uses the same dated payment history as Customer Delivery.
alter table public.orders add column if not exists refunds jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists delivery_payments jsonb not null default '[]'::jsonb;
alter table public.product_sales add column if not exists delivery_payments jsonb not null default '[]'::jsonb;
alter table public.product_sales add column if not exists refunds jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
