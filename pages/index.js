import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const pct = n => `${Number(n || 0).toFixed(1)}%`;

function StatCard({ icon, label, value, sub, color = '#f97316', trend }) {
  return (
    <div style={{ background: '#131320', borderRadius: 16, padding: '18px 20px', border: '1px solid #1e1e2e', flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
        <span style={{ fontSize: 20 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, color, letterSpacing: '-0.5px' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>{sub}</div>}
      {trend !== undefined && (
        <div style={{ fontSize: 11, color: trend >= 0 ? '#22c55e' : '#ef4444', marginTop: 6, fontWeight: 600 }}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(1)}% vs yesterday
        </div>
      )}
    </div>
  );
}

function MiniBar({ data, height = 80 }) {
  if (!data?.length) return null;
  const max = Math.max(...data.map(d => Math.max(d.revenue || 0, d.expenses || 0, 1)));
  const bw = 8;
  const gap = 6;
  const w = data.length * (bw * 2 + gap + 4) + 20;
  return (
    <svg width="100%" height={height + 20} viewBox={`0 0 ${w} ${height + 20}`} style={{ overflow: 'visible' }}>
      {data.map((d, i) => {
        const x = 10 + i * (bw * 2 + gap + 4);
        const revH = Math.max(2, (d.revenue / max) * height);
        const expH = Math.max(2, (d.expenses / max) * height);
        return (
          <g key={i}>
            <rect x={x} y={height - revH} width={bw} height={revH} rx={2} fill="#f97316" opacity={0.85} />
            <rect x={x + bw + 2} y={height - expH} width={bw} height={expH} rx={2} fill="#ef4444" opacity={0.75} />
            <text x={x + bw} y={height + 14} textAnchor="middle" fill="#64748b" fontSize={9}>{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function ProfitLine({ data, height = 60 }) {
  if (!data?.length) return null;
  const profits = data.map(d => d.profit);
  const min = Math.min(...profits);
  const max = Math.max(...profits, 1);
  const range = max - min || 1;
  const w = 300;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * (w - 20) + 10;
    const y = height - ((d.profit - min) / range) * (height - 10) - 5;
    return `${x},${y}`;
  });
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none">
      <polyline points={pts.join(' ')} fill="none" stroke="#22c55e" strokeWidth="2" strokeLinejoin="round" />
      {data.map((d, i) => {
        const x = (i / (data.length - 1)) * (w - 20) + 10;
        const y = height - ((d.profit - min) / range) * (height - 10) - 5;
        return <circle key={i} cx={x} cy={y} r={3} fill={d.profit >= 0 ? '#22c55e' : '#ef4444'} />;
      })}
    </svg>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const today = new Date(Date.now() + 5 * 3600000 + 45 * 60000);
  const dateLabel = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  useEffect(() => {
    fetch('/api/dashboard').then(r => r.json()).then(setData);
  }, []);

  if (!data) return (
    <div style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>Loading dashboard...</div>
  );

  const { today: t, month: m, week, supplierPayables, lowStockCount } = data;

  return (
    <>
      <Head><title>Dashboard — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 1100 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#f1f5f9' }}>Good {today.getHours() < 12 ? 'Morning' : today.getHours() < 17 ? 'Afternoon' : 'Evening'} 👋</h1>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{dateLabel}</div>
          </div>
          <Link href="/sales/new" style={{ background: '#f97316', color: '#fff', padding: '10px 18px', borderRadius: 10, fontWeight: 700, fontSize: 14 }}>
            + New Sale
          </Link>
        </div>

        {/* Alerts */}
        {(lowStockCount > 0 || supplierPayables > 0) && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
            {lowStockCount > 0 && (
              <Link href="/inventory" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: '8px 14px', fontSize: 13, color: '#ef4444', fontWeight: 600 }}>
                ⚠️ {lowStockCount} items low on stock
              </Link>
            )}
            {supplierPayables > 0 && (
              <Link href="/suppliers" style={{ background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.2)', borderRadius: 10, padding: '8px 14px', fontSize: 13, color: '#f97316', fontWeight: 600 }}>
                🚚 {Rs(supplierPayables)} owed to suppliers
              </Link>
            )}
          </div>
        )}

        {/* TODAY */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Today's Overview</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <StatCard icon="💰" label="Revenue" value={Rs(t.revenue)} sub={`${t.orders} orders`} color="#f97316" />
            <StatCard icon="📈" label="Gross Profit" value={Rs(t.grossProfit)} sub={t.revenue > 0 ? `${((t.grossProfit/t.revenue)*100).toFixed(1)}% margin` : '—'} color={t.grossProfit >= 0 ? '#22c55e' : '#ef4444'} />
            <StatCard icon="🏆" label="Net Profit" value={Rs(t.netProfit)} sub="after all expenses" color={t.netProfit >= 0 ? '#22c55e' : '#ef4444'} />
            <StatCard icon="💸" label="Expenses" value={Rs(t.expenses)} color="#ef4444" />
            <StatCard icon="💵" label="Cash in Hand" value={Rs(t.cashInHand)} sub="incl. opening cash" color="#3b82f6" />
            <Link href="/closing" style={{ textDecoration: 'none' }}>
              <StatCard icon="🏦" label="Cash Close" value="→ Close Day" sub="Record closing cash" color="#a855f7" />
            </Link>
          </div>
        </div>

        {/* CHARTS ROW */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 20, marginBottom: 20 }}>
          {/* Weekly bar chart */}
          <div style={{ background: '#131320', borderRadius: 16, padding: '18px 20px', border: '1px solid #1e1e2e' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>Last 7 Days</div>
              <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#64748b' }}>
                <span><span style={{ color: '#f97316' }}>■</span> Revenue</span>
                <span><span style={{ color: '#ef4444' }}>■</span> Expenses</span>
              </div>
            </div>
            <MiniBar data={week} height={80} />
          </div>
          {/* Profit line */}
          <div style={{ background: '#131320', borderRadius: 16, padding: '18px 20px', border: '1px solid #1e1e2e' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Daily Profit Trend</div>
            <ProfitLine data={week} height={70} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: '#64748b' }}>
              {week.map((d, i) => <span key={i}>{d.label}</span>)}
            </div>
          </div>
        </div>

        {/* THIS MONTH */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
            {today.toLocaleDateString('en-US', { month: 'long' })} Overview
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <StatCard icon="📅" label="Monthly Revenue" value={Rs(m.revenue)} sub={`${m.orders} orders`} color="#f97316" />
            <StatCard icon="💹" label="Net Profit" value={Rs(m.netProfit)} sub={`${pct(m.netProfit > 0 && m.revenue > 0 ? (m.netProfit/m.revenue*100) : 0)} margin`} color={m.netProfit >= 0 ? '#22c55e' : '#ef4444'} />
            <StatCard icon="🧾" label="Total Expenses" value={Rs(m.expenses)} color="#ef4444" />
            <div style={{ background: '#131320', borderRadius: 16, padding: '18px 20px', border: '1px solid #1e1e2e' }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Food Cost %</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: m.foodCostPct > 35 ? '#ef4444' : '#22c55e' }}>{pct(m.foodCostPct)}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>Target: &lt; 35%</div>
            </div>
            <div style={{ background: '#131320', borderRadius: 16, padding: '18px 20px', border: '1px solid #1e1e2e' }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Labor Cost %</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: m.laborCostPct > 30 ? '#ef4444' : '#22c55e' }}>{pct(m.laborCostPct)}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>Target: &lt; 30%</div>
            </div>
            <div style={{ background: '#131320', borderRadius: 16, padding: '18px 20px', border: '1px solid #1e1e2e' }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>By Channel (Today)</div>
              {data.channelBreakdown?.map(c => (
                <div key={c.channel} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '3px 0', color: '#94a3b8' }}>
                  <span style={{ textTransform: 'capitalize' }}>{c.channel}</span>
                  <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{Rs(c.rev)}</span>
                </div>
              ))}
              {!data.channelBreakdown?.length && <div style={{ fontSize: 13, color: '#64748b' }}>No sales yet today</div>}
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div style={{ marginTop: 24, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {[
            { href: '/sales/new', label: '+ New Sale', bg: '#f97316' },
            { href: '/expenses',  label: '+ Expense',  bg: '#1a1a2e' },
            { href: '/inventory', label: '📦 Stock',   bg: '#1a1a2e' },
            { href: '/reports',   label: '📋 Reports', bg: '#1a1a2e' },
          ].map(a => (
            <Link key={a.href} href={a.href} style={{ padding: '9px 16px', background: a.bg, borderRadius: 10, color: '#fff', fontWeight: 600, fontSize: 13, border: a.bg === '#1a1a2e' ? '1px solid #2a2a3e' : 'none' }}>
              {a.label}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
