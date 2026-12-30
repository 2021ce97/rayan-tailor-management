-- Existing Rayan Tailor database. Run this entire file in SQL Editor.
begin;
set local lock_timeout = '5s';
alter table public.orders
  add column if not exists material_cost numeric check (material_cost >= 0),
  add column if not exists labor_cost numeric check (labor_cost >= 0);
insert into public.garment_types(id,key,name_en,name_fa,name_ps,sort_order,is_standard) values
('perahan_tunban','perahan_tunban','Kamiz and tunban','پیراهن تنبان','کمیس پرتوګ',1,true),
('wescott','wescott','Waistcoat','واسکت','واسکټ',2,true)
on conflict do nothing;
-- Receipt measurements and optional tailoring instructions. Preserve custom settings and order snapshots.
insert into public.measurement_fields (id, key, garment_category, label_en, label_fa, label_ps, sort_order)
select v.key, v.key, v.garment, v.en, v.fa, v.ps, v.pos
from (values
  ('perahan_tunban', 'perahan_tunban_length', 'Tunic length', 'قد پیراهن', 'د کمیس اوږدوالی', 1),
  ('perahan_tunban', 'perahan_tunban_shoulder', 'Shoulder', 'شانه', 'شانه', 2),
  ('perahan_tunban', 'perahan_tunban_sleeve', 'Sleeve length', 'قد آستین', 'د لستوڼي اوږدوالی', 3),
  ('perahan_tunban', 'perahan_tunban_collar', 'Neck', 'یخن', 'یخن', 4),
  ('perahan_tunban', 'perahan_tunban_chest', 'Chest', 'سینه', 'چاتي', 5),
  ('perahan_tunban', 'perahan_tunban_side', 'Underarm', 'بغل', 'بغل', 6),
  ('perahan_tunban', 'perahan_tunban_waist', 'Waist', 'کمر', 'کمر', 7),
  ('perahan_tunban', 'perahan_tunban_hem', 'Tunic hem', 'دامن', 'لمن', 8),
  ('perahan_tunban', 'perahan_tunban_trouser', 'Trouser length', 'قد تنبان', 'د پرتوګ اوږدوالی', 9),
  ('perahan_tunban', 'perahan_tunban_ankle', 'Trouser leg opening', 'پاچه تنبان', 'د پرتوګ پایڅه', 10),
  ('wescott', 'wescott_length', 'Waistcoat length', 'قد واسکت', 'د واسکټ اوږدوالی', 1),
  ('wescott', 'wescott_shoulder', 'Shoulder', 'شانه', 'شانه', 2),
  ('wescott', 'wescott_collar', 'Neck', 'یخن', 'یخن', 3),
  ('wescott', 'wescott_chest', 'Chest', 'سینه', 'چاتي', 4),
  ('wescott', 'wescott_waist', 'Waist', 'کمر', 'کمر', 5),
  ('wescott', 'wescott_hip', 'Seat / hips', 'باسن', 'سورین', 6)
) as v(garment,key,en,fa,ps,pos)
where exists (select 1 from public.garment_types g where g.key=v.garment)
and not exists (select 1 from public.measurement_fields f where f.key=v.key)
on conflict (id) do nothing;

insert into public.design_categories (id, key, garment_category, title_en, title_fa, title_ps, sort_order, allow_custom_input)
select v.key, v.key, v.garment, v.en, v.fa, v.ps, v.pos, true
from (values
  ('perahan_tunban', 'perahan_tunban_collar_style', 'Collar style', 'مدل یخن', 'د یخن ډول', 1),
  ('perahan_tunban', 'perahan_tunban_cuff_style', 'Sleeve and cuff', 'آستین و کف', 'لستوڼی او کف', 2),
  ('perahan_tunban', 'perahan_tunban_hem_style', 'Hem shape', 'شکل دامن', 'د لمن شکل', 3),
  ('perahan_tunban', 'perahan_tunban_placket', 'Placket', 'پتی', 'پټۍ', 4),
  ('perahan_tunban', 'perahan_tunban_side_pockets', 'Side pockets', 'جیب بغل', 'د بغل جیبونه', 5),
  ('perahan_tunban', 'perahan_tunban_front_pocket', 'Front pocket', 'جیب روی', 'مخ جیب', 6),
  ('perahan_tunban', 'perahan_tunban_trouser_pocket', 'Trouser pocket', 'جیب تنبان', 'د پرتوګ جیب', 7),
  ('perahan_tunban', 'perahan_tunban_design', 'Design', 'دیزاین', 'ډیزاین', 8),
  ('perahan_tunban', 'perahan_tunban_buttons', 'Buttons', 'دکمه', 'تڼۍ', 9),
  ('perahan_tunban', 'perahan_tunban_trouser_fit', 'Trouser fit', 'شکل تنبان', 'د پرتوګ بڼه', 10),
  ('wescott', 'wescott_neckline', 'Neckline', 'مدل یخن', 'د یخن ډول', 1),
  ('wescott', 'wescott_shoulder_shape', 'Shoulder shape', 'حالت شانه', 'د اوږې حالت', 2)
) as v(garment,key,en,fa,ps,pos)
where exists (select 1 from public.garment_types g where g.key=v.garment)
and not exists (select 1 from public.design_categories c where c.key=v.key)
on conflict (id) do nothing;

insert into public.garment_types(id,key,name_en,name_fa,name_ps,sort_order,is_standard) values
('suit','suit','Suit','دریشی','درېشي',30,true),
('tshirt','tshirt','T-shirt','تی‌شرت','ټي شرټ',40,true)
on conflict do nothing;

insert into public.measurement_fields(id,key,garment_category,label_en,label_fa,label_ps,sort_order) values
('suit_length','suit_length','suit','Length','قد','اوږدوالی',1),
('suit_shoulder','suit_shoulder','suit','Shoulder','شانه','اوږه',2),
('suit_sleeve','suit_sleeve','suit','Sleeve','آستین','لستوڼی',3),
('suit_armhole','suit_armhole','suit','Armhole','حلقه آستین','د لستوڼي حلقه',4),
('suit_waist','suit_waist','suit','Waist','کمر','کمر',5),
('suit_hip','suit_hip','suit','Hip','باسن','سورین',6),
('suit_arm','suit_arm','suit','Arm','بازو','مټ',7),
('suit_collar','suit_collar','suit','Collar','یخن','یخن',8),
('suit_side','suit_side','suit','Side','بغل','بغل',9),
('suit_trouser_length','suit_trouser_length','suit','Trouser length','قد تنبان','د پرتوګ اوږدوالی',10),
('suit_trouser_waist','suit_trouser_waist','suit','Trouser waist','کمر تنبان','د پرتوګ کمر',11),
('suit_trouser_hip','suit_trouser_hip','suit','Trouser hip','باسن تنبان','د پرتوګ سورین',12),
('suit_trouser_seat','suit_trouser_seat','suit','Trouser seat','نشیمن تنبان','د پرتوګ ناسته',13),
('suit_trouser_cuff','suit_trouser_cuff','suit','Trouser cuff','پاچه تنبان','پایڅه',14),
('tshirt_length','tshirt_length','tshirt','Length','قد','اوږدوالی',1),
('tshirt_sleeve','tshirt_sleeve','tshirt','Sleeve','آستین','لستوڼی',2),
('tshirt_shoulder','tshirt_shoulder','tshirt','Shoulder','شانه','اوږه',3),
('tshirt_collar','tshirt_collar','tshirt','Collar','یخن','یخن',4),
('tshirt_side','tshirt_side','tshirt','Side','بغل','بغل',5),
('tshirt_hip','tshirt_hip','tshirt','Hip','باسن','سورین',6),
('tshirt_chest','tshirt_chest','tshirt','Chest','سینه','چاتي',7)
on conflict do nothing;

insert into public.design_categories(id,key,garment_category,title_en,title_fa,title_ps,sort_order,allow_custom_input)
select replace(key,'perahan_tunban_','tshirt_'),replace(key,'perahan_tunban_','tshirt_'),'tshirt',title_en,title_fa,title_ps,sort_order,allow_custom_input
from public.design_categories where key in ('perahan_tunban_collar_style','perahan_tunban_cuff_style','perahan_tunban_hem_style','perahan_tunban_front_pocket','perahan_tunban_design','perahan_tunban_buttons','perahan_tunban_placket')
on conflict do nothing;

with catalog(suffix,names) as (values
('collar_style','کالر|کالر 2|کالر 2.25|کالر 2.5|پوربن|نیمه بن|هندی غاړه|هندی شاته بن|سینه پر|سینه پر شاته بن|عربی غاړه|عربی شاته بن|مکمل عربی|مکمل عربی شاته بن|نیمه بن چورس|سینه پر عربی|قاسمی|قاسمی شاته بن|پوره بن'),
('cuff_style','کول کف|کول کف پلیټدار|چورس کف|چورس کف پلیټدار|بندک دار|نیمه انچ قات|0.75 قات|دری انچ قات|څلور انچ قات|5 انچ قات|6 انچ قات|ډبل کف|میژدار|کت کف|ګول کف سټد کاج|چورس کف ستد کاج|ګلدوزی|1 اینچ قات|ګول کف|گول کف'),
('hem_style','کول دامن|چورس دامن|چورس تریزدار|چورس دبل تریزدار|چورس تریزدار دوه|چورس دبل تریز دوه|چورس دامن دری انچ قات|گول|چهارکنج|ګول لمن'),
('side_pockets','دوه بغل جیب|یو جیب بغل'),
('front_pocket','جیب روی است|جیب روی نسیت'),
('buttons','ساده تکمه|نوی ډیزاین تکمه|نوی ډیزاین همرنګه|اوسپنی تکمه|همرنګه اوسپنی|ټک بټن|همرنګه ټک بټن|تار دکمه'),
('trouser_pocket','جیب تنبان است'),
('design','سنګل جمکدار|دبل جمګدار|دری پل جمک دار|چوکه سلایی|زنځیری سلایی|عکس مطابق دیزاین|A1 دیزاین|A2 دیزاین|A3 دیزاین|A4 دیزاین|A5 دیزاین|A6 دیزاین|A7 دیزاین|A8 دیزاین|A9 دیزاین|A10 دیزاین|A11 دیزاین|A12 دیزاین|A13 دیزاین|A14 دیزاین|A15 دیزاین|A16 دیزاین|A17 دیزاین|A19 دیزاین|ډبل سلایی|ډبل سلایی چمک|ډبل چمګ ټک ټک|چمکتار|سنګل چمکتار ټوکه ځنځیری'),
('neckline','هفت غاره|کول غاره|بین دار غاره|بین دار دامن کول'),
('shoulder_shape','شانه نیمه دون|شانه دون|شانه فول دون|شانه نیمه دون کوپ|شانه دون کوپ|شانه فول دون کوپ|نیمه ډون'),
('placket','عام پټی')
)
update public.design_categories c set options=coalesce(c.options,'[]'::jsonb) || coalesce((
  select jsonb_agg(jsonb_build_object('id',c.key || '_preset_' || ord,'nameEn',name,'nameFa',name,'namePs',name) order by ord)
  from unnest(string_to_array(catalog.names,'|')) with ordinality as styles(name,ord)
  where not exists (select 1 from jsonb_array_elements(c.options) o where o->>'namePs'=name or o->>'id'=c.key || '_preset_' || ord)
),'[]'::jsonb)
from catalog where c.key=c.garment_category || '_' || catalog.suffix and c.garment_category in ('perahan_tunban','wescott','tshirt');

insert into public.design_categories(id,key,garment_category,title_en,title_fa,title_ps,sort_order,allow_custom_input,options) values
('perahan_tunban_sleeve_size','perahan_tunban_sleeve_size','perahan_tunban','Sleeve / cuff size','اندازه کف آستین','د کف اندازه',3,true,'[]'::jsonb),
('perahan_tunban_style_note','perahan_tunban_style_note','perahan_tunban','Garment style notes','یادداشت مدل','د ډیزاین یادښت',12,true,'[]'::jsonb),
('tshirt_sleeve_size','tshirt_sleeve_size','tshirt','Sleeve / cuff size','اندازه کف آستین','د کف اندازه',3,true,'[]'::jsonb),
('wescott_style_note','wescott_style_note','wescott','Garment style notes','یادداشت مدل','د ډیزاین یادښت',3,true,'[]'::jsonb),
('suit_style_note','suit_style_note','suit','Garment style notes','یادداشت مدل','د ډیزاین یادښت',1,true,'[]'::jsonb)
on conflict do nothing;

update public.design_categories c set sort_order=v.pos from (values
('perahan_tunban_collar_style',1),
('perahan_tunban_cuff_style',2),
('perahan_tunban_sleeve_size',3),
('perahan_tunban_hem_style',4),
('perahan_tunban_front_pocket',5),
('perahan_tunban_side_pockets',6),
('perahan_tunban_design',7),
('perahan_tunban_trouser_fit',8),
('perahan_tunban_buttons',9),
('perahan_tunban_trouser_pocket',10),
('perahan_tunban_placket',11),
('perahan_tunban_style_note',12),
('tshirt_collar_style',1),
('tshirt_cuff_style',2),
('tshirt_sleeve_size',3),
('tshirt_hem_style',4),
('tshirt_front_pocket',5),
('tshirt_design',6),
('tshirt_buttons',7),
('tshirt_placket',8),
('wescott_neckline',1),
('wescott_shoulder_shape',2),
('wescott_style_note',3),
('suit_style_note',1)) as v(key,pos) where c.key=v.key;

with choices(suffix,names) as (values
('collar_style','["کالر","کالر 2","کالر 2.25","کالر 2.5","پوربن","نیمه بن","هندی غاړه","هندی شاته بن","سینه پر","سینه پر شاته بن","عربی غاړه","عربی شاته بن","مکمل عربی","مکمل عربی شاته بن","نیمه بن چورس","سینه پر عربی","قاسمی","قاسمی شاته بن","پوره بن","قاسمی غاره","هندی غاره","عربی غاره","کالر 2 انچه","کالر 1.5 انچه","کالر2.25"]'::jsonb),
('trouser_pocket','["جیب تنبان است"]'::jsonb),
('neckline','["هفت غاره","کول غاره","بین دار غاره","بین دار دامن کول"]'::jsonb),
('shoulder_shape','["شانه نیمه دون","شانه دون","شانه فول دون","شانه نیمه دون کوپ","شانه دون کوپ","شانه فول دون کوپ","نیمه ډون"]'::jsonb),
('front_pocket','["جیب روی است","جیب روی نسیت"]'::jsonb),
('trouser_fit','["نارمل","نارمل 22","نارمل 23","ازاده 24","25 ازاده","دری درزه 24","دری درزه 25","نیمه ګیبی","ګیبی 4.5","ګیبی 5","6 ګیبی","پوره ګیبی","تکیه مطابق ګیبی","فیت","پتلونی","44","50","60","65","70","80","6.5 متر ګیبی"]'::jsonb),
('cuff_style','["کول کف","کول کف پلیټدار","چورس کف","چورس کف پلیټدار","بندک دار","نیمه انچ قات","0.75 قات","دری انچ قات","څلور انچ قات","5 انچ قات","6 انچ قات","ډبل کف","میژدار","کت کف","ګول کف سټد کاج","چورس کف ستد کاج","ګلدوزی","1 اینچ قات","ګول کف","گول کف","کول کف پلیتدار","پنځ انچ قات","شپژ انچ قات","0.75 انچ قات","یو انچ قات","دبل کف","ستد کاج"]'::jsonb),
('design','["سنګل جمکدار","دبل جمګدار","دری پل جمک دار","چوکه سلایی","زنځیری سلایی","عکس مطابق دیزاین","A1 دیزاین","A2 دیزاین","A3 دیزاین","A4 دیزاین","A5 دیزاین","A6 دیزاین","A7 دیزاین","A8 دیزاین","A9 دیزاین","A10 دیزاین","A11 دیزاین","A12 دیزاین","A13 دیزاین","A14 دیزاین","A15 دیزاین","A16 دیزاین","A17 دیزاین","A19 دیزاین","ډبل سلایی","ډبل سلایی چمک","ډبل چمګ ټک ټک","چمکتار","سنګل چمکتار ټوکه ځنځیری"]'::jsonb),
('buttons','["ساده تکمه","نوی ډیزاین تکمه","نوی ډیزاین همرنګه","اوسپنی تکمه","همرنګه اوسپنی","ټک بټن","همرنګه ټک بټن","تار دکمه","اوسپنی همرنګ","نوی ډیزاین","ساده همرنګ","پوش تکمه","تار والا دکمه","ټکدار دکمه"]'::jsonb),
('hem_style','["کول دامن","چورس دامن","چورس تریزدار","چورس دبل تریزدار","چورس تریزدار دوه","چورس دبل تریز دوه","چورس دامن دری انچ قات","گول","چهارکنج","ګول لمن"]'::jsonb),
('placket','["عام پتی","1. 14","1. 14.5","1. 15","1. 15.5","1. 16","1. 16.5","1. 17","1. 17.5","0.90. 14","0.90. 14.5","0.90. 15","0.90. 15.5","0.90. 16","0.90. 16.5","0.90. 17","0.90. 17.5","0.80. 14","0.80. 14.5","0.80. 15","0.80. 15.5","0.80. 16","0.80. 16.5","0.80. 17","0.80. 17.5","0.75. 14","0.75. 14.5","0.75. 15","0.75. 15.5","0.75. 16","0.75. 16.5","0.75. 17","qwe","90.13","80.12.5","80.12","80.11.5","گم پتی","یو خط د پاسه 15","دوه خطه د پاسه 15"]'::jsonb),
('side_pockets','["دوه بغل جیب","یو جیب بغل","یو بغل جیب"]'::jsonb)
)
update public.design_categories c set options=coalesce(c.options,'[]'::jsonb) || coalesce((
  select jsonb_agg(jsonb_build_object('id',c.key || '_' || md5(name),'nameEn',name,'nameFa',name,'namePs',name) order by position)
  from jsonb_array_elements_text(choices.names) with ordinality as preset(name,position)
  where not exists (select 1 from jsonb_array_elements(c.options) opt where opt->>'namePs'=name or opt->>'id'=c.key || '_' || md5(name))
),'[]'::jsonb)
from choices where c.key=c.garment_category || '_' || choices.suffix
and c.garment_category in ('perahan_tunban','wescott','tshirt');
insert into public.customers(id,name,total_orders_count,total_spent,total_balance)
values ('demo-family-99226','Azizi Family (Demo)',1,2700,1700) on conflict(id) do nothing;
insert into public.orders(id,order_number,customer_id,customer_name,garment_type,quantity,items,total_amount,paid_amount,balance_amount,payment_status,status,is_customer_fabric,order_date,delivery_date) values (
'demo-family-order-99226',
'99226',
'demo-family-99226',
'Azizi Family (Demo)',
'Kamiz and tunban + Kamiz and tunban + Waistcoat',
3,
'[{"id":"family-99226-1","garmentType":"Kamiz and tunban","wearer":"Sami","quantity":1,"pricePerUnit":900,"totalPrice":900,"measurements":{"perahan_tunban_length":29,"perahan_tunban_shoulder":13,"perahan_tunban_sleeve":18,"perahan_tunban_collar":12,"perahan_tunban_chest":29,"perahan_tunban_side":15,"perahan_tunban_waist":27,"perahan_tunban_hem":19,"perahan_tunban_trouser":30,"perahan_tunban_ankle":6},"designSelections":{"perahan_tunban_collar_style":"Plain collar"},"specialInstructions":"Soft collar"},{"id":"family-99226-2","garmentType":"Kamiz and tunban","wearer":"Omar","quantity":1,"pricePerUnit":1100,"totalPrice":1100,"measurements":{"perahan_tunban_length":34,"perahan_tunban_shoulder":15,"perahan_tunban_sleeve":21,"perahan_tunban_collar":14,"perahan_tunban_chest":34,"perahan_tunban_side":18,"perahan_tunban_waist":31,"perahan_tunban_hem":22,"perahan_tunban_trouser":35,"perahan_tunban_ankle":7},"designSelections":{"perahan_tunban_collar_style":"Band collar"},"specialInstructions":"One front pocket"},{"id":"family-99226-3","garmentType":"Waistcoat","wearer":"Omar","quantity":1,"pricePerUnit":700,"totalPrice":700,"measurements":{"wescott_length":21,"wescott_shoulder":15,"wescott_collar":14,"wescott_chest":34,"wescott_waist":31,"wescott_hip":35},"designSelections":{"wescott_neckline":"V-neck"},"specialInstructions":"Straight shoulders"}]'::jsonb,
2700,
1000,
1700,
'partial',
'pending',
true,
'2026-12-22',
'2026-12-28'
) on conflict(id) do nothing;
-- A sale ID identifies one checkout, including retries after a lost response.
alter table public.orders add column if not exists refunds jsonb not null default '[]'::jsonb;
-- Business Accounts uses the same dated payment history as Customer Delivery.
alter table public.orders add column if not exists delivery_payments jsonb not null default '[]'::jsonb;
alter table public.product_sales add column if not exists delivery_payments jsonb not null default '[]'::jsonb;
alter table public.product_sales add column if not exists refunds jsonb not null default '[]'::jsonb;

-- Retail returns. Safe to rerun after the existing sales migration.
alter table public.product_sales add column if not exists item_returns jsonb not null default '[]'::jsonb;

-- Shared fabric inventory, per-item restocks and retail returns
alter table public.product_sales add column if not exists fabric_id text references public.fabrics(id) on delete restrict;
do $$ begin
 if exists(select from information_schema.columns where table_schema='public' and table_name='product_sales' and column_name='quantity' and data_type='integer') then
   alter table public.product_sales alter column quantity type numeric using quantity::numeric;
 end if;
end $$;
alter table public.fabrics add column if not exists restocks jsonb not null default '[]';
alter table public.products add column if not exists restocks jsonb not null default '[]';
create or replace function public.restock_inventory(p_kind text,p_id text,p_request uuid,p_qty numeric,p_cost numeric,p_note text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare entry jsonb; result jsonb;
begin
 if p_request is null or p_qty is null or p_qty<=0 or round(p_qty,2)<>p_qty or p_cost is null or p_cost<0 or round(p_cost,2)<>p_cost then raise exception 'Invalid restock'; end if;
 entry:=jsonb_build_object('id',p_request,'quantity',p_qty,'unitCost',p_cost,'note',left(p_note,250),'date',now(),'staff',auth.uid());
 if p_kind='fabric' then
   update public.fabrics set stock_meters=stock_meters+p_qty,price_per_meter=p_cost,updated_at=now(),restocks=restocks||jsonb_build_array(entry)
   where id=p_id and not restocks @> jsonb_build_array(jsonb_build_object('id',p_request));
   select to_jsonb(f) into strict result from public.fabrics f where id=p_id;
 elsif p_kind='product' and trunc(p_qty)=p_qty then
   update public.products set stock_quantity=stock_quantity+p_qty::integer,purchase_price=p_cost,updated_at=now(),restocks=restocks||jsonb_build_array(entry)
   where id=p_id and not restocks @> jsonb_build_array(jsonb_build_object('id',p_request));
   select to_jsonb(p) into strict result from public.products p where id=p_id;
 else raise exception 'Invalid item or quantity'; end if;
 if not (result->'restocks' @> jsonb_build_array(entry-'date')) then raise exception 'Restock was not confirmed'; end if;
 return result;
end $$;
revoke all on function public.restock_inventory(text,text,uuid,numeric,numeric,text) from public,anon;
grant execute on function public.restock_inventory(text,text,uuid,numeric,numeric,text) to authenticated;

-- Legacy orders did not consume inventory. Track actual deductions only.
alter table public.orders add column if not exists allocated_meters numeric not null default 0;
-- Set the reservation before writing. Move stock only AFTER the write wins,
-- so an INSERT ... ON CONFLICT retry cannot consume a second length.
create or replace function public.set_order_allocation() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.fabric_id,old.fabric_meters,old.is_customer_fabric) is not distinct from (new.fabric_id,new.fabric_meters,new.is_customer_fabric) then
   new.allocated_meters:=old.allocated_meters;
 elsif not new.is_customer_fabric and new.fabric_id is not null then
   if new.fabric_meters<=0 or round(new.fabric_meters,2)<>new.fabric_meters then raise exception 'Enter fabric metres'; end if;
   new.allocated_meters:=new.fabric_meters;
 else
   new.allocated_meters:=0;
 end if;
 return new;
end $$;
revoke all on function public.set_order_allocation() from public,anon;
drop trigger if exists set_order_allocation on public.orders;
create trigger set_order_allocation before insert or update on public.orders for each row execute function public.set_order_allocation();

create or replace function public.allocate_order_fabric() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.fabric_id,old.allocated_meters) is not distinct from (new.fabric_id,new.allocated_meters) then return null; end if;
 if tg_op<>'INSERT' and old.allocated_meters>0 then
   update public.fabrics set stock_meters=stock_meters+old.allocated_meters,updated_at=now() where id=old.fabric_id;
   if not found then raise exception 'Cannot restore assigned fabric'; end if;
 end if;
 if tg_op<>'DELETE' and new.allocated_meters>0 then
   update public.fabrics set stock_meters=stock_meters-new.allocated_meters, updated_at=now()
     where id=new.fabric_id and stock_meters>=new.allocated_meters;
   if not found then raise exception using errcode='PST01',message='Not enough fabric in stock'; end if;
 end if;
 return null;
end $$;
revoke all on function public.allocate_order_fabric() from public,anon;
drop trigger if exists order_fabric_stock on public.orders;
create trigger order_fabric_stock after insert or update or delete on public.orders for each row execute function public.allocate_order_fabric();

create or replace function public.record_retail_sale(p_sale jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  request public.product_sales := jsonb_populate_record(null::public.product_sales, p_sale);
  sale public.product_sales;
  product public.products;
  cloth public.fabrics;
  buyer public.customers;
  digits text := regexp_replace(coalesce(request.customer_phone,''), '[^0-9]', '', 'g');
begin
  if nullif(trim(request.id),'') is null then raise exception 'Missing checkout ID'; end if;
  perform pg_advisory_xact_lock(hashtextextended(request.id, 0));
  select * into sale from public.product_sales where id=request.id;
  if found then
    if (sale.fabric_id,sale.product_id,sale.quantity,sale.selling_price,sale.paid_amount,sale.sale_date)
       is distinct from (request.fabric_id,request.product_id,request.quantity,request.selling_price,request.paid_amount,request.sale_date) then
      raise exception 'This checkout ID is already in use for a different sale';
    end if;
    select * into product from public.products where id=sale.product_id;
    select * into cloth from public.fabrics where id=sale.fabric_id;
    select * into buyer from public.customers where id=sale.customer_id;
  else
    if request.quantity is null or request.quantity <= 0 or round(request.quantity,2)<>request.quantity
       or (request.fabric_id is null)=(request.product_id is null)
       or (request.fabric_id is null and trunc(request.quantity)<>request.quantity)
       or round(request.selling_price,2)<>request.selling_price or round(request.paid_amount,2)<>request.paid_amount or request.selling_price is null or request.selling_price <= 0
       or request.paid_amount is null or request.paid_amount < 0 or request.paid_amount > round(request.quantity*request.selling_price,2) then
      raise exception 'Invalid quantity, selling price or payment';
    end if;
    if request.fabric_id is not null then
      update public.fabrics set stock_meters=stock_meters-request.quantity,updated_at=now()
       where id=request.fabric_id and stock_meters>=request.quantity returning * into cloth;
      if not found then raise exception using errcode='PST01',message='Not enough fabric'; end if;
      product.name:=concat_ws(' · ',cloth.name,cloth.code,cloth.color);
      product.category:='Fabric';
      product.purchase_price:=cloth.price_per_meter;
    else
    update public.products set stock_quantity=stock_quantity-request.quantity, updated_at=now()
    where id=request.product_id and stock_quantity>=request.quantity returning * into product;
    if not found then raise exception using errcode='PST01', message='Not enough stock. This item may have just been sold. Your sale was not saved.'; end if;
    end if;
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
    if request.paid_amount < round(request.quantity*request.selling_price,2) and buyer.id is null then
      raise exception 'A customer is required for an outstanding balance';
    end if;
    insert into public.product_sales(id,fabric_id,product_id,product_name,category,quantity,purchase_price,selling_price,total_amount,paid_amount,balance_amount,payment_status,profit,customer_id,customer_name,customer_phone,sale_date,payment_method,notes)
    values(request.id,request.fabric_id,product.id,product.name,product.category,request.quantity,product.purchase_price,request.selling_price,round(request.quantity*request.selling_price,2),
      request.paid_amount,round(request.quantity*request.selling_price,2)-request.paid_amount,
      case when request.paid_amount=round(request.quantity*request.selling_price,2) then 'paid' when request.paid_amount=0 then 'unpaid' else 'partial' end,
      round(request.quantity*request.selling_price,2)-round(request.quantity*product.purchase_price,2),buyer.id,buyer.name,buyer.phone,request.sale_date,request.payment_method,request.notes)
    returning * into sale;
  end if;
  return jsonb_build_object('sale',to_jsonb(sale),'product',to_jsonb(product),'customer',to_jsonb(buyer));
end;
$$;
revoke all on function public.record_retail_sale(jsonb) from public, anon;
grant execute on function public.record_retail_sale(jsonb) to authenticated;

drop function if exists public.return_retail_item(text,uuid,integer,text,boolean,integer,numeric,numeric);
create or replace function public.return_retail_item(
 p_sale_id text, p_request_id uuid, p_quantity numeric, p_reason text, p_restock boolean,
 p_expected_quantity numeric, p_expected_paid numeric, p_expected_total numeric
) returns jsonb language plpgsql security invoker set search_path = '' as $return$
declare
 s public.product_sales;
 product public.products;
 cloth public.fabrics;
 entry jsonb;
 credit numeric;
 cash numeric;
 net numeric;
 paid numeric;
begin
 select * into strict s from public.product_sales where id=p_sale_id for update;
 select * into cloth from public.fabrics where id=s.fabric_id;
 select value into entry from jsonb_array_elements(s.item_returns) where value->>'id'=p_request_id::text;
 if found then
   if (entry->>'quantity')::numeric is distinct from p_quantity or (entry->>'restock')::boolean is distinct from p_restock
      or entry->>'reason' is distinct from btrim(p_reason) then raise exception 'Return ID already used'; end if;
   select * into product from public.products where id=s.product_id;
   return jsonb_build_object('sale',s,'fabric',cloth,'product',product,'result','retry');
 end if;
 if (s.quantity,s.paid_amount,s.total_amount) is distinct from (p_expected_quantity,p_expected_paid,p_expected_total) then
   select * into product from public.products where id=s.product_id;
   return jsonb_build_object('sale',s,'fabric',cloth,'product',product,'result','conflict');
 end if;
 if p_request_id is null or p_quantity is null or p_quantity<=0 or p_restock is not true or round(p_quantity,2)<>p_quantity or (s.fabric_id is null and trunc(p_quantity)<>p_quantity) or p_quantity>s.quantity or p_restock is null
   or coalesce(length(btrim(p_reason)),0) not between 1 and 250
   or s.selling_price<=0 or s.paid_amount not between 0 and s.total_amount
   or s.total_amount<>round(s.quantity*s.selling_price,2) or round(s.selling_price,2)<>s.selling_price then
   raise exception using errcode='PST02',message='Invalid return or inconsistent sale totals';
 end if;
 credit:=s.total_amount-round((s.quantity-p_quantity)*s.selling_price,2);
 net:=s.total_amount-credit;
 paid:=least(net,s.paid_amount);
 cash:=s.paid_amount-paid;
 if s.fabric_id is not null then
   update public.fabrics set stock_meters=stock_meters+p_quantity,updated_at=now() where id=s.fabric_id returning * into strict cloth;
 elsif p_restock then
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
   profit=net-round(purchase_price*(quantity-p_quantity),2),
   item_returns=item_returns||jsonb_build_array(entry)
 where id=s.id returning * into strict s;
 return jsonb_build_object('sale',s,'fabric',cloth,'product',product,'result','saved');
end;
$return$;
revoke all on function public.return_retail_item(text,uuid,numeric,text,boolean,numeric,numeric,numeric) from public,anon;
grant execute on function public.return_retail_item(text,uuid,numeric,text,boolean,numeric,numeric,numeric) to authenticated;

-- One immutable drawer count per shop day. Run once for existing installations.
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
notify pgrst, 'reload schema';
commit;
