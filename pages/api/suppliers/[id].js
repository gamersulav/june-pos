import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session || !['owner','manager','accountant'].includes(session.role)) return res.status(403).json({ error: 'Forbidden' });

  const db = await getDb();
  const id = Number(req.query.id);

  if (req.method === 'GET') {
    const supplier = await db.queryOne('SELECT * FROM suppliers WHERE id=?', [id]);
    const txs = await db.query('SELECT * FROM supplier_transactions WHERE supplier_id=? ORDER BY date DESC LIMIT 100', [id]);
    return res.json({ supplier, transactions: txs });
  }

  if (req.method === 'PUT') {
    const { name, contact_person, phone, products_supplied, notes } = req.body;
    await db.run(
      'UPDATE suppliers SET name=?,contact_person=?,phone=?,products_supplied=?,notes=? WHERE id=?',
      [name, contact_person||'', phone||'', products_supplied||'', notes||'', id]
    );
    return res.json({ ok: true });
  }

  // POST to /<id> = record transaction
  if (req.method === 'POST') {
    const { type, amount, notes = '', date } = req.body;
    if (!type || !amount || !date) return res.status(400).json({ error: 'Missing fields' });
    const amt = Number(amount);

    await db.tx(async (tx) => {
      await tx.run(
        'INSERT INTO supplier_transactions (supplier_id,type,amount,notes,date,user_id) VALUES (?,?,?,?,?,?)',
        [id, type, amt, notes, date, session.id]
      );
      if (type === 'purchase') await tx.run('UPDATE suppliers SET outstanding_balance=outstanding_balance+? WHERE id=?', [amt, id]);
      if (type === 'payment')  await tx.run('UPDATE suppliers SET outstanding_balance=MAX(0,outstanding_balance-?) WHERE id=?', [amt, id]);
    });
    return res.json({ ok: true });
  }

  if (req.method === 'DELETE') {
    if (session.role !== 'owner') return res.status(403).json({ error: 'Owner only' });
    await db.run('DELETE FROM supplier_transactions WHERE supplier_id=?', [id]);
    await db.run('DELETE FROM suppliers WHERE id=?', [id]);
    return res.json({ ok: true });
  }

  res.status(405).end();
}
