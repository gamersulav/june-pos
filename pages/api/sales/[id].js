import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();
  const id = Number(req.query.id);

  if (req.method === 'GET') {
    const sale  = await db.queryOne('SELECT * FROM sales WHERE id=?', [id]);
    if (!sale) return res.status(404).json({ error: 'Not found' });
    const items = await db.query('SELECT * FROM sale_items WHERE sale_id=?', [id]);
    return res.json({ ...sale, items });
  }

  if (req.method === 'DELETE') {
    if (!['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });
    await db.tx(async (tx) => {
      await tx.run('DELETE FROM sale_items WHERE sale_id=?', [id]);
      await tx.run('DELETE FROM sales WHERE id=?', [id]);
    });
    return res.json({ ok: true });
  }

  res.status(405).end();
}
