import { getDb } from '../../lib/db';
import { getSession } from '../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','accountant'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const { year } = req.query;
  const y = year || new Date(Date.now() + 5 * 3600000 + 45 * 60000).getFullYear().toString();

  const raw = await db.batch([
    // 0: best selling by quantity
    { sql: `SELECT si.item_name, COALESCE(SUM(si.quantity),0) as qty, COALESCE(SUM(si.total),0) as rev, COALESCE(SUM(si.cost_price*si.quantity),0) as cogs FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE strftime('%Y',s.date)=? GROUP BY si.item_name ORDER BY qty DESC LIMIT 10`, args: [y] },
    // 1: best by revenue
    { sql: `SELECT si.item_name, COALESCE(SUM(si.quantity),0) as qty, COALESCE(SUM(si.total),0) as rev, COALESCE(SUM(si.cost_price*si.quantity),0) as cogs FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE strftime('%Y',s.date)=? GROUP BY si.item_name ORDER BY rev DESC LIMIT 10`, args: [y] },
    // 2: by channel
    { sql: `SELECT channel, COALESCE(SUM(total),0) as rev, COUNT(*) as orders FROM sales WHERE strftime('%Y',date)=? GROUP BY channel`, args: [y] },
    // 3: by payment method
    { sql: `SELECT payment_method, COALESCE(SUM(total),0) as rev, COUNT(*) as orders FROM sales WHERE strftime('%Y',date)=? GROUP BY payment_method`, args: [y] },
    // 4: monthly revenue + profit
    { sql: `SELECT strftime('%m',s.date) as month, COALESCE(SUM(s.total),0) as rev, COALESCE(SUM(si.cost_price*si.quantity),0) as cogs FROM sales s LEFT JOIN sale_items si ON si.sale_id=s.id WHERE strftime('%Y',s.date)=? GROUP BY month ORDER BY month`, args: [y] },
    // 5: monthly expenses
    { sql: `SELECT strftime('%m',date) as month, COALESCE(SUM(amount),0) as total FROM expenses WHERE strftime('%Y',date)=? GROUP BY month`, args: [y] },
    // 6: top margin items
    { sql: `SELECT si.item_name, COALESCE(SUM(si.total),0) as rev, COALESCE(SUM(si.cost_price*si.quantity),0) as cogs, COALESCE(SUM(si.quantity),0) as qty FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE strftime('%Y',s.date)=? GROUP BY si.item_name HAVING rev>0 ORDER BY (rev-cogs)/rev DESC LIMIT 10`, args: [y] },
    // 7: wastage this year
    { sql: `SELECT item_name, COALESCE(SUM(quantity),0) as qty FROM wastage_log WHERE strftime('%Y',date)=? GROUP BY item_name ORDER BY qty DESC LIMIT 10`, args: [y] },
  ], 'read');

  // Build 12-month arrays
  const revMap = {}, expMap = {};
  raw[4].forEach(r => { revMap[Number(r.month)] = { rev: Number(r.rev), cogs: Number(r.cogs) }; });
  raw[5].forEach(r => { expMap[Number(r.month)] = Number(r.total); });

  const monthly = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const rev  = revMap[m]?.rev  || 0;
    const cogs = revMap[m]?.cogs || 0;
    const exp  = expMap[m] || 0;
    return { month: m, revenue: rev, cogs, expenses: exp, profit: rev - cogs - exp };
  });

  const bestByMargin = raw[6].map(r => ({
    name: r.item_name, qty: Number(r.qty), revenue: Number(r.rev), cogs: Number(r.cogs),
    profit: Number(r.rev) - Number(r.cogs),
    margin: Number(r.rev) > 0 ? ((Number(r.rev)-Number(r.cogs))/Number(r.rev)*100).toFixed(1) : 0,
  }));

  res.json({
    year: y,
    bestByQty: raw[0].map(r => ({ name: r.item_name, qty: Number(r.qty), revenue: Number(r.rev) })),
    bestByRevenue: raw[1].map(r => ({ name: r.item_name, qty: Number(r.qty), revenue: Number(r.rev) })),
    byChannel: raw[2],
    byPayment: raw[3],
    monthly,
    bestByMargin,
    wastage: raw[7],
  });
}
