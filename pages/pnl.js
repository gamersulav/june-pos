import { useState, useEffect } from 'react';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const pct = n => `${Number(n || 0).toFixed(1)}%`;
const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);

export default function PnL() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [date, setDate] = useState(today());

  async function load() {
    setLoading(true);
    const r = await fetch(`/api/pnl?period=${period}&date=${date}`);
    setData(await r.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, [period, date]);

  const catColors = { fixed: '#3b82f6', variable: '#f97316' };

  return (
    <>
      <Head><title>P&L — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 800 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>📊 Profit & Loss</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            {['day','week','month','year'].map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                style={{ padding: '8px 14px', background: period === p ? '#f97316' : '#131320', border: period === p ? 'none' : '1px solid #1e1e2e', borderRadius: 8, color: period === p ? '#fff' : '#94a3b8', fontWeight: period === p ? 700 : 400, fontSize: 13, cursor: 'pointer', textTransform: 'capitalize' }}>
                {p}
              </button>
            ))}
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              style={{ padding: '8px 12px', background: '#131320', border: '1px solid #1e1e2e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
        ) : !data ? null : (
          <>
            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
              <Card label="Revenue" value={Rs(data.revenue)} sub={`${data.orders} orders`} color="#f97316" />
              <Card label="Gross Profit" value={Rs(data.grossProfit)} sub={`${pct(data.grossMargin)} margin`} color={data.grossProfit >= 0 ? '#22c55e' : '#ef4444'} />
              <Card label="Net Profit" value={Rs(data.netProfit)} sub={`${pct(data.netMargin)} margin`} color={data.netProfit >= 0 ? '#22c55e' : '#ef4444'} big />
            </div>

            {/* P&L Statement */}
            <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden', marginBottom: 20 }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #1e1e2e', fontSize: 14, fontWeight: 700 }}>Income Statement</div>

              <div style={{ padding: '0 20px' }}>
                <Row label="Revenue" value={Rs(data.revenue)} color="#f97316" bold />
                <Row label="Cost of Goods Sold (COGS)" value={`-${Rs(data.cogs)}`} color="#ef4444" />
                <Row label="Gross Profit" value={Rs(data.grossProfit)} color={data.grossProfit >= 0 ? '#22c55e' : '#ef4444'} bold border />
                <Row label="Gross Margin" value={pct(data.grossMargin)} color="#64748b" />

                <div style={{ padding: '12px 0 4px', fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Operating Expenses</div>
                {data.expenses?.breakdown?.map((e, i) => (
                  <Row key={i} label={`${e.subcategory || e.category} (${e.category})`}
                    value={`-${Rs(e.total)}`} color="#94a3b8"
                    badge={e.category}
                    badgeColor={catColors[e.category] || '#64748b'} />
                ))}
                <Row label="Total Expenses" value={`-${Rs(data.expenses?.total)}`} color="#ef4444" bold border />

                <Row label="Net Profit" value={Rs(data.netProfit)} color={data.netProfit >= 0 ? '#22c55e' : '#ef4444'} bold big />
                <Row label="Net Margin" value={pct(data.netMargin)} color="#64748b" />
                <div style={{ height: 16 }} />
              </div>
            </div>

            {/* By channel and payment */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div style={{ background: '#131320', borderRadius: 14, padding: 18, border: '1px solid #1e1e2e' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: '#f1f5f9' }}>By Channel</div>
                {data.channelBreakdown?.map(c => (
                  <div key={c.channel} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: '1px solid #1a1a2e' }}>
                    <span style={{ color: '#94a3b8', textTransform: 'capitalize' }}>{c.channel}</span>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: '#f97316', fontWeight: 600 }}>{Rs(c.rev)}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{c.orders} orders</div>
                    </div>
                  </div>
                ))}
                {!data.channelBreakdown?.length && <div style={{ fontSize: 13, color: '#64748b' }}>No data</div>}
              </div>
              <div style={{ background: '#131320', borderRadius: 14, padding: 18, border: '1px solid #1e1e2e' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: '#f1f5f9' }}>By Payment Method</div>
                {data.paymentBreakdown?.map(p => (
                  <div key={p.payment_method} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: '1px solid #1a1a2e' }}>
                    <span style={{ color: '#94a3b8', textTransform: 'capitalize' }}>{p.payment_method}</span>
                    <span style={{ color: '#f97316', fontWeight: 600 }}>{Rs(p.rev)}</span>
                  </div>
                ))}
                {!data.paymentBreakdown?.length && <div style={{ fontSize: 13, color: '#64748b' }}>No data</div>}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Card({ label, value, sub, color, big }) {
  return (
    <div style={{ background: '#131320', borderRadius: 14, padding: '18px 20px', border: '1px solid #1e1e2e' }}>
      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: big ? 26 : 22, fontWeight: 800, color, letterSpacing: '-0.5px' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#64748b', marginTop: 5 }}>{sub}</div>}
    </div>
  );
}

function Row({ label, value, color, bold, big, border, badge, badgeColor }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: big ? '12px 0' : '7px 0', borderTop: border ? '1px solid #1e1e2e' : 'none', marginTop: border ? 4 : 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: big ? 15 : 13, color: bold ? '#f1f5f9' : '#94a3b8', fontWeight: bold ? 700 : 400 }}>{label}</span>
        {badge && <span style={{ fontSize: 10, background: `${badgeColor}22`, color: badgeColor, padding: '1px 6px', borderRadius: 20, fontWeight: 600 }}>{badge}</span>}
      </div>
      <span style={{ fontSize: big ? 18 : 14, fontWeight: bold ? 700 : 500, color }}>{value}</span>
    </div>
  );
}
