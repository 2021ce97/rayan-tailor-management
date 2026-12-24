begin;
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
commit;
