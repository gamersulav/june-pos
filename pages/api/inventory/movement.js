import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();
  const { item_id, type, quantity, cost_per_unit = 0, notes = '', date } = req.body;
  if (!item_id || !type || !quantity || !date) return res.status(400).json({ error: 'Missing fields' });

  const item = await db.queryOne('SELECT * FROM inventory_items WHERE id=?', [item_id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const qty = Number(quantity);
  let newStock = Number(item.current_stock);

  if (type === 'in')         newStock += qty;
  else if (type === 'out')   newStock -= qty;
  else if (type === 'adjustment') newStock = qty;
  else if (type === 'wastage')    newStock -= qty;

  await db.tx(async (tx) => {
    await tx.run(
      `INSERT INTO inventory_movements (item_id,item_name,type,quantity,cost_per_unit,notes,date,user_id) VALUES (?,?,?,?,?,?,?,?)`,
      [item_id, item.name, type, qty, Number(cost_per_unit), notes, date, session.id]
    );
    await tx.run('UPDATE inventory_items SET current_stock=? WHERE id=?', [Math.max(0, newStock), item_id]);

    if (type === 'in' && Number(cost_per_unit) > 0) {
      await tx.run('UPDATE inventory_items SET cost_per_unit=? WHERE id=?', [Number(cost_per_unit), item_id]);
    }

    if (type === 'wastage') {
      await tx.run(
        `INSERT INTO wastage_log (inventory_item_id,item_name,quantity,reason,date,user_id) VALUES (?,?,?,?,?,?)`,
        [item_id, item.name, qty, notes, date, session.id]
      );
    }
  });

  return res.json({ ok: true, newStock: Math.max(0, newStock) });
}
