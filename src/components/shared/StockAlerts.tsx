import {BellRing,ChevronRight} from 'lucide-react';
import type {Fabric,Product,Language} from '../../types';
import {translations} from '../../translations/i18n';
import {storageService} from '../../services/storage';
import {stockWarnings,type StockAlert,type StockFilter} from '../../lib/stock';
import './StockAlerts.css';

type Props={
  language:Language;
  fabrics?:Fabric[];
  products?:Product[];
  active?:StockFilter;
  onSelect:(page:'products'|'fabrics',filter:StockFilter)=>void;
};

export default function StockAlerts({language,fabrics,products,active,onSelect}:Props){
  const t=translations[language];
  const l=(en:string,fa:string,ps:string)=>language==='en'?en:language==='fa'?fa:ps;
  const {fabricLowStockThreshold,productLowStockThreshold}=storageService.getUiPreferences();
  const groups=[
    {page:'fabrics' as const, label:t.fabrics,limit:fabricLowStockThreshold,unit:t.meters,
      data:stockWarnings(fabrics??[],f=>f.stockMeters,fabricLowStockThreshold)},
    {page:'products' as const,label:t.products,limit:productLowStockThreshold,unit:l('units','عدد','دانې'),
      data:stockWarnings(products??[],p=>p.stockQuantity,productLowStockThreshold)}
  ];
  const entries=(['out_of_stock','low_stock'] as const).flatMap(status=>groups.map(group=>({...group,status,items:group.data[status]})))
    .filter(group=>group.items.length>0 || (group.status===active && (group.page==='fabrics'?!!fabrics:!!products)));
  const title=l('Stock alerts','هشدار موجودی','د موجودۍ خبرتیاوې');
  if(!entries.length)return null;
  const choose=(page:'products'|'fabrics',status:StockAlert)=>onSelect(page,active===status?'all':status);
  return <section className="stock-notice" aria-label={title}>
    <strong aria-live="polite"><BellRing size={16}/>{title} · {entries.reduce((n,g)=>n+g.items.length,0)}</strong>
    <div>{entries.map(({items,page,status,label,limit,unit})=>{
      const first=items[0];
      return <button type="button" key={page+status} data-level={status} aria-pressed={active?active===status:undefined} onClick={()=>choose(page,status)}>
        <span><b>{!active && label+' · '}{status==='low_stock'?t.lowStock:t.outOfStock} ({items.length})</b>
          {first && <small><bdi>{first.name}</bdi> · <bdi>{'stockMeters' in first?first.stockMeters:first.stockQuantity} {unit}</bdi>
          {status==='low_stock' && <> · {l('Limit','حد','حد')} <bdi>{limit} {unit}</bdi></>}</small>}
        </span>
        {active===status?<span>×</span>:<ChevronRight size={17} className="rtl:rotate-180"/>}
      </button>
    })}</div>
  </section>;
}
