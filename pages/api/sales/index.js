import { getDb } from '../../../lib/db';
import { getSession } from '../../../lib/auth';

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });

  const db = await getDb();

  if (req.method === 'GET') {
    const { date, channel, payment, search, page = 1, limit = 50 } = req.query;
    const where = ['1=1'];
    const args = [];
    if (date)    { where.push('s.date=?');           args.push(date); }
    if (channel) { where.push('s.channel=?');        args.push(channel); }
    if (payment) { where.push('s.payment_method=?'); args.push(payment); }
    if (search)  { where.push('(s.customer_name LIKE ? OR s.order_number LIKE ?)'); args.push(`%${search}%`, `%${search}%`); }

    const offset = (Number(page) - 1) * Number(limit);
    const sales = await db.query(
      `SELECT s.*, u.name as staff_name FROM sales s LEFT JOIN users u ON u.id=s.user_id
       WHERE ${where.join(' AND ')} ORDER BY s.created_at DESC LIMIT ? OFFSET ?`,
      [...args, Number(limit), offset]
    );
    const { n } = await db.queryOne(`SELECT COUNT(*) as n FROM sales s WHERE ${where.join(' AND ')}`, args);
    return res.json({ sales, total: Number(n) });
  }

  if (req.method === 'POST') {
    const { date, table_number = '', customer_name = '', channel, payment_method, items, discount = 0, tax_rate = 0, notes = '' } = req.body;
    if (!items?.length) return res.status(400).json({ error: 'No items' });
    if (!channel || !payment_method) return res.status(400).json({ error: 'Missing channel or payment' });

    const subtotal = items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0);
    const discAmt  = Math.min(Math.max(0, Number(discount)), subtotal);
    const taxAmt   = ((subtotal - discAmt) * Number(tax_rate)) / 100;
    const total    = subtotal - discAmt + taxAmt;

    const today = date || new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);

    const { n: cnt } = await db.queryOne(`SELECT COUNT(*) as n FROM sales WHERE date=?`, [today]);
    const orderNum = `${today.replace(/-/g, '')}-${String(Number(cnt) + 1).padStart(4, '0')}`;

    const saleId = await db.tx(async (tx) => {
      const { lastId } = await tx.run(
        `INSERT INTO sales (order_number,date,table_number,customer_name,channel,payment_method,subtotal,tax_rate,tax_amount,discount,total,notes,user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [orderNum, today, table_number, customer_name, channel, payment_method, subtotal, Number(tax_rate), taxAmt, discAmt, total, notes, session.id]
      );
      for (const item of items) {
        if (!item.item_name || Number(item.quantity) <= 0) continue;
        await tx.run(
          `INSERT INTO sale_items (sale_id,menu_item_id,item_name,quantity,unit_price,cost_price,total) VALUES (?,?,?,?,?,?,?)`,
          [lastId, item.menu_item_id || null, item.item_name, Number(item.quantity), Number(item.unit_price), Number(item.cost_price || 0), Number(item.quantity) * Number(item.unit_price)]
        );
      }
      return lastId;
    });

    return res.json({ ok: true, id: saleId, orderNumber: orderNum });
  }

  res.status(405).end();
}
