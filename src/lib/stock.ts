export type StockAlert = 'out_of_stock' | 'low_stock';
export type StockFilter = StockAlert | 'in_stock' | 'all';
export function stockStatus(stock:number,limit:number):Exclude<StockFilter,'all'> {
  if(!Number.isFinite(stock)||stock<=0)return 'out_of_stock';
  return stock<=limit?'low_stock':'in_stock';
}

export function stockWarnings<T>(items:readonly T[],quantity:(item:T)=>number,limit:number){
  const groups:Record<StockAlert,T[]>={out_of_stock:[],low_stock:[]};
  for(const item of items){
    const status=stockStatus(Number(quantity(item)),limit);
    if(status!=='in_stock')groups[status].push(item);
  }
  groups.low_stock.sort((a,b)=>quantity(a)-quantity(b));
  return groups;
}
