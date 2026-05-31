import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Login() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const d = await r.json();
    if (r.ok) router.push('/');
    else { setError(d.error || 'Login failed'); setLoading(false); }
  }

  return (
    <>
      <Head><title>Login — June POS</title></Head>
      <div style={{ minHeight: '100vh', background: '#0a0a0f', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🍽️</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: '#f97316', letterSpacing: '-0.5px' }}>June POS</div>
            <div style={{ fontSize: 14, color: '#64748b', marginTop: 6 }}>Restaurant Finance System</div>
          </div>

          <div style={{ background: '#131320', borderRadius: 20, padding: 28, border: '1px solid #1e1e2e' }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24, color: '#f1f5f9' }}>Sign in to continue</h2>
            <form onSubmit={submit}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Username</label>
                <input value={username} onChange={e => setUsername(e.target.value)} required autoFocus
                  style={{ width: '100%', padding: '12px 14px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 10, color: '#f1f5f9', fontSize: 15, outline: 'none' }} />
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                  style={{ width: '100%', padding: '12px 14px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 10, color: '#f1f5f9', fontSize: 15, outline: 'none' }} />
              </div>
              {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '10px 14px', color: '#ef4444', fontSize: 13, marginBottom: 16 }}>{error}</div>}
              <button type="submit" disabled={loading}
                style={{ width: '100%', padding: 14, background: loading ? '#64748b' : '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontSize: 15, fontWeight: 700, cursor: loading ? 'default' : 'pointer' }}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <div style={{ fontSize: 11, color: '#2a2a3e' }}>
              Default: owner / owner123 &nbsp;|&nbsp; cashier / cashier123
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
