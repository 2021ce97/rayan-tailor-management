-- One immutable drawer count per shop day. Run once for existing installations.
begin;
create table if not exists public.cash_closings (
  day date primary key,
  request_id uuid not null unique,
  closed_by uuid not null default auth.uid(),
  closed_at timestamptz not null default now(),
  opening numeric(16,2) not null check (opening >= 0),
  tailoring numeric(16,2) not null,
  retail numeric(16,2) not null,
  refunds numeric(16,2) not null check (refunds >= 0),
  expenses numeric(16,2) not null check (expenses >= 0),
  adjustment numeric(16,2) not null default 0,
  counted numeric(16,2) not null check (counted >= 0),
  note text not null default '' check (length(note)<=500),
  expected numeric(16,2) generated always as
    (opening + tailoring + retail - refunds - expenses + adjustment) stored,
  check (adjustment=0 or length(btrim(note))>0)
);
alter table public.cash_closings enable row level security;
revoke all on public.cash_closings from public, anon, authenticated;
grant select,insert(day,request_id,opening,tailoring,retail,refunds,expenses,adjustment,counted,note)
  on public.cash_closings to authenticated;
drop policy if exists staff_cash_closings on public.cash_closings;
create policy staff_cash_closings on public.cash_closings for all to authenticated
  using (auth.jwt()->'app_metadata'->'shop_staff'='true'::jsonb and coalesce(auth.jwt()->>'is_anonymous','false')='false')
  with check (closed_by=auth.uid() and auth.jwt()->'app_metadata'->'shop_staff'='true'::jsonb and coalesce(auth.jwt()->>'is_anonymous','false')='false');
notify pgrst,'reload schema';
commit;
