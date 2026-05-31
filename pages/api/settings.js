import { getDb } from '../../lib/db';
import { getSession } from '../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();

  if (req.method === 'GET') {
    const rows = await db.query('SELECT key, value FROM settings');
    const obj = {};
    rows.forEach(r => { obj[r.key] = r.value; });
    return res.json(obj);
  }

  if (req.method === 'POST') {
    if (session.role !== 'owner') return res.status(403).json({ error: 'Owner only' });
    const updates = req.body;
    for (const [key, value] of Object.entries(updates)) {
      await db.run(`INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)`, [key, String(value)]);
    }
    return res.json({ ok: true });
  }

  res.status(405).end();
}
