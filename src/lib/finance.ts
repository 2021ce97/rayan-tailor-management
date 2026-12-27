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

// Reverse refund edits on the order date, then post each adjustment on its own date.
// The cumulative paid amount already includes delivery payments. Move each to its receipt date.
export function statementFinances(orders: readonly Order[], sales: readonly ProductSale[],
  expenses: readonly Expense[], includes: (date?: string) => boolean) {
  const tailoring = orders.filter(o => includes(o.orderDate || o.createdAt));
  const retail = sales.filter(s => includes(s.saleDate));
  const totals = shopFinances(tailoring, retail, expenses.filter(e => includes(e.date || e.createdAt)));
  const cents = (n: number) => Math.round(n * 100);
  let billed = cents(totals.tailorBilled), collected = cents(totals.tailorCollected);
  let refunded = 0, count = 0, legacy = false;
  for (const order of orders) {
    const original = Number(includes(order.orderDate || order.createdAt));
    for (const payment of order.deliveryPayments ?? []) {
      const posted = Number(includes(payment.paidAt));
      collected += (posted - original) * cents(payment.amount);
    }
    for (const r of order.refunds ?? []) {
      const posted = Number(includes(r.refundedAt));
      const delta = original - posted;
      if (posted) {
        refunded += cents(r.amount);
        count++;
      }
      collected += delta * cents(r.amount);
      if (r.totalBefore != null) billed += delta * (cents(r.totalBefore) - cents(r.totalAfter));
      else if (delta) legacy = true;
    }
  }
  const revenue = billed + cents(totals.retailRevenue);
  const paid = collected + cents(totals.retailCollected);
  return {
    tailoringCount: tailoring.length, retailCount: retail.length,
    tailorBilled: billed / 100, tailorCollected: collected / 100, tailorBalance: (billed - collected) / 100,
    retailRevenue: totals.retailRevenue, retailCollected: totals.retailCollected,
    totalShopBilled: revenue / 100, totalShopCollected: paid / 100, totalShopBalance: (revenue - paid) / 100,
    totalShopExpenses: totals.totalShopExpenses, totalShopNetCash: (paid - cents(totals.totalShopExpenses)) / 100,
    refunded: refunded / 100, refundCount: count, legacy
  };
}
