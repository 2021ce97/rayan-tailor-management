begin;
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
commit;
