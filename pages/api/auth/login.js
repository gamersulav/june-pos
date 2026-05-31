import bcrypt from 'bcryptjs';
import { getDb } from '../../../lib/db';
import { signToken } from '../../../lib/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing credentials' });

  const db = await getDb();
  const user = await db.queryOne('SELECT * FROM users WHERE username=? AND active=1', [username.trim()]);
  if (!user || !bcrypt.compareSync(password, user.password_hash))
    return res.status(401).json({ error: 'Invalid username or password' });

  const token = await signToken({ id: user.id, name: user.name, username: user.username, role: user.role });
  res.setHeader('Set-Cookie', `token=${token}; HttpOnly; Path=/; Max-Age=${60 * 60 * 24}; SameSite=Lax`);
  res.json({ ok: true, role: user.role, name: user.name });
}
