import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','accountant'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();

  if (req.method === 'GET') {
    const employees = await db.query('SELECT * FROM employees ORDER BY name');
    return res.json(employees);
  }

  if (req.method === 'POST') {
    const { name, position = '', salary = 0, joining_date = '', contact = '', notes = '' } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const { lastId } = await db.run(
      'INSERT INTO employees (name,position,salary,joining_date,contact,notes) VALUES (?,?,?,?,?,?)',
      [name, position, Number(salary), joining_date, contact, notes]
    );
    return res.json({ ok: true, id: lastId });
  }

  res.status(405).end();
}
