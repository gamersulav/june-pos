import { useEffect, useState, createContext, useContext } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';

const UserCtx = createContext(null);
export const useUser = () => useContext(UserCtx);

const PUBLIC = ['/login'];

const NAV = [
  { href: '/',          icon: '🏠', label: 'Dashboard',  roles: ['owner','manager','cashier','accountant'] },
  { href: '/sales',     icon: '🧾', label: 'Sales',       roles: ['owner','manager','cashier','accountant'] },
  { href: '/expenses',  icon: '💸', label: 'Expenses',    roles: ['owner','manager','accountant'] },
  { href: '/inventory', icon: '📦', label: 'Inventory',   roles: ['owner','manager'] },
  { href: '/recipes',   icon: '🍔', label: 'Recipes',     roles: ['owner','manager'] },
  { href: '/suppliers', icon: '🚚', label: 'Suppliers',   roles: ['owner','manager','accountant'] },
  { href: '/employees', icon: '👥', label: 'Employees',   roles: ['owner','accountant'] },
  { href: '/closing',   icon: '🏦', label: 'Closing',     roles: ['owner','manager'] },
  { href: '/pnl',       icon: '📊', label: 'P&L',         roles: ['owner','accountant'] },
  { href: '/analytics', icon: '📈', label: 'Analytics',   roles: ['owner','accountant'] },
  { href: '/reports',   icon: '📋', label: 'Reports',     roles: ['owner','accountant'] },
];

const BOTTOM_NAV = [
  { href: '/',          icon: '🏠', label: 'Home' },
  { href: '/sales',     icon: '🧾', label: 'Sales' },
  { href: '/expenses',  icon: '💸', label: 'Expenses' },
  { href: '/pnl',       icon: '📊', label: 'P&L' },
  { href: '/inventory', icon: '📦', label: 'Inventory' },
];

function Sidebar({ user, path }) {
  const router = useRouter();
  const visible = NAV.filter(n => n.roles.includes(user?.role));

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <div style={{ width: 220, background: '#0d0d18', borderRight: '1px solid #1e1e2e', minHeight: '100vh', position: 'fixed', left: 0, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', zIndex: 100 }}>
      <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid #1e1e2e' }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#f97316', letterSpacing: '-0.5px' }}>🍽️ June POS</div>
        <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>Restaurant Finance</div>
      </div>

      <nav style={{ flex: 1, padding: '10px 8px', overflowY: 'auto' }}>
        {visible.map(item => {
          const active = item.href === '/' ? path === '/' : path.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 8, marginBottom: 2, textDecoration: 'none', background: active ? 'rgba(249,115,22,0.12)' : 'transparent', color: active ? '#f97316' : '#94a3b8', fontWeight: active ? 600 : 400, fontSize: 14, transition: 'all 0.15s' }}>
              <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '12px 16px', borderTop: '1px solid #1e1e2e' }}>
        <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4, fontWeight: 500 }}>{user?.name}</div>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 10, textTransform: 'capitalize' }}>{user?.role}</div>
        <button onClick={logout} style={{ width: '100%', padding: '7px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, color: '#ef4444', fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>
          Logout
        </button>
      </div>
    </div>
  );
}

function BottomNav({ path }) {
  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#0d0d18', borderTop: '1px solid #1e1e2e', display: 'flex', zIndex: 100, paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {BOTTOM_NAV.map(item => {
        const active = item.href === '/' ? path === '/' : path.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '8px 0 6px', textDecoration: 'none', color: active ? '#f97316' : '#64748b' }}>
            <span style={{ fontSize: 20 }}>{item.icon}</span>
            <span style={{ fontSize: 10, marginTop: 2, fontWeight: active ? 600 : 400 }}>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export default function App({ Component, pageProps }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const isPublic = PUBLIC.includes(router.pathname);

  useEffect(() => {
    if (isPublic) { setLoading(false); return; }
    fetch('/api/session').then(r => {
      if (!r.ok) { router.push('/login'); return null; }
      return r.json();
    }).then(d => { if (d) setUser(d); setLoading(false); });
  }, [router.pathname]);

  if (loading && !isPublic) return (
    <div style={{ minHeight: '100vh', background: '#0a0a0f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#f97316', fontSize: 18 }}>Loading...</div>
    </div>
  );

  return (
    <UserCtx.Provider value={user}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>June POS</title>
      </Head>
      <style global jsx>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --bg: #0a0a0f;
          --card: #131320;
          --card2: #1a1a2e;
          --border: #1e1e2e;
          --text: #f1f5f9;
          --muted: #64748b;
          --primary: #f97316;
          --green: #22c55e;
          --red: #ef4444;
          --amber: #f59e0b;
          --blue: #3b82f6;
          --purple: #a855f7;
          --sidebar: 220px;
        }
        body { background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        input, select, textarea, button { font-family: inherit; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: #2a2a3e; border-radius: 4px; }
        a { color: inherit; text-decoration: none; }
        @media (max-width: 768px) { :root { --sidebar: 0px; } }
      `}</style>

      {isPublic ? (
        <Component {...pageProps} />
      ) : (
        <>
          <div className="desktop-only" style={{ display: 'block' }}>
            <Sidebar user={user} path={router.pathname} />
          </div>
          <main style={{ marginLeft: 'var(--sidebar)', minHeight: '100vh', paddingBottom: 80 }}>
            <Component {...pageProps} />
          </main>
          <div className="mobile-only">
            <BottomNav path={router.pathname} />
          </div>
        </>
      )}

      <style jsx>{`
        .desktop-only { display: block; }
        .mobile-only  { display: none; }
        @media (max-width: 768px) {
          .desktop-only { display: none; }
          .mobile-only  { display: block; }
        }
      `}</style>
    </UserCtx.Provider>
  );
}
