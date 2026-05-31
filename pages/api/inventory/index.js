import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();

  if (req.method === 'GET') {
    const items = await db.query('SELECT * FROM inventory_items ORDER BY category, name');
    return res.json(items);
  }

  if (req.method === 'POST') {
    if (!['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });
    const { name, category = 'raw', unit = 'kg', cost_per_unit = 0, current_stock = 0, reorder_level = 0 } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const { lastId } = await db.run(
      `INSERT INTO inventory_items (name,category,unit,cost_per_unit,current_stock,reorder_level) VALUES (?,?,?,?,?,?)`,
      [name, category, unit, Number(cost_per_unit), Number(current_stock), Number(reorder_level)]
    );
    return res.json({ ok: true, id: lastId });
  }

  res.status(405).end();
}
