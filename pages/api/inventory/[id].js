import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const id = Number(req.query.id);

  if (req.method === 'PUT') {
    const { name, category, unit, cost_per_unit, current_stock, reorder_level } = req.body;
    const fields = [], vals = [];
    if (name          !== undefined) { fields.push('name=?');          vals.push(name); }
    if (category      !== undefined) { fields.push('category=?');      vals.push(category); }
    if (unit          !== undefined) { fields.push('unit=?');          vals.push(unit); }
    if (cost_per_unit !== undefined) { fields.push('cost_per_unit=?'); vals.push(Number(cost_per_unit)); }
    if (current_stock !== undefined) { fields.push('current_stock=?'); vals.push(Number(current_stock)); }
    if (reorder_level !== undefined) { fields.push('reorder_level=?'); vals.push(Number(reorder_level)); }
    if (!fields.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(id);
    await db.run(`UPDATE inventory_items SET ${fields.join(',')} WHERE id=?`, vals);
    return res.json({ ok: true });
  }

  if (req.method === 'DELETE') {
    await db.run('DELETE FROM inventory_items WHERE id=?', [id]);
    return res.json({ ok: true });
  }

  if (req.method === 'GET') {
    const item = await db.queryOne('SELECT * FROM inventory_items WHERE id=?', [id]);
    const movements = await db.query('SELECT * FROM inventory_movements WHERE item_id=? ORDER BY date DESC LIMIT 100', [id]);
    return res.json({ item, movements });
  }

  res.status(405).end();
}
