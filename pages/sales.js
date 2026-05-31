import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');

const CHANNELS = { 'dine-in': '🪑', 'takeaway': '🛍️', 'delivery': '🛵', 'other': '📦' };
const PAYMENTS = { cash: '💵', qr: '📱', card: '💳', bank: '🏦' };

const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [total, setTotal] = useState(0);
  const [date, setDate] = useState(today());
  const [channel, setChannel] = useState('');
  const [payment, setPayment] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams({ date });
    if (channel) params.set('channel', channel);
    if (payment) params.set('payment', payment);
    if (search)  params.set('search', search);
    const r = await fetch(`/api/sales?${params}`);
    const d = await r.json();
    setSales(d.sales || []);
    setTotal(d.total || 0);
    setLoading(false);
  }

  useEffect(() => { load(); }, [date, channel, payment]);

  async function deleteS(id) {
    if (!confirm('Delete this sale?')) return;
    await fetch(`/api/sales/${id}`, { method: 'DELETE' });
    setSelected(null);
    load();
  }

  const dayRev = sales.reduce((s, x) => s + Number(x.total), 0);
  const dayOrders = sales.length;

  return (
    <>
      <Head><title>Sales — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>🧾 Sales</h1>
          <Link href="/sales/new" style={{ background: '#f97316', color: '#fff', padding: '10px 18px', borderRadius: 10, fontWeight: 700, fontSize: 14 }}>+ New Sale</Link>
        </div>

        {/* Filters */}
        <div style={{ background: '#131320', borderRadius: 14, padding: '14px 16px', marginBottom: 16, border: '1px solid #1e1e2e', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={{ padding: '8px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
          <select value={channel} onChange={e => setChannel(e.target.value)}
            style={{ padding: '8px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }}>
            <option value="">All Channels</option>
            <option value="dine-in">Dine In</option>
            <option value="takeaway">Takeaway</option>
            <option value="delivery">Delivery</option>
          </select>
          <select value={payment} onChange={e => setPayment(e.target.value)}
            style={{ padding: '8px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }}>
            <option value="">All Payments</option>
            <option value="cash">Cash</option>
            <option value="qr">QR</option>
            <option value="card">Card</option>
            <option value="bank">Bank Transfer</option>
          </select>
          <input placeholder="Search customer/order..." value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()}
            style={{ flex: 1, minWidth: 160, padding: '8px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
          <button onClick={load} style={{ padding: '8px 16px', background: '#f97316', border: 'none', borderRadius: 8, color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>Search</button>
        </div>

        {/* Summary */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <div style={{ background: '#131320', borderRadius: 12, padding: '12px 16px', border: '1px solid #1e1e2e', flex: 1 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Revenue</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#f97316', marginTop: 4 }}>{Rs(dayRev)}</div>
          </div>
          <div style={{ background: '#131320', borderRadius: 12, padding: '12px 16px', border: '1px solid #1e1e2e', flex: 1 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Orders</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9', marginTop: 4 }}>{dayOrders}</div>
          </div>
          <div style={{ background: '#131320', borderRadius: 12, padding: '12px 16px', border: '1px solid #1e1e2e', flex: 1 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Avg. Order</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9', marginTop: 4 }}>{dayOrders > 0 ? Rs(dayRev / dayOrders) : 'Rs 0'}</div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
        ) : sales.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#64748b' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🧾</div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>No sales for this date</div>
            <Link href="/sales/new" style={{ display: 'inline-block', marginTop: 16, background: '#f97316', color: '#fff', padding: '10px 20px', borderRadius: 10, fontWeight: 700 }}>Record First Sale</Link>
          </div>
        ) : (
          <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden' }}>
            {sales.map((s, i) => (
              <div key={s.id} onClick={() => setSelected(selected?.id === s.id ? null : s)}
                style={{ padding: '14px 18px', borderBottom: i < sales.length - 1 ? '1px solid #1e1e2e' : 'none', cursor: 'pointer', background: selected?.id === s.id ? '#1a1a2e' : 'transparent', transition: 'background 0.1s' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>#{s.order_number || s.id}</span>
                      <span style={{ fontSize: 11, background: 'rgba(249,115,22,0.15)', color: '#f97316', padding: '2px 8px', borderRadius: 20, fontWeight: 600 }}>
                        {CHANNELS[s.channel] || '📦'} {s.channel}
                      </span>
                      <span style={{ fontSize: 11, background: '#1a1a2e', color: '#94a3b8', padding: '2px 8px', borderRadius: 20 }}>
                        {PAYMENTS[s.payment_method] || '💰'} {s.payment_method}
                      </span>
                    </div>
                    {s.customer_name && <div style={{ fontSize: 13, color: '#94a3b8' }}>👤 {s.customer_name}</div>}
                    {s.table_number && <div style={{ fontSize: 12, color: '#64748b' }}>Table {s.table_number}</div>}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#f97316' }}>{Rs(s.total)}</div>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                      {new Date(s.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                {selected?.id === s.id && <SaleDetail id={s.id} onDelete={deleteS} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function SaleDetail({ id, onDelete }) {
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    fetch(`/api/sales/${id}`).then(r => r.json()).then(setDetail);
  }, [id]);

  if (!detail) return <div style={{ padding: '12px 0', color: '#64748b', fontSize: 13 }}>Loading...</div>;

  return (
    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #2a2a3e' }}>
      <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginBottom: 8 }}>ITEMS</div>
      {detail.items?.map((item, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', color: '#94a3b8' }}>
          <span>{item.item_name} × {item.quantity}</span>
          <span style={{ color: '#f1f5f9', fontWeight: 500 }}>Rs {Number(item.total).toLocaleString('en-IN')}</span>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTop: '1px solid #2a2a3e' }}>
        {detail.discount > 0 && <span style={{ fontSize: 12, color: '#64748b' }}>Discount: {Rs(detail.discount)}</span>}
        {detail.tax_amount > 0 && <span style={{ fontSize: 12, color: '#64748b' }}>Tax ({detail.tax_rate}%): {Rs(detail.tax_amount)}</span>}
      </div>
      {detail.notes && <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>Note: {detail.notes}</div>}
      <button onClick={() => onDelete(id)} style={{ marginTop: 10, padding: '6px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, color: '#ef4444', fontSize: 12, cursor: 'pointer' }}>Delete Sale</button>
    </div>
  );
}
