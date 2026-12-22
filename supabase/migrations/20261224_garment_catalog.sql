begin;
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
commit;
