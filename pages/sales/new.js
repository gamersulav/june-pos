import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);
const EMPTY = () => ({ id: Date.now(), item_name: '', quantity: '1', unit_price: '', cost_price: '0', menu_item_id: null });

export default function NewSale() {
  const router = useRouter();
  const [menuItems, setMenuItems] = useState([]);
  const [channel, setChannel] = useState('dine-in');
  const [payment, setPayment] = useState('cash');
  const [tableNo, setTableNo] = useState('');
  const [customer, setCustomer] = useState('');
  const [date, setDate] = useState(today());
  const [items, setItems] = useState([EMPTY()]);
  const [discount, setDiscount] = useState('');
  const [taxRate, setTaxRate] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [picker, setPicker] = useState(null);
  const [pickerSearch, setPickerSearch] = useState('');

  useEffect(() => {
    fetch('/api/settings').then(r => r.ok ? r.json() : {}).then(d => { if (d.tax_rate) setTaxRate(String(d.tax_rate)); }).catch(() => {});
    fetch('/api/menu').then(r => r.json()).then(setMenuItems).catch(() => {});
  }, []);

  const subtotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0);
  const discAmt  = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const taxAmt   = ((subtotal - discAmt) * (Number(taxRate) || 0)) / 100;
  const total    = subtotal - discAmt + taxAmt;

  function updateItem(idx, key, val) {
    setItems(prev => prev.map((it, i) => i === idx ? { ...it, [key]: val } : it));
  }

  function pickMenu(idx, m) {
    setItems(prev => prev.map((it, i) => i === idx
      ? { ...it, item_name: m.name, unit_price: String(m.selling_price), cost_price: String(m.food_cost || 0), menu_item_id: m.id }
      : it));
    setPicker(null);
    setPickerSearch('');
  }

  async function submit(e) {
    e.preventDefault();
    const valid = items.filter(i => i.item_name && Number(i.quantity) > 0 && Number(i.unit_price) >= 0);
    if (!valid.length) { setError('Add at least one item'); return; }
    setSaving(true); setError('');
    const r = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, channel, payment_method: payment, table_number: tableNo, customer_name: customer, items: valid, discount: discAmt, tax_rate: Number(taxRate), notes }),
    });
    const d = await r.json();
    if (r.ok) router.push('/sales');
    else { setError(d.error || 'Failed'); setSaving(false); }
  }

  const filteredMenu = menuItems.filter(m => m.active && (!pickerSearch || m.name.toLowerCase().includes(pickerSearch.toLowerCase())));
  const byCategory   = filteredMenu.reduce((acc, m) => { (acc[m.category] = acc[m.category] || []).push(m); return acc; }, {});

  return (
    <>
      <Head><title>New Sale — June POS</title></Head>
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 0 40px' }}>
        {/* Header */}
        <div style={{ background: 'linear-gradient(135deg, #0d0d18 0%, #1a1a2e 100%)', padding: '20px 20px 16px', borderBottom: '1px solid #1e1e2e', position: 'sticky', top: 0, zIndex: 10 }}>
          <button onClick={() => router.back()} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 14, cursor: 'pointer', marginBottom: 8, padding: 0 }}>← Back</button>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9' }}>🧾 New Sale</h1>
        </div>

        <form onSubmit={submit} style={{ padding: '16px' }}>
          {/* Channel + Payment */}
          <div style={{ background: '#131320', borderRadius: 16, padding: 16, marginBottom: 12, border: '1px solid #1e1e2e' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Channel</label>
                <select value={channel} onChange={e => setChannel(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }}>
                  <option value="dine-in">🪑 Dine In</option>
                  <option value="takeaway">🛍️ Takeaway</option>
                  <option value="delivery">🛵 Delivery</option>
                  <option value="other">📦 Other</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Payment</label>
                <select value={payment} onChange={e => setPayment(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }}>
                  <option value="cash">💵 Cash</option>
                  <option value="qr">📱 QR</option>
                  <option value="card">💳 Card</option>
                  <option value="bank">🏦 Bank</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              {channel === 'dine-in' && (
                <div>
                  <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Table #</label>
                  <input value={tableNo} onChange={e => setTableNo(e.target.value)} placeholder="e.g. T1"
                    style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
                </div>
              )}
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Customer</label>
                <input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Optional"
                  style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
              </div>
            </div>
          </div>

          {/* Items */}
          <div style={{ background: '#131320', borderRadius: 16, padding: 16, marginBottom: 12, border: '1px solid #1e1e2e' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Items</span>
              <button type="button" onClick={() => setItems(p => [...p, EMPTY()])}
                style={{ background: '#f97316', border: 'none', borderRadius: 8, padding: '5px 14px', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>+ Add</button>
            </div>

            {items.map((item, idx) => (
              <div key={item.id} style={{ borderBottom: idx < items.length - 1 ? '1px solid #1e1e2e' : 'none', paddingBottom: 12, marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <input placeholder="Item name *" value={item.item_name} onChange={e => updateItem(idx, 'item_name', e.target.value)}
                    style={{ flex: 1, padding: '9px 10px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
                  {menuItems.length > 0 && (
                    <button type="button" onClick={() => { setPicker(idx); setPickerSearch(''); }}
                      style={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, padding: '0 10px', fontSize: 14, cursor: 'pointer', color: '#94a3b8' }}>📋</button>
                  )}
                  {items.length > 1 && (
                    <button type="button" onClick={() => setItems(p => p.filter((_, i) => i !== idx))}
                      style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 8, padding: '0 10px', fontSize: 14, cursor: 'pointer', color: '#ef4444' }}>✕</button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 6, alignItems: 'center' }}>
                  <input type="number" placeholder="Qty" value={item.quantity} min="0.01" step="any" onChange={e => updateItem(idx, 'quantity', e.target.value)}
                    style={{ padding: '9px 10px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
                  <input type="number" placeholder="Price" value={item.unit_price} min="0" step="any" onChange={e => updateItem(idx, 'unit_price', e.target.value)}
                    style={{ padding: '9px 10px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
                  <input type="number" placeholder="Cost" value={item.cost_price} min="0" step="any" onChange={e => updateItem(idx, 'cost_price', e.target.value)}
                    style={{ padding: '9px 10px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#64748b', fontSize: 13 }} />
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#f97316', minWidth: 64, textAlign: 'right' }}>
                    {Rs((Number(item.quantity) || 0) * (Number(item.unit_price) || 0))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div style={{ background: '#131320', borderRadius: 16, padding: 16, marginBottom: 12, border: '1px solid #1e1e2e' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Discount (Rs)</label>
                <input type="number" value={discount} onChange={e => setDiscount(e.target.value)} placeholder="0" min="0"
                  style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Tax Rate (%)</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="number" value={taxRate} onChange={e => setTaxRate(e.target.value)} placeholder="0" min="0"
                    style={{ flex: 1, padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
                  <button type="button" onClick={() => setTaxRate('13')} style={{ padding: '0 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#94a3b8', fontSize: 12, cursor: 'pointer' }}>13%</button>
                </div>
              </div>
            </div>
            <div style={{ borderTop: '1px solid #1e1e2e', paddingTop: 12 }}>
              {discAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#64748b', marginBottom: 4 }}><span>Subtotal</span><span>{Rs(subtotal)}</span></div>}
              {discAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#22c55e', marginBottom: 4 }}><span>Discount</span><span>-{Rs(discAmt)}</span></div>}
              {taxAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#64748b', marginBottom: 4 }}><span>Tax ({taxRate}%)</span><span>{Rs(taxAmt)}</span></div>}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 800, color: '#f97316', marginTop: 4 }}>
                <span>Total</span><span>{Rs(total)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div style={{ background: '#131320', borderRadius: 16, padding: 16, marginBottom: 16, border: '1px solid #1e1e2e' }}>
            <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Notes</label>
            <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional..."
              style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
          </div>

          {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: '10px 14px', color: '#ef4444', fontSize: 13, marginBottom: 12 }}>{error}</div>}

          <button type="submit" disabled={saving}
            style={{ width: '100%', padding: 16, background: saving ? '#64748b' : '#f97316', border: 'none', borderRadius: 14, color: '#fff', fontSize: 16, fontWeight: 800, cursor: saving ? 'default' : 'pointer' }}>
            {saving ? 'Saving...' : `Save Sale — ${Rs(total)}`}
          </button>
        </form>

        {/* Menu Picker Modal */}
        {picker !== null && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}>
            <div style={{ background: '#131320', borderRadius: '20px 20px 0 0', width: '100%', maxWidth: 560, margin: '0 auto', maxHeight: '75vh', display: 'flex', flexDirection: 'column', border: '1px solid #1e1e2e' }}>
              <div style={{ padding: '16px', borderBottom: '1px solid #1e1e2e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 16 }}>Pick Menu Item</span>
                <button onClick={() => setPicker(null)} style={{ background: '#1a1a2e', border: 'none', borderRadius: 8, padding: '6px 12px', color: '#94a3b8', cursor: 'pointer' }}>✕</button>
              </div>
              <div style={{ padding: '10px 16px', borderBottom: '1px solid #1e1e2e' }}>
                <input autoFocus placeholder="Search..." value={pickerSearch} onChange={e => setPickerSearch(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {Object.entries(byCategory).map(([cat, mItems]) => (
                  <div key={cat}>
                    <div style={{ padding: '8px 16px 4px', fontSize: 10, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{cat}</div>
                    {mItems.map(m => (
                      <div key={m.id} onClick={() => pickMenu(picker, m)}
                        style={{ padding: '12px 16px', borderBottom: '1px solid #1a1a2e', display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{m.name}</div>
                          {m.food_cost > 0 && <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>Cost: {Rs(m.food_cost)} · Margin: {m.margin}%</div>}
                        </div>
                        <div style={{ fontWeight: 700, color: '#f97316', fontSize: 15 }}>{Rs(m.selling_price)}</div>
                      </div>
                    ))}
                  </div>
                ))}
                {filteredMenu.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No items found</div>}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
