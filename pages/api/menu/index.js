import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();

  if (req.method === 'GET') {
    const items = await db.query('SELECT * FROM menu_items ORDER BY category, name');
    const withCost = await Promise.all(items.map(async (m) => {
      const ingredients = await db.query(
        `SELECT ri.*, ii.name as ing_name, ii.unit, ii.cost_per_unit
         FROM recipe_ingredients ri JOIN inventory_items ii ON ii.id=ri.inventory_item_id
         WHERE ri.menu_item_id=?`,
        [m.id]
      );
      const foodCost = ingredients.reduce((s, r) => s + Number(r.quantity) * Number(r.cost_per_unit), 0);
      const margin   = Number(m.selling_price) > 0 ? ((Number(m.selling_price) - foodCost) / Number(m.selling_price) * 100).toFixed(1) : 0;
      return { ...m, food_cost: foodCost, margin: Number(margin), ingredients };
    }));
    return res.json(withCost);
  }

  if (req.method === 'POST') {
    if (!['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });
    const { name, category = 'main', selling_price = 0, ingredients = [] } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });

    const { lastId } = await db.run(
      'INSERT INTO menu_items (name,category,selling_price) VALUES (?,?,?)',
      [name, category, Number(selling_price)]
    );
    for (const ing of ingredients) {
      if (!ing.inventory_item_id || !ing.quantity) continue;
      await db.run(
        'INSERT INTO recipe_ingredients (menu_item_id,inventory_item_id,quantity) VALUES (?,?,?)',
        [lastId, ing.inventory_item_id, Number(ing.quantity)]
      );
    }
    return res.json({ ok: true, id: lastId });
  }

  res.status(405).end();
}
