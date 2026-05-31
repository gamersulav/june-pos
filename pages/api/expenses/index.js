import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();

  if (req.method === 'GET') {
    const { date, month, category } = req.query;
    const where = ['1=1'];
    const args = [];
    if (date)     { where.push('e.date=?');                  args.push(date); }
    if (month)    { where.push("strftime('%Y-%m',e.date)=?"); args.push(month); }
    if (category) { where.push('e.category=?');              args.push(category); }

    const rows = await db.query(
      `SELECT e.*, u.name as staff_name FROM expenses e LEFT JOIN users u ON u.id=e.user_id
       WHERE ${where.join(' AND ')} ORDER BY e.date DESC, e.created_at DESC LIMIT 500`,
      args
    );
    return res.json(rows);
  }

  if (req.method === 'POST') {
    if (!['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });
    const { category, subcategory = '', vendor = '', amount, payment_method = 'cash', notes = '', date } = req.body;
    if (!category || !amount || !date) return res.status(400).json({ error: 'Missing fields' });

    const { lastId } = await db.run(
      `INSERT INTO expenses (category,subcategory,vendor,amount,payment_method,notes,date,user_id) VALUES (?,?,?,?,?,?,?,?)`,
      [category, subcategory, vendor, Number(amount), payment_method, notes, date, session.id]
    );
    return res.json({ ok: true, id: lastId });
  }

  res.status(405).end();
}
