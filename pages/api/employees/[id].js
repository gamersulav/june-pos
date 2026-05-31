import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','accountant'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const id = Number(req.query.id);

  if (req.method === 'GET') {
    const emp = await db.queryOne('SELECT * FROM employees WHERE id=?', [id]);
    const payments = await db.query('SELECT * FROM employee_payments WHERE employee_id=? ORDER BY date DESC LIMIT 100', [id]);
    const { total } = await db.queryOne('SELECT COALESCE(SUM(CASE WHEN type IN (\'salary\',\'bonus\') THEN amount ELSE -amount END),0) as total FROM employee_payments WHERE employee_id=?', [id]);
    return res.json({ employee: emp, payments, totalPaid: Number(total) });
  }

  if (req.method === 'PUT') {
    const { name, position, salary, joining_date, contact, notes, active } = req.body;
    await db.run(
      'UPDATE employees SET name=?,position=?,salary=?,joining_date=?,contact=?,notes=?,active=? WHERE id=?',
      [name, position||'', Number(salary||0), joining_date||'', contact||'', notes||'', active===false?0:1, id]
    );
    return res.json({ ok: true });
  }

  // POST = record payment
  if (req.method === 'POST') {
    const { type, amount, notes = '', date } = req.body;
    if (!type || !amount || !date) return res.status(400).json({ error: 'Missing fields' });
    await db.run(
      'INSERT INTO employee_payments (employee_id,type,amount,notes,date,user_id) VALUES (?,?,?,?,?,?)',
      [id, type, Number(amount), notes, date, session.id]
    );
    return res.json({ ok: true });
  }

  if (req.method === 'DELETE') {
    if (session.role !== 'owner') return res.status(403).json({ error: 'Owner only' });
    await db.run('UPDATE employees SET active=0 WHERE id=?', [id]);
    return res.json({ ok: true });
  }

  res.status(405).end();
}
