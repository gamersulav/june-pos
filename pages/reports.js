import { useState } from 'react';
import Head from 'next/head';

const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);
const thisMonth = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 7);
const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');

function ReportCard({ icon, title, description, onGenerate, loading }) {
  return (
    <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e' }}>
      <div style={{ fontSize: 28, marginBottom: 10 }}>{icon}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9', marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>{description}</div>
      <button onClick={onGenerate} disabled={loading}
        style={{ padding: '9px 18px', background: '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 600, fontSize: 13, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
        {loading ? 'Generating...' : 'Generate Report'}
      </button>
    </div>
  );
}

export default function Reports() {
  const [dateFrom, setDateFrom] = useState(today().slice(0, 7) + '-01');
  const [dateTo, setDateTo]   = useState(today());
  const [loading, setLoading] = useState('');
  const [report, setReport]   = useState(null);

  async function generateSales() {
    setLoading('sales'); setReport(null);
    const r = await fetch(`/api/sales?date=${dateFrom}&limit=500`);
    const d = await r.json();
    setReport({ type: 'sales', data: d });
    setLoading('');
  }

  async function generatePnl() {
    setLoading('pnl'); setReport(null);
    const r = await fetch(`/api/pnl?period=month&date=${dateFrom}`);
    const d = await r.json();
    setReport({ type: 'pnl', data: d });
    setLoading('');
  }

  async function generateExpenses() {
    setLoading('expenses'); setReport(null);
    const params = new URLSearchParams({ month: dateFrom.slice(0, 7) });
    const r = await fetch(`/api/expenses?${params}`);
    const d = await r.json();
    setReport({ type: 'expenses', data: d });
    setLoading('');
  }

  async function generateInventory() {
    setLoading('inventory'); setReport(null);
    const r = await fetch('/api/inventory');
    const d = await r.json();
    setReport({ type: 'inventory', data: d });
    setLoading('');
  }

  function printReport() {
    window.print();
  }

  return (
    <>
      <Head><title>Reports — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 900 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>📋 Reports</h1>

        {/* Date filter */}
        <div style={{ background: '#131320', borderRadius: 14, padding: '14px 18px', border: '1px solid #1e1e2e', marginBottom: 20, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Period:</div>
          <div>
            <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>FROM</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              style={{ padding: '8px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>TO</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              style={{ padding: '8px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
          </div>
          <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
            {[
              { label: 'Today', from: today(), to: today() },
              { label: 'This Month', from: today().slice(0,7)+'-01', to: today() },
              { label: 'Last Month', from: '', to: '' },
            ].map(p => p.from ? (
              <button key={p.label} onClick={() => { setDateFrom(p.from); setDateTo(p.to); }}
                style={{ padding: '7px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#94a3b8', fontSize: 12, cursor: 'pointer' }}>
                {p.label}
              </button>
            ) : null)}
          </div>
        </div>

        {/* Report cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
          <ReportCard icon="🧾" title="Sales Report" description="All sales, orders, revenue by channel and payment method" onGenerate={generateSales} loading={loading === 'sales'} />
          <ReportCard icon="📊" title="P&L Report" description="Revenue, COGS, expenses, and net profit for selected period" onGenerate={generatePnl} loading={loading === 'pnl'} />
          <ReportCard icon="💸" title="Expense Report" description="All expenses grouped by category and subcategory" onGenerate={generateExpenses} loading={loading === 'expenses'} />
          <ReportCard icon="📦" title="Inventory Report" description="Current stock levels, values, and low stock alerts" onGenerate={generateInventory} loading={loading === 'inventory'} />
        </div>

        {/* Report display */}
        {report && (
          <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #1e1e2e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 14, fontWeight: 700, textTransform: 'capitalize' }}>{report.type} Report</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={printReport} style={{ padding: '7px 14px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#94a3b8', fontSize: 12, cursor: 'pointer' }}>🖨️ Print</button>
                <button onClick={() => {
                  const json = JSON.stringify(report.data, null, 2);
                  const blob = new Blob([json], { type: 'application/json' });
                  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
                  a.download = `${report.type}-report-${dateFrom}.json`; a.click();
                }} style={{ padding: '7px 14px', background: '#f97316', border: 'none', borderRadius: 8, color: '#fff', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>⬇ Export JSON</button>
              </div>
            </div>

            <div style={{ padding: 20 }}>
              {report.type === 'sales' && <SalesReport data={report.data} />}
              {report.type === 'pnl'   && <PnLReport   data={report.data} />}
              {report.type === 'expenses'  && <ExpReport  data={report.data} />}
              {report.type === 'inventory' && <InvReport  data={report.data} />}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function SalesReport({ data }) {
  const sales = data?.sales || [];
  const total = sales.reduce((s, x) => s + Number(x.total), 0);
  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 800, color: '#f97316', marginBottom: 16 }}>Revenue: {Rs(total)} ({sales.length} orders)</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ background: '#1a1a2e' }}>
          {['Order#','Date','Channel','Payment','Customer','Total'].map(h => <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, borderBottom: '1px solid #2a2a3e' }}>{h}</th>)}
        </tr></thead>
        <tbody>{sales.map(s => (
          <tr key={s.id} style={{ borderBottom: '1px solid #1a1a2e' }}>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>#{s.order_number || s.id}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{s.date}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8', textTransform: 'capitalize' }}>{s.channel}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8', textTransform: 'capitalize' }}>{s.payment_method}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{s.customer_name || '—'}</td>
            <td style={{ padding: '9px 12px', color: '#f97316', fontWeight: 700 }}>{Rs(s.total)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function PnLReport({ data }) {
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Revenue',     value: Rs(data.revenue),     color: '#f97316' },
          { label: 'Gross Profit',value: Rs(data.grossProfit), color: '#22c55e' },
          { label: 'Net Profit',  value: Rs(data.netProfit),   color: data.netProfit >= 0 ? '#22c55e' : '#ef4444' },
        ].map(c => (
          <div key={c.label} style={{ background: '#1a1a2e', borderRadius: 10, padding: '14px' }}>
            <div style={{ fontSize: 11, color: '#64748b' }}>{c.label}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: c.color, marginTop: 4 }}>{c.value}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 8, fontWeight: 600 }}>Expense Breakdown</div>
      {data.expenses?.breakdown?.map((e, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #1a1a2e', fontSize: 13, color: '#94a3b8' }}>
          <span>{e.subcategory || e.category}</span>
          <span style={{ color: '#ef4444', fontWeight: 600 }}>{Rs(e.total)}</span>
        </div>
      ))}
    </div>
  );
}

function ExpReport({ data }) {
  const rows = Array.isArray(data) ? data : [];
  const total = rows.reduce((s, e) => s + Number(e.amount), 0);
  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 800, color: '#ef4444', marginBottom: 16 }}>Total: {Rs(total)}</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ background: '#1a1a2e' }}>
          {['Date','Category','Subcategory','Vendor','Payment','Amount'].map(h => <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, borderBottom: '1px solid #2a2a3e' }}>{h}</th>)}
        </tr></thead>
        <tbody>{rows.map(e => (
          <tr key={e.id} style={{ borderBottom: '1px solid #1a1a2e' }}>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{e.date}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{e.category}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{e.subcategory}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{e.vendor || '—'}</td>
            <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{e.payment_method}</td>
            <td style={{ padding: '9px 12px', color: '#ef4444', fontWeight: 700 }}>{Rs(e.amount)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function InvReport({ data }) {
  const rows = Array.isArray(data) ? data : [];
  const lowStock = rows.filter(i => Number(i.current_stock) <= Number(i.reorder_level));
  return (
    <div>
      {lowStock.length > 0 && <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: '10px 14px', marginBottom: 16, color: '#ef4444', fontSize: 13 }}>⚠️ {lowStock.length} items below reorder level</div>}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ background: '#1a1a2e' }}>
          {['Item','Category','Unit','Cost/Unit','Stock','Reorder','Value','Status'].map(h => <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, borderBottom: '1px solid #2a2a3e' }}>{h}</th>)}
        </tr></thead>
        <tbody>{rows.map(i => {
          const isLow = Number(i.current_stock) <= Number(i.reorder_level);
          return (
            <tr key={i.id} style={{ borderBottom: '1px solid #1a1a2e' }}>
              <td style={{ padding: '9px 12px', color: '#f1f5f9', fontWeight: 500 }}>{i.name}</td>
              <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{i.category}</td>
              <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{i.unit}</td>
              <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{Rs(i.cost_per_unit)}</td>
              <td style={{ padding: '9px 12px', color: isLow ? '#ef4444' : '#22c55e', fontWeight: 600 }}>{Number(i.current_stock).toFixed(1)}</td>
              <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{i.reorder_level}</td>
              <td style={{ padding: '9px 12px', color: '#f97316', fontWeight: 600 }}>{Rs(Number(i.current_stock) * Number(i.cost_per_unit))}</td>
              <td style={{ padding: '9px 12px' }}><span style={{ fontSize: 11, background: isLow ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)', color: isLow ? '#ef4444' : '#22c55e', padding: '2px 8px', borderRadius: 20, fontWeight: 700 }}>{isLow ? 'LOW' : 'OK'}</span></td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}
