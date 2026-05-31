import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();

  if (req.method === 'GET') {
    const suppliers = await db.query('SELECT * FROM suppliers ORDER BY name');
    return res.json(suppliers);
  }

  if (req.method === 'POST') {
    if (!['owner','manager'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });
    const { name, contact_person = '', phone = '', products_supplied = '', notes = '' } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const { lastId } = await db.run(
      'INSERT INTO suppliers (name,contact_person,phone,products_supplied,notes) VALUES (?,?,?,?,?)',
      [name, contact_person, phone, products_supplied, notes]
    );
    return res.json({ ok: true, id: lastId });
  }

  res.status(405).end();
}
