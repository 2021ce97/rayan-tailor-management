alter table public.orders add column if not exists delivery_payments jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
