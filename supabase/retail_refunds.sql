
-- Retail cash refunds, independent of inventory returns
alter table public.product_sales add column if not exists refunds jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
