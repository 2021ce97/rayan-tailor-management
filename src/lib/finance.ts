import type { Order, ProductSale, Expense } from '../types';

export function shopFinances(orders: readonly Order[], sales: readonly ProductSale[], expenses: readonly Expense[]) {
  const sum = <T,>(rows: readonly T[], value: (row:T)=>number) => rows.reduce((total,row)=>total+(Number(value(row))||0),0);
  const tailorBilled = sum(orders,o=>o.totalAmount);
  const tailorCollected = sum(orders,o=>o.paidAmount);
  const tailorBalance = sum(orders,o=>o.balanceAmount);
  const missing = orders.filter(o=>o.materialCost == null || o.laborCost == null);
  const actual = sum(orders,o=>o.materialCost != null && o.laborCost != null ? Number(o.materialCost)+Number(o.laborCost) : 0);
  const tailoringCost = actual + Math.round(sum(missing,o=>o.totalAmount)*0.3);
  const tailorProfit = tailorBilled - tailoringCost;
  const retailRevenue = sum(sales,s=>s.totalAmount);
  const retailCollected = sum(sales,s=>s.paidAmount ?? s.totalAmount);
  const retailCost = sum(sales,s=>s.purchasePrice*s.quantity);
  const retailProfit = sum(sales,s=>s.profit);
  const totalShopExpenses = sum(expenses,e=>e.amount);
  const totalShopCollected = tailorCollected + retailCollected;
  const totalShopProfit = tailorProfit + retailProfit;
  return {tailorBilled,tailorCollected,tailorBalance,tailoringCost,estimatedOrders:missing.length,tailorProfit,
    retailRevenue,retailCollected,retailCost,retailProfit,totalShopExpenses,totalShopCollected,totalShopProfit,
    totalShopBilled:tailorBilled+retailRevenue,totalShopBalance:tailorBalance+sum(sales,s=>s.balanceAmount),
    totalShopCost:tailoringCost+retailCost,totalShopNetProfit:totalShopProfit-totalShopExpenses,
    totalShopNetCash:totalShopCollected-totalShopExpenses};
}
