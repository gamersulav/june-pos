import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const today = new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);
  const date = req.query.date || today;

  if (req.method === 'GET') {
    const existing = await db.queryOne('SELECT * FROM daily_closing WHERE date=?', [date]);

    const [cashSalesRow] = await db.batch([
      { sql: `SELECT COALESCE(SUM(total),0) as total FROM sales WHERE date=? AND payment_method='cash'`, args: [date] },
    ]);
    const cashExpRow = await db.queryOne(
      `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE date=? AND payment_method='cash'`, [date]
    );
    const totalSalesRow = await db.queryOne(`SELECT COALESCE(SUM(total),0) as rev, COUNT(*) as orders FROM sales WHERE date=?`, [date]);
    const totalExpRow   = await db.queryOne(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE date=?`, [date]);

    return res.json({
      existing,
      date,
      cashSales:    Number(cashSalesRow?.[0]?.total || 0),
      cashExpenses: Number(cashExpRow?.total || 0),
      totalRevenue: Number(totalSalesRow?.rev || 0),
      totalOrders:  Number(totalSalesRow?.orders || 0),
      totalExpenses:Number(totalExpRow?.total || 0),
    });
  }

  if (req.method === 'POST') {
    const { opening_cash, actual_cash, notes = '' } = req.body;
    const cashSales   = await db.queryOne(`SELECT COALESCE(SUM(total),0) as t FROM sales WHERE date=? AND payment_method='cash'`, [date]);
    const cashExpenses= await db.queryOne(`SELECT COALESCE(SUM(amount),0) as t FROM expenses WHERE date=? AND payment_method='cash'`, [date]);

    const open  = Number(opening_cash || 0);
    const cSale = Number(cashSales?.t || 0);
    const cExp  = Number(cashExpenses?.t || 0);
    const expected = open + cSale - cExp;
    const actual   = Number(actual_cash || 0);
    const diff     = actual - expected;

    await db.run(
      `INSERT INTO daily_closing (date,opening_cash,cash_sales,cash_expenses,expected_closing,actual_cash,difference,notes,user_id)
       VALUES (?,?,?,?,?,?,?,?,?)
       ON CONFLICT(date) DO UPDATE SET opening_cash=excluded.opening_cash,actual_cash=excluded.actual_cash,difference=excluded.difference,notes=excluded.notes,user_id=excluded.user_id`,
      [date, open, cSale, cExp, expected, actual, diff, notes, session.id]
    );
    return res.json({ ok: true, expected, difference: diff });
  }

  res.status(405).end();
}
