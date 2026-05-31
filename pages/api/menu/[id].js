import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const id = Number(req.query.id);

  if (req.method === 'PUT') {
    const { name, category, selling_price, active, ingredients } = req.body;
    const fields = [], vals = [];
    if (name          !== undefined) { fields.push('name=?');          vals.push(name); }
    if (category      !== undefined) { fields.push('category=?');      vals.push(category); }
    if (selling_price !== undefined) { fields.push('selling_price=?'); vals.push(Number(selling_price)); }
    if (active        !== undefined) { fields.push('active=?');        vals.push(active ? 1 : 0); }
    if (fields.length) { vals.push(id); await db.run(`UPDATE menu_items SET ${fields.join(',')} WHERE id=?`, vals); }

    if (ingredients !== undefined) {
      await db.run('DELETE FROM recipe_ingredients WHERE menu_item_id=?', [id]);
      for (const ing of ingredients) {
        if (!ing.inventory_item_id || !ing.quantity) continue;
        await db.run('INSERT INTO recipe_ingredients (menu_item_id,inventory_item_id,quantity) VALUES (?,?,?)',
          [id, ing.inventory_item_id, Number(ing.quantity)]);
      }
    }
    return res.json({ ok: true });
  }

  if (req.method === 'DELETE') {
    await db.run('DELETE FROM recipe_ingredients WHERE menu_item_id=?', [id]);
    await db.run('DELETE FROM menu_items WHERE id=?', [id]);
    return res.json({ ok: true });
  }

  res.status(405).end();
}
