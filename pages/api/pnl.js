import { getDb } from '../../lib/db';
import { getSession } from '../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','accountant'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const { period = 'month', date } = req.query;

  const today = new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);
  const ref = date || today;

  let dateFilter = '';
  let expFilter  = '';
  const empFilter = (col = 'date') => '';

  if (period === 'day') {
    dateFilter = `s.date='${ref}'`;
    expFilter  = `date='${ref}'`;
  } else if (period === 'week') {
    const d = new Date(ref);
    const day = d.getDay() || 7;
    const mon = new Date(d); mon.setDate(d.getDate() - day + 1);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const from = mon.toISOString().slice(0, 10);
    const to   = sun.toISOString().slice(0, 10);
    dateFilter = `s.date BETWEEN '${from}' AND '${to}'`;
    expFilter  = `date BETWEEN '${from}' AND '${to}'`;
  } else if (period === 'month') {
    const m = ref.slice(0, 7);
    dateFilter = `strftime('%Y-%m',s.date)='${m}'`;
    expFilter  = `strftime('%Y-%m',date)='${m}'`;
  } else if (period === 'year') {
    const y = ref.slice(0, 4);
    dateFilter = `strftime('%Y',s.date)='${y}'`;
    expFilter  = `strftime('%Y',date)='${y}'`;
  }

  const raw = await db.batch([
    // 0: revenue + orders
    { sql: `SELECT COALESCE(SUM(total),0) as rev, COUNT(*) as orders FROM sales s WHERE ${dateFilter}` },
    // 1: COGS
    { sql: `SELECT COALESCE(SUM(si.cost_price*si.quantity),0) as cogs FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE ${dateFilter}` },
    // 2: expenses by category
    { sql: `SELECT category, subcategory, COALESCE(SUM(amount),0) as total FROM expenses WHERE ${expFilter} GROUP BY category, subcategory ORDER BY total DESC` },
    // 3: total expenses
    { sql: `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE ${expFilter}` },
    // 4: revenue by channel
    { sql: `SELECT channel, COALESCE(SUM(total),0) as rev, COUNT(*) as orders FROM sales s WHERE ${dateFilter} GROUP BY channel` },
    // 5: revenue by payment
    { sql: `SELECT payment_method, COALESCE(SUM(total),0) as rev FROM sales s WHERE ${dateFilter} GROUP BY payment_method` },
  ], 'read');

  const one = (rows) => rows?.[0] ?? {};
  const revenue    = Number(one(raw[0]).rev);
  const orders     = Number(one(raw[0]).orders);
  const cogs       = Number(one(raw[1]).cogs);
  const grossProfit= revenue - cogs;
  const grossMargin= revenue > 0 ? (grossProfit / revenue * 100).toFixed(1) : 0;
  const totalExp   = Number(one(raw[3]).total);
  const netProfit  = grossProfit - totalExp;
  const netMargin  = revenue > 0 ? (netProfit / revenue * 100).toFixed(1) : 0;

  res.json({
    period, ref,
    revenue, orders, cogs, grossProfit, grossMargin: Number(grossMargin),
    expenses: { total: totalExp, breakdown: raw[2] },
    netProfit, netMargin: Number(netMargin),
    channelBreakdown: raw[4],
    paymentBreakdown: raw[5],
  });
}
