// Data-only schema. Keep in sync with supabase/rayan_complete_setup.sql.
export const recoverySchema = `create schema rayan_recovery;
revoke all on schema rayan_recovery from public;
create table rayan_recovery.customers (
  id text primary key, name text not null, phone text, whatsapp text, address text, notes text,
  standard_measurements jsonb not null default '{}', preferred_garment_type text,
  total_orders_count integer not null default 0, total_spent numeric not null default 0,
  total_balance numeric not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table rayan_recovery.fabrics (
  id text primary key, name text not null, code text, color text, type text, price_per_meter numeric not null default 0,
  stock_meters numeric not null default 0, image_url text, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table rayan_recovery.orders (
  id text primary key, order_number text not null, customer_id text references rayan_recovery.customers(id) on delete set null,
  customer_name text not null, customer_phone text, customer_whatsapp text, garment_type text, quantity integer not null default 1,
  fabric_id text references rayan_recovery.fabrics(id) on delete set null, fabric_name text, fabric_color text,
  fabric_meters numeric not null default 0, is_customer_fabric boolean not null default false,
  measurements jsonb not null default '{}', design_selections jsonb not null default '{}', items jsonb not null default '[]',
  special_instructions text, cabinet_slot text, total_amount numeric not null default 0, paid_amount numeric not null default 0,
  balance_amount numeric not null default 0, payment_status text not null default 'unpaid', status text not null default 'pending',
  order_date text, delivery_date text, completed_date text, delivered_date text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table rayan_recovery.order_items (
  id text primary key, order_id text not null references rayan_recovery.orders(id) on delete cascade, garment_type text,
  quantity integer not null default 1, price_per_unit numeric not null default 0, total_price numeric not null default 0,
  measurements jsonb not null default '{}', design_selections jsonb not null default '{}', fabric_notes text, special_instructions text
);
create table rayan_recovery.products (
  id text primary key, name text not null, category text, vendor text, brand text, sku text, image_url text,
  purchase_price numeric not null default 0, stock_quantity integer not null default 0, low_stock_threshold integer not null default 5,
  description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table rayan_recovery.product_sales (
  id text primary key, product_id text references rayan_recovery.products(id) on delete set null, product_name text not null, category text,
  quantity integer not null default 1, purchase_price numeric not null default 0, selling_price numeric not null default 0,
  total_amount numeric not null default 0, profit numeric not null default 0, customer_id text references rayan_recovery.customers(id) on delete set null,
  customer_name text, customer_phone text, sale_date text, payment_method text, notes text, created_at timestamptz not null default now()
);
create table rayan_recovery.measurement_fields (
  id text primary key, key text not null, label_en text not null, label_fa text not null, label_ps text not null,
  unit text not null default 'in', default_value text, is_standard boolean not null default true, sort_order integer not null default 0
);
create table rayan_recovery.design_categories (
  id text primary key, key text not null, title_en text not null, title_fa text not null, title_ps text not null,
  options jsonb not null default '[]'
);
create table rayan_recovery.shop_settings (
  id text primary key check (id = 'default'), data jsonb not null default '{}', updated_at timestamptz not null default now()
);
create table rayan_recovery.expenses (
  id text primary key,
  title text not null,
  category text not null default 'other',
  amount numeric not null default 0,
  date date not null default current_date,
  spent_by text not null default '',
  payment_method text not null default 'cash',
  receipt_number text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table rayan_recovery.product_categories (
  id text primary key,
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table rayan_recovery.product_vendors (
  name text primary key,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table rayan_recovery.product_brands (
  name text primary key,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table rayan_recovery.garment_types (
  id text primary key,
  key text not null unique,
  name_en text not null,
  name_fa text not null,
  name_ps text not null,
  description_en text,
  description_fa text,
  description_ps text,
  icon text,
  sort_order integer not null default 0,
  is_standard boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table rayan_recovery.ui_preferences (
  id text primary key default 'default' check (id = 'default'),
  fabric_low_stock_threshold integer not null default 15 check (fabric_low_stock_threshold > 0),
  product_low_stock_threshold integer not null default 3 check (product_low_stock_threshold > 0),
  updated_at timestamptz not null default now()
);
create table rayan_recovery.cash_closings (
  day date primary key,
  request_id uuid not null unique,
  closed_by uuid not null,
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
alter table rayan_recovery.fabrics add column supplier text;
alter table rayan_recovery.product_sales add column paid_amount numeric default 0;
alter table rayan_recovery.product_sales add column balance_amount numeric default 0;
alter table rayan_recovery.product_sales add column payment_status text default 'paid';
alter table rayan_recovery.measurement_fields add column garment_category text default 'perahan_tunban';
alter table rayan_recovery.measurement_fields add column step text;
alter table rayan_recovery.measurement_fields add column required boolean default false;
alter table rayan_recovery.design_categories add column garment_category text default 'perahan_tunban';
alter table rayan_recovery.design_categories add column allow_custom_input boolean default false;
alter table rayan_recovery.design_categories add column sort_order integer default 0;
alter table rayan_recovery.orders
  add column material_cost numeric check (material_cost >= 0),
  add column labor_cost numeric check (labor_cost >= 0);
alter table rayan_recovery.orders add column refunds jsonb not null default '[]'::jsonb;
alter table rayan_recovery.orders add column delivery_payments jsonb not null default '[]'::jsonb;
alter table rayan_recovery.product_sales add column refunds jsonb not null default '[]'::jsonb;
alter table rayan_recovery.product_sales add column delivery_payments jsonb not null default '[]'::jsonb;
alter table rayan_recovery.product_sales add column item_returns jsonb not null default '[]'::jsonb;
alter table rayan_recovery.product_sales alter column quantity type numeric, add column fabric_id text references rayan_recovery.fabrics(id);
alter table rayan_recovery.fabrics add column restocks jsonb not null default '[]';
alter table rayan_recovery.products add column restocks jsonb not null default '[]';
alter table rayan_recovery.orders add column allocated_meters numeric not null default 0;`;
