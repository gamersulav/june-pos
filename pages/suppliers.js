import { useState, useEffect } from 'react';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [txForm, setTxForm] = useState({ type: 'purchase', amount: '', notes: '', date: today() });
  const [form, setForm] = useState({ name: '', contact_person: '', phone: '', products_supplied: '', notes: '' });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setSuppliers(await fetch('/api/suppliers').then(r => r.json()));
    setLoading(false);
  }

  async function loadDetail(id) {
    const d = await fetch(`/api/suppliers/${id}`).then(r => r.json());
    setDetail(d);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => { if (selected) loadDetail(selected); }, [selected]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    await fetch('/api/suppliers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    setSaving(false); setShowForm(false); setForm({ name: '', contact_person: '', phone: '', products_supplied: '', notes: '' }); load();
  }

  async function saveTx(e) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/suppliers/${selected}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...txForm, amount: Number(txForm.amount) }) });
    setSaving(false); setTxForm({ type: 'purchase', amount: '', notes: '', date: today() }); loadDetail(selected); load();
  }

  const totalPayable = suppliers.reduce((s, x) => s + Number(x.outstanding_balance), 0);

  return (
    <>
      <Head><title>Suppliers — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>🚚 Suppliers</h1>
          <button onClick={() => setShowForm(!showForm)} style={{ background: '#f97316', border: 'none', borderRadius: 10, padding: '10px 18px', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            + Add Supplier
          </button>
        </div>

        {/* Summary */}
        <div style={{ background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)', borderRadius: 12, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 14, color: '#94a3b8' }}>Total Outstanding Payables</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#f97316' }}>{Rs(totalPayable)}</div>
        </div>

        {/* Add form */}
        {showForm && (
          <form onSubmit={save} style={{ background: '#131320', borderRadius: 16, padding: 20, marginBottom: 16, border: '1px solid #f97316' }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>New Supplier</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={LBL}>Supplier Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Nepal Fresh Farms" style={INP} />
              </div>
              <div>
                <label style={LBL}>Contact Person</label>
                <input value={form.contact_person} onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} style={INP} />
              </div>
              <div>
                <label style={LBL}>Phone</label>
                <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} style={INP} />
              </div>
              <div>
                <label style={LBL}>Products Supplied</label>
                <input value={form.products_supplied} onChange={e => setForm(f => ({ ...f, products_supplied: e.target.value }))} placeholder="e.g. Vegetables, Dairy" style={INP} />
              </div>
            </div>
            <button type="submit" disabled={saving} style={{ padding: '10px 24px', background: '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {saving ? 'Saving...' : 'Add Supplier'}
            </button>
          </form>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 1fr' : '1fr', gap: 16 }}>
          {/* List */}
          <div>
            {loading ? <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div> : (
              <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden' }}>
                {suppliers.map((s, i) => (
                  <div key={s.id} onClick={() => setSelected(selected === s.id ? null : s.id)}
                    style={{ padding: '16px 18px', borderBottom: i < suppliers.length - 1 ? '1px solid #1e1e2e' : 'none', cursor: 'pointer', background: selected === s.id ? '#1a1a2e' : 'transparent' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>{s.name}</div>
                        {s.contact_person && <div style={{ fontSize: 12, color: '#64748b' }}>👤 {s.contact_person}</div>}
                        {s.phone && <div style={{ fontSize: 12, color: '#64748b' }}>📞 {s.phone}</div>}
                        {s.products_supplied && <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>📦 {s.products_supplied}</div>}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Outstanding</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: Number(s.outstanding_balance) > 0 ? '#f97316' : '#22c55e' }}>
                          {Rs(s.outstanding_balance)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Detail panel */}
          {selected && detail && (
            <div>
              <div style={{ background: '#131320', borderRadius: 16, padding: 20, border: '1px solid #1e1e2e', marginBottom: 12 }}>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Record Transaction</div>
                <form onSubmit={saveTx}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={LBL}>Type</label>
                      <select value={txForm.type} onChange={e => setTxForm(f => ({ ...f, type: e.target.value }))} style={SEL}>
                        <option value="purchase">Purchase</option>
                        <option value="payment">Payment</option>
                      </select>
                    </div>
                    <div>
                      <label style={LBL}>Amount</label>
                      <input type="number" value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} required min="0" placeholder="0" style={INP} />
                    </div>
                    <div>
                      <label style={LBL}>Date</label>
                      <input type="date" value={txForm.date} onChange={e => setTxForm(f => ({ ...f, date: e.target.value }))} required style={INP} />
                    </div>
                    <div>
                      <label style={LBL}>Notes</label>
                      <input value={txForm.notes} onChange={e => setTxForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional" style={INP} />
                    </div>
                  </div>
                  <button type="submit" disabled={saving} style={{ width: '100%', padding: '10px', background: txForm.type === 'payment' ? '#22c55e' : '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                    {saving ? 'Saving...' : (txForm.type === 'payment' ? '💵 Record Payment' : '📦 Record Purchase')}
                  </button>
                </form>
              </div>

              <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid #1e1e2e', fontSize: 13, fontWeight: 700, color: '#64748b' }}>Transaction History</div>
                {detail.transactions?.length === 0 && <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: 13 }}>No transactions yet</div>}
                {detail.transactions?.map((tx, i) => (
                  <div key={tx.id} style={{ padding: '12px 18px', borderBottom: i < detail.transactions.length - 1 ? '1px solid #1e1e2e' : 'none', display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: tx.type === 'payment' ? '#22c55e' : '#f97316', textTransform: 'capitalize' }}>{tx.type}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{tx.date} {tx.notes && `· ${tx.notes}`}</div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: tx.type === 'payment' ? '#22c55e' : '#ef4444' }}>
                      {tx.type === 'payment' ? '-' : '+'}{Rs(tx.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const LBL = { fontSize: 11, color: '#64748b', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase' };
const INP = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14, outline: 'none' };
const SEL = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 };
