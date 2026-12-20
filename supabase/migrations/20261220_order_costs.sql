alter table public.orders
  add column if not exists material_cost numeric check (material_cost >= 0),
  add column if not exists labor_cost numeric check (labor_cost >= 0);
