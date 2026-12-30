alter table public.orders add column if not exists refunds jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
