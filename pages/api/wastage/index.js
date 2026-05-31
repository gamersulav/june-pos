import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();

  if (req.method === 'GET') {
    const { month } = req.query;
    const where = month ? `WHERE strftime('%Y-%m',date)='${month}'` : '';
    const rows = await db.query(`SELECT w.*, ii.unit FROM wastage_log w LEFT JOIN inventory_items ii ON ii.id=w.inventory_item_id ${where} ORDER BY date DESC, created_at DESC LIMIT 200`);
    return res.json(rows);
  }

  if (req.method === 'POST') {
    const { inventory_item_id, item_name, quantity, reason = '', date } = req.body;
    if (!inventory_item_id || !quantity || !date) return res.status(400).json({ error: 'Missing fields' });

    const item = await db.queryOne('SELECT * FROM inventory_items WHERE id=?', [inventory_item_id]);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    await db.tx(async (tx) => {
      await tx.run(
        'INSERT INTO wastage_log (inventory_item_id,item_name,quantity,reason,date,user_id) VALUES (?,?,?,?,?,?)',
        [inventory_item_id, item_name || item.name, Number(quantity), reason, date, session.id]
      );
      await tx.run('UPDATE inventory_items SET current_stock=MAX(0,current_stock-?) WHERE id=?', [Number(quantity), inventory_item_id]);
      await tx.run(
        'INSERT INTO inventory_movements (item_id,item_name,type,quantity,notes,date,user_id) VALUES (?,?,?,?,?,?,?)',
        [inventory_item_id, item.name, 'wastage', Number(quantity), reason, date, session.id]
      );
    });
    return res.json({ ok: true });
  }

  res.status(405).end();
}
