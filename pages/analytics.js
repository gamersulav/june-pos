import { useState, useEffect } from 'react';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function BarChart({ data, valueKey, labelKey = 'name', color = '#f97316', height = 120 }) {
  if (!data?.length) return <div style={{ color: '#64748b', fontSize: 13, padding: '20px 0' }}>No data</div>;
  const max = Math.max(...data.map(d => Number(d[valueKey]) || 0), 1);
  const bw = Math.max(14, Math.min(32, (280 / data.length) - 6));
  const w  = data.length * (bw + 6) + 20;
  return (
    <svg width="100%" height={height + 28} viewBox={`0 0 ${w} ${height + 28}`}>
      {data.map((d, i) => {
        const bh = Math.max(2, ((Number(d[valueKey]) || 0) / max) * height);
        const x  = 10 + i * (bw + 6);
        return (
          <g key={i}>
            <rect x={x} y={height - bh} width={bw} height={bh} rx={3} fill={color} opacity={0.85} />
            <text x={x + bw / 2} y={height + 14} textAnchor="middle" fill="#64748b" fontSize={9}>
              {String(d[labelKey]).slice(0, 8)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function MonthlyChart({ data }) {
  if (!data?.length) return null;
  const max = Math.max(...data.map(d => Math.max(d.revenue || 0, d.expenses || 0, 1)));
  const bw = 10, gap = 4, groupW = bw * 2 + gap + 8;
  const w = data.length * groupW + 20;
  return (
    <svg width="100%" height={140} viewBox={`0 0 ${w} 140`}>
      {data.map((d, i) => {
        const rh = Math.max(2, (d.revenue / max) * 100);
        const eh = Math.max(2, (d.expenses / max) * 100);
        const x  = 10 + i * groupW;
        return (
          <g key={i}>
            <rect x={x}       y={100 - rh} width={bw} height={rh} rx={2} fill="#f97316" opacity={0.85} />
            <rect x={x+bw+gap} y={100 - eh} width={bw} height={eh} rx={2} fill="#ef4444" opacity={0.7} />
            <text x={x + bw}  y={116} textAnchor="middle" fill="#64748b" fontSize={8}>{MONTHS[d.month - 1]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(String(new Date(Date.now() + 5 * 3600000 + 45 * 60000).getFullYear()));

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?year=${year}`).then(r => r.json()).then(d => { setData(d); setLoading(false); });
  }, [year]);

  return (
    <>
      <Head><title>Analytics — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 1000 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>📈 Analytics</h1>
          <select value={year} onChange={e => setYear(e.target.value)}
            style={{ padding: '8px 12px', background: '#131320', border: '1px solid #1e1e2e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }}>
            {[2024, 2025, 2026, 2027].map(y => <option key={y}>{y}</option>)}
          </select>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading analytics...</div>
        ) : !data ? null : (
          <>
            {/* Monthly Overview */}
            <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e', marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>Monthly Revenue vs Expenses ({year})</div>
                <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#64748b' }}>
                  <span><span style={{ color: '#f97316' }}>■</span> Revenue</span>
                  <span><span style={{ color: '#ef4444' }}>■</span> Expenses</span>
                </div>
              </div>
              <MonthlyChart data={data.monthly} />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginTop: 16 }}>
                {[
                  { label: 'Total Revenue',  value: Rs(data.monthly.reduce((s, m) => s + m.revenue, 0)),  color: '#f97316' },
                  { label: 'Total Expenses', value: Rs(data.monthly.reduce((s, m) => s + m.expenses, 0)), color: '#ef4444' },
                  { label: 'Total Profit',   value: Rs(data.monthly.reduce((s, m) => s + m.profit, 0)),   color: '#22c55e' },
                  { label: 'Best Month',     value: MONTHS[(data.monthly.reduce((b, m) => m.revenue > b.revenue ? m : b, { revenue: 0, month: 1 }).month) - 1], color: '#a855f7' },
                ].map(c => (
                  <div key={c.label} style={{ background: '#1a1a2e', borderRadius: 10, padding: '12px 14px' }}>
                    <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4, fontWeight: 600 }}>{c.label}</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: c.color }}>{c.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              {/* Best by qty */}
              <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>🏆 Best Selling (Quantity)</div>
                <BarChart data={data.bestByQty} valueKey="qty" color="#f97316" height={80} />
                {data.bestByQty?.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '4px 0', borderBottom: '1px solid #1a1a2e', color: '#94a3b8' }}>
                    <span>{item.name}</span>
                    <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{item.qty} sold</span>
                  </div>
                ))}
              </div>

              {/* Best by margin */}
              <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>💹 Highest Margin Items</div>
                {data.bestByMargin?.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #1a1a2e' }}>
                    <div>
                      <div style={{ fontSize: 13, color: '#f1f5f9', fontWeight: 500 }}>{item.name}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{Rs(item.profit)} profit · {item.qty} sold</div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: Number(item.margin) > 50 ? '#22c55e' : Number(item.margin) > 30 ? '#f59e0b' : '#ef4444' }}>
                      {item.margin}%
                    </div>
                  </div>
                ))}
                {!data.bestByMargin?.length && <div style={{ fontSize: 13, color: '#64748b' }}>No data</div>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              {/* By channel */}
              <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>📍 Revenue by Channel</div>
                {data.byChannel?.map(c => {
                  const total = data.byChannel.reduce((s, x) => s + Number(x.rev), 0);
                  const pctVal = total > 0 ? (Number(c.rev) / total * 100).toFixed(0) : 0;
                  return (
                    <div key={c.channel} style={{ marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                        <span style={{ color: '#94a3b8', textTransform: 'capitalize' }}>{c.channel}</span>
                        <span style={{ color: '#f97316', fontWeight: 700 }}>{Rs(c.rev)} ({pctVal}%)</span>
                      </div>
                      <div style={{ height: 6, background: '#1a1a2e', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pctVal}%`, background: '#f97316', borderRadius: 99 }} />
                      </div>
                    </div>
                  );
                })}
                {!data.byChannel?.length && <div style={{ fontSize: 13, color: '#64748b' }}>No data</div>}
              </div>

              {/* Wastage */}
              <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>🗑️ Top Wastage Items</div>
                {data.wastage?.length ? (
                  data.wastage.map((w, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: '1px solid #1a1a2e', color: '#94a3b8' }}>
                      <span>{w.item_name}</span>
                      <span style={{ color: '#ef4444', fontWeight: 600 }}>{Number(w.qty).toFixed(1)} wasted</span>
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: 13, color: '#64748b' }}>No wastage recorded 🎉</div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
