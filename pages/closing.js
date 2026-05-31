import { useState, useEffect } from 'react';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);

export default function Closing() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(today());
  const [openingCash, setOpeningCash] = useState('');
  const [actualCash, setActualCash] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  async function load() {
    setLoading(true);
    const r = await fetch(`/api/closing?date=${date}`);
    const d = await r.json();
    setData(d);
    if (d.existing) {
      setOpeningCash(String(d.existing.opening_cash));
      setActualCash(String(d.existing.actual_cash));
      setNotes(d.existing.notes || '');
      setResult({ expected: d.existing.expected_closing, difference: d.existing.difference });
    } else {
      setOpeningCash(''); setActualCash(''); setNotes(''); setResult(null);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, [date]);

  const open = Number(openingCash) || 0;
  const expectedCash = open + (data?.cashSales || 0) - (data?.cashExpenses || 0);
  const diffPreview = (Number(actualCash) || 0) - expectedCash;

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    const r = await fetch('/api/closing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, opening_cash: open, actual_cash: Number(actualCash) || 0, notes }),
    });
    const d = await r.json();
    if (r.ok) { setResult(d); load(); }
    setSaving(false);
  }

  return (
    <>
      <Head><title>Cash Closing — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 680 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>🏦 Daily Cash Closing</h1>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={{ padding: '8px 12px', background: '#131320', border: '1px solid #1e1e2e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
        ) : (
          <>
            {/* Day summary */}
            <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e', marginBottom: 20 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#64748b', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Day Summary — {date}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                <div style={{ background: '#1a1a2e', borderRadius: 10, padding: '14px' }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Total Revenue</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#f97316' }}>{Rs(data?.totalRevenue)}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{data?.totalOrders} orders</div>
                </div>
                <div style={{ background: '#1a1a2e', borderRadius: 10, padding: '14px' }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Total Expenses</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#ef4444' }}>{Rs(data?.totalExpenses)}</div>
                </div>
                <div style={{ background: '#1a1a2e', borderRadius: 10, padding: '14px' }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Cash Sales</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#22c55e' }}>{Rs(data?.cashSales)}</div>
                </div>
                <div style={{ background: '#1a1a2e', borderRadius: 10, padding: '14px' }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Cash Expenses</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#ef4444' }}>{Rs(data?.cashExpenses)}</div>
                </div>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={submit} style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e', marginBottom: 20 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 }}>Cash Count</div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
                <div>
                  <label style={LBL}>Opening Cash (Rs)</label>
                  <input type="number" value={openingCash} onChange={e => setOpeningCash(e.target.value)} placeholder="0" min="0" step="any" style={INP} />
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Cash in drawer at start of day</div>
                </div>
                <div>
                  <label style={LBL}>Actual Cash Count (Rs)</label>
                  <input type="number" value={actualCash} onChange={e => setActualCash(e.target.value)} placeholder="0" min="0" step="any" style={INP} />
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Physical cash in drawer now</div>
                </div>
              </div>

              {/* Live calculation */}
              <div style={{ background: '#0a0a0f', borderRadius: 12, padding: 16, marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, color: '#94a3b8' }}>
                  <span>Opening Cash</span><span>{Rs(open)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, color: '#22c55e' }}>
                  <span>+ Cash Sales</span><span>+ {Rs(data?.cashSales)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13, color: '#ef4444' }}>
                  <span>- Cash Expenses</span><span>- {Rs(data?.cashExpenses)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid #1e1e2e', fontSize: 15, fontWeight: 700 }}>
                  <span style={{ color: '#64748b' }}>Expected Cash</span>
                  <span style={{ color: '#f97316' }}>{Rs(expectedCash)}</span>
                </div>

                {actualCash && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, padding: '12px', background: diffPreview > 0 ? 'rgba(34,197,94,0.1)' : diffPreview < 0 ? 'rgba(239,68,68,0.1)' : 'rgba(249,115,22,0.1)', borderRadius: 10 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>
                      {diffPreview > 0 ? '🟢 Surplus' : diffPreview < 0 ? '🔴 Shortage' : '✅ Balanced'}
                    </span>
                    <span style={{ fontSize: 18, fontWeight: 800, color: diffPreview > 0 ? '#22c55e' : diffPreview < 0 ? '#ef4444' : '#f97316' }}>
                      {diffPreview >= 0 ? '+' : ''}{Rs(diffPreview)}
                    </span>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={LBL}>Notes</label>
                <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Rs 200 given to kitchen staff" style={INP} />
              </div>

              <button type="submit" disabled={saving}
                style={{ width: '100%', padding: 14, background: saving ? '#64748b' : '#f97316', border: 'none', borderRadius: 12, color: '#fff', fontSize: 16, fontWeight: 800, cursor: 'pointer' }}>
                {saving ? 'Saving...' : (data?.existing ? 'Update Closing' : 'Save Closing')}
              </button>
            </form>

            {result && (
              <div style={{ background: result.difference > 100 ? 'rgba(34,197,94,0.08)' : result.difference < -100 ? 'rgba(239,68,68,0.08)' : 'rgba(249,115,22,0.08)', border: `1px solid ${result.difference > 100 ? 'rgba(34,197,94,0.3)' : result.difference < -100 ? 'rgba(239,68,68,0.3)' : 'rgba(249,115,22,0.3)'}`, borderRadius: 16, padding: 20, textAlign: 'center' }}>
                <div style={{ fontSize: 28 }}>{result.difference > 100 ? '🟢' : result.difference < -100 ? '🔴' : '✅'}</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 8, color: '#f1f5f9' }}>Closing Saved</div>
                <div style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
                  Expected: {Rs(result.expected)} · Difference: {result.difference >= 0 ? '+' : ''}{Rs(result.difference)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

const LBL = { fontSize: 11, color: '#64748b', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase' };
const INP = { width: '100%', padding: '12px 14px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 15, outline: 'none' };
