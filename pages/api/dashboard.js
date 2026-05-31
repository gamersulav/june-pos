import { getDb } from '../../lib/db';
import { getSession } from '../../lib/auth';

const NPT = ['+5 hours', '+45 minutes'];
const nptDate = `date('now', '${NPT[0]}', '${NPT[1]}')`;
const nptMonth = `strftime('%Y-%m', 'now', '${NPT[0]}', '${NPT[1]}')`;

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();
  const today = new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);
  const thisMonth = today.slice(0, 7);

  const raw = await db.batch([
    // 0: today sales
    { sql: `SELECT COALESCE(SUM(total),0) as rev, COUNT(*) as orders FROM sales WHERE date=?`, args: [today] },
    // 1: today COGS
    { sql: `SELECT COALESCE(SUM(si.cost_price*si.quantity),0) as cogs FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE s.date=?`, args: [today] },
    // 2: today expenses
    { sql: `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE date=?`, args: [today] },
    // 3: today cash sales
    { sql: `SELECT COALESCE(SUM(total),0) as cash FROM sales WHERE date=? AND payment_method='cash'`, args: [today] },
    // 4: today cash expenses
    { sql: `SELECT COALESCE(SUM(amount),0) as cash FROM expenses WHERE date=? AND payment_method='cash'`, args: [today] },
    // 5: today closing record
    { sql: `SELECT opening_cash FROM daily_closing WHERE date=?`, args: [today] },
    // 6: supplier payables
    { sql: `SELECT COALESCE(SUM(outstanding_balance),0) as total FROM suppliers`, args: [] },
    // 7: low stock count
    { sql: `SELECT COUNT(*) as n FROM inventory_items WHERE current_stock <= reorder_level AND current_stock >= 0`, args: [] },
    // 8: this month sales
    { sql: `SELECT COALESCE(SUM(total),0) as rev, COUNT(*) as orders FROM sales WHERE strftime('%Y-%m',date)=?`, args: [thisMonth] },
    // 9: this month COGS
    { sql: `SELECT COALESCE(SUM(si.cost_price*si.quantity),0) as cogs FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE strftime('%Y-%m',s.date)=?`, args: [thisMonth] },
    // 10: this month expenses
    { sql: `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE strftime('%Y-%m',date)=?`, args: [thisMonth] },
    // 11: this month food expenses
    { sql: `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE strftime('%Y-%m',date)=? AND category='variable'`, args: [thisMonth] },
    // 12: this month labor cost (employee payments)
    { sql: `SELECT COALESCE(SUM(amount),0) as total FROM employee_payments WHERE strftime('%Y-%m',date)=? AND type IN ('salary','bonus')`, args: [thisMonth] },
    // 13: last 7 days revenue
    { sql: `SELECT date, COALESCE(SUM(total),0) as rev FROM sales WHERE date >= date('now','+5 hours','+45 minutes','-6 days') GROUP BY date ORDER BY date`, args: [] },
    // 14: last 7 days expenses
    { sql: `SELECT date, COALESCE(SUM(amount),0) as total FROM expenses WHERE date >= date('now','+5 hours','+45 minutes','-6 days') GROUP BY date ORDER BY date`, args: [] },
    // 15: last 7 days COGS
    { sql: `SELECT s.date, COALESCE(SUM(si.cost_price*si.quantity),0) as cogs FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE s.date >= date('now','+5 hours','+45 minutes','-6 days') GROUP BY s.date ORDER BY s.date`, args: [] },
    // 16: sales by channel today
    { sql: `SELECT channel, COALESCE(SUM(total),0) as rev FROM sales WHERE date=? GROUP BY channel`, args: [today] },
    // 17: sales by payment today
    { sql: `SELECT payment_method, COALESCE(SUM(total),0) as rev FROM sales WHERE date=? GROUP BY payment_method`, args: [today] },
  ], 'read');

  const one = (rows) => rows?.[0] ?? {};

  const todaySales    = one(raw[0]);
  const todayCogs     = one(raw[1]);
  const todayExp      = one(raw[2]);
  const todayCash     = one(raw[3]);
  const todayCashExp  = one(raw[4]);
  const closing       = one(raw[5]);
  const todayGross    = Number(todaySales.rev) - Number(todayCogs.cogs);
  const todayNet      = todayGross - Number(todayExp.total);
  const openCash      = Number(closing.opening_cash || 0);
  const cashInHand    = openCash + Number(todayCash.cash) - Number(todayCashExp.cash);

  const monthSales    = one(raw[8]);
  const monthCogs     = one(raw[9]);
  const monthExp      = one(raw[10]);
  const monthFood     = one(raw[11]);
  const monthLabor    = one(raw[12]);
  const monthGross    = Number(monthSales.rev) - Number(monthCogs.cogs);
  const monthNet      = monthGross - Number(monthExp.total);
  const foodCostPct   = Number(monthSales.rev) > 0
    ? ((Number(monthCogs.cogs) + Number(monthFood.total)) / Number(monthSales.rev) * 100).toFixed(1)
    : 0;
  const laborCostPct  = Number(monthSales.rev) > 0
    ? (Number(monthLabor.total) / Number(monthSales.rev) * 100).toFixed(1)
    : 0;

  // Build last-7-days array
  const revMap  = {};
  const expMap  = {};
  const cogsMap = {};
  raw[13].forEach(r => { revMap[r.date]  = Number(r.rev); });
  raw[14].forEach(r => { expMap[r.date]  = Number(r.total); });
  raw[15].forEach(r => { cogsMap[r.date] = Number(r.cogs); });

  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() + 5 * 3600000 + 45 * 60000 - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const rev  = revMap[key]  || 0;
    const exp  = expMap[key]  || 0;
    const cogs = cogsMap[key] || 0;
    week.push({ date: key, label: d.toLocaleDateString('en-US', { weekday: 'short' }), revenue: rev, expenses: exp, profit: rev - cogs - exp });
  }

  res.json({
    today: {
      revenue: Number(todaySales.rev),
      orders: Number(todaySales.orders),
      grossProfit: todayGross,
      expenses: Number(todayExp.total),
      netProfit: todayNet,
      cashInHand,
    },
    month: {
      revenue: Number(monthSales.rev),
      orders: Number(monthSales.orders),
      grossProfit: monthGross,
      expenses: Number(monthExp.total),
      netProfit: monthNet,
      foodCostPct: Number(foodCostPct),
      laborCostPct: Number(laborCostPct),
    },
    week,
    supplierPayables: Number(one(raw[6]).total),
    lowStockCount: Number(one(raw[7]).n),
    channelBreakdown: raw[16],
    paymentBreakdown: raw[17],
  });
}
