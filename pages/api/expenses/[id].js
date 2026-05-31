import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const id = Number(req.query.id);

  if (req.method === 'PUT') {
    const { category, subcategory, vendor, amount, payment_method, notes, date } = req.body;
    await db.run(
      `UPDATE expenses SET category=?,subcategory=?,vendor=?,amount=?,payment_method=?,notes=?,date=? WHERE id=?`,
      [category, subcategory||'', vendor||'', Number(amount), payment_method||'cash', notes||'', date, id]
    );
    return res.json({ ok: true });
  }

  if (req.method === 'DELETE') {
    await db.run('DELETE FROM expenses WHERE id=?', [id]);
    return res.json({ ok: true });
  }

  res.status(405).end();
}
