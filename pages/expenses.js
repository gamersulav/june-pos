import { useState, useEffect } from 'react';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);

const FIXED_SUBS = ['Rent', 'Salary', 'Internet', 'Electricity', 'Water', 'Gas', 'Insurance', 'Loan EMI', 'Other Fixed'];
const VARIABLE_SUBS = ['Vegetables', 'Meat', 'Dairy', 'Seafood', 'Fruits', 'Grains', 'Spices', 'Sauces', 'Beverages', 'Packaging', 'Cleaning', 'Maintenance', 'Fuel', 'Marketing', 'Other Variable'];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState({ date: today(), category: '' });
  const [form, setForm] = useState({ category: 'variable', subcategory: 'Vegetables', vendor: '', amount: '', payment_method: 'cash', notes: '', date: today() });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filter.date)     params.set('date', filter.date);
    if (filter.category) params.set('category', filter.category);
    const r = await fetch(`/api/expenses?${params}`);
    setExpenses(await r.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, [filter.date, filter.category]);

  async function save(e) {
    e.preventDefault();
    if (!form.amount || !form.date) { setError('Amount and date required'); return; }
    setSaving(true); setError('');
    const r = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    const d = await r.json();
    if (r.ok) { setShowForm(false); setForm(f => ({ ...f, amount: '', vendor: '', notes: '' })); load(); }
    else setError(d.error || 'Failed');
    setSaving(false);
  }

  async function del(id) {
    if (!confirm('Delete this expense?')) return;
    await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
    load();
  }

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const byCategory = expenses.reduce((acc, e) => {
    const k = e.category;
    acc[k] = (acc[k] || 0) + Number(e.amount);
    return acc;
  }, {});

  const subs = form.category === 'fixed' ? FIXED_SUBS : VARIABLE_SUBS;

  return (
    <>
      <Head><title>Expenses — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 800 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>💸 Expenses</h1>
          <button onClick={() => setShowForm(!showForm)}
            style={{ background: showForm ? '#1a1a2e' : '#f97316', border: showForm ? '1px solid #2a2a3e' : 'none', borderRadius: 10, padding: '10px 18px', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            {showForm ? 'Cancel' : '+ Add Expense'}
          </button>
        </div>

        {/* Add form */}
        {showForm && (
          <form onSubmit={save} style={{ background: '#131320', borderRadius: 16, padding: 20, marginBottom: 16, border: '1px solid #f97316' }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>New Expense</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={LBL}>Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value, subcategory: e.target.value === 'fixed' ? FIXED_SUBS[0] : VARIABLE_SUBS[0] }))} style={SEL}>
                  <option value="fixed">Fixed</option>
                  <option value="variable">Variable</option>
                </select>
              </div>
              <div>
                <label style={LBL}>Subcategory</label>
                <select value={form.subcategory} onChange={e => setForm(f => ({ ...f, subcategory: e.target.value }))} style={SEL}>
                  {subs.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={LBL}>Vendor</label>
                <input value={form.vendor} onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))} placeholder="Supplier name" style={INP} />
              </div>
              <div>
                <label style={LBL}>Amount *</label>
                <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" min="0" step="any" required style={INP} />
              </div>
              <div>
                <label style={LBL}>Payment Method</label>
                <select value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))} style={SEL}>
                  <option value="cash">Cash</option>
                  <option value="qr">QR</option>
                  <option value="card">Card</option>
                  <option value="bank">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label style={LBL}>Date *</label>
                <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required style={INP} />
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={LBL}>Notes</label>
              <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional..." style={INP} />
            </div>
            {error && <div style={{ background: 'rgba(239,68,68,0.1)', borderRadius: 8, padding: '8px 12px', color: '#ef4444', fontSize: 13, marginBottom: 12 }}>{error}</div>}
            <button type="submit" disabled={saving} style={{ padding: '11px 24px', background: '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {saving ? 'Saving...' : 'Save Expense'}
            </button>
          </form>
        )}

        {/* Filters */}
        <div style={{ background: '#131320', borderRadius: 14, padding: '12px 16px', marginBottom: 14, border: '1px solid #1e1e2e', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="date" value={filter.date} onChange={e => setFilter(f => ({ ...f, date: e.target.value }))} style={INP2} />
          <select value={filter.category} onChange={e => setFilter(f => ({ ...f, category: e.target.value }))} style={INP2}>
            <option value="">All Categories</option>
            <option value="fixed">Fixed</option>
            <option value="variable">Variable</option>
          </select>
        </div>

        {/* Summary */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <div style={{ background: '#131320', borderRadius: 12, padding: '12px 16px', border: '1px solid #1e1e2e', flex: 1 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Total</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#ef4444', marginTop: 4 }}>{Rs(total)}</div>
          </div>
          {Object.entries(byCategory).map(([cat, amt]) => (
            <div key={cat} style={{ background: '#131320', borderRadius: 12, padding: '12px 16px', border: '1px solid #1e1e2e', flex: 1 }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>{cat}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9', marginTop: 4 }}>{Rs(amt)}</div>
            </div>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
        ) : expenses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#64748b' }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>💸</div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>No expenses recorded</div>
          </div>
        ) : (
          <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden' }}>
            {expenses.map((e, i) => (
              <div key={e.id} style={{ padding: '14px 18px', borderBottom: i < expenses.length - 1 ? '1px solid #1e1e2e' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>{e.subcategory || e.category}</span>
                    <span style={{ fontSize: 11, background: e.category === 'fixed' ? 'rgba(59,130,246,0.15)' : 'rgba(249,115,22,0.15)', color: e.category === 'fixed' ? '#3b82f6' : '#f97316', padding: '2px 8px', borderRadius: 20, fontWeight: 600 }}>{e.category}</span>
                  </div>
                  {e.vendor && <div style={{ fontSize: 12, color: '#64748b' }}>{e.vendor}</div>}
                  {e.notes && <div style={{ fontSize: 12, color: '#64748b' }}>📝 {e.notes}</div>}
                  <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{e.payment_method} · {e.date}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#ef4444' }}>{Rs(e.amount)}</div>
                  <button onClick={() => del(e.id)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 14, padding: '4px' }}>🗑</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

const LBL = { fontSize: 11, color: '#64748b', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase' };
const INP = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14, outline: 'none' };
const SEL = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 };
const INP2 = { padding: '8px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 };
