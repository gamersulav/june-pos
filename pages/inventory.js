import { useState, useEffect } from 'react';
import Head from 'next/head';

const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);
const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');

const CATEGORIES = ['raw','meat','dairy','vegetables','grains','bakery','sauces','spices','beverages','packaging','supplies','other'];

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [moveModal, setMoveModal] = useState(null);
  const [editItem, setEditItem] = useState(null);

  const [form, setForm] = useState({ name: '', category: 'raw', unit: 'kg', cost_per_unit: '', current_stock: '', reorder_level: '' });
  const [moveForm, setMoveForm] = useState({ type: 'in', quantity: '', cost_per_unit: '', notes: '', date: today() });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const r = await fetch('/api/inventory');
    setItems(await r.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function saveItem(e) {
    e.preventDefault();
    setSaving(true);
    const url = editItem ? `/api/inventory/${editItem.id}` : '/api/inventory';
    const method = editItem ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, cost_per_unit: Number(form.cost_per_unit), current_stock: Number(form.current_stock), reorder_level: Number(form.reorder_level) }) });
    setShowAdd(false); setEditItem(null); setForm({ name: '', category: 'raw', unit: 'kg', cost_per_unit: '', current_stock: '', reorder_level: '' });
    setSaving(false); load();
  }

  async function saveMove(e) {
    e.preventDefault();
    setSaving(true);
    await fetch('/api/inventory/movement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_id: moveModal.id, ...moveForm, quantity: Number(moveForm.quantity), cost_per_unit: Number(moveForm.cost_per_unit || 0) }),
    });
    setSaving(false); setMoveModal(null); setMoveForm({ type: 'in', quantity: '', cost_per_unit: '', notes: '', date: today() }); load();
  }

  function openEdit(item) {
    setEditItem(item);
    setForm({ name: item.name, category: item.category, unit: item.unit, cost_per_unit: String(item.cost_per_unit), current_stock: String(item.current_stock), reorder_level: String(item.reorder_level) });
    setShowAdd(true);
  }

  const filtered = items.filter(it =>
    (!search || it.name.toLowerCase().includes(search.toLowerCase())) &&
    (!catFilter || it.category === catFilter)
  );
  const lowStock = items.filter(it => Number(it.current_stock) <= Number(it.reorder_level));

  return (
    <>
      <Head><title>Inventory — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>📦 Inventory</h1>
          <button onClick={() => { setShowAdd(true); setEditItem(null); setForm({ name: '', category: 'raw', unit: 'kg', cost_per_unit: '', current_stock: '', reorder_level: '' }); }}
            style={{ background: '#f97316', border: 'none', borderRadius: 10, padding: '10px 18px', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            + Add Item
          </button>
        </div>

        {/* Low stock alert */}
        {lowStock.length > 0 && (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, padding: '12px 16px', marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#ef4444', marginBottom: 8 }}>⚠️ Low Stock Alert ({lowStock.length} items)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {lowStock.map(it => (
                <span key={it.id} style={{ fontSize: 12, background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '3px 10px', borderRadius: 20 }}>
                  {it.name} ({it.current_stock} {it.unit})
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Add/Edit form */}
        {showAdd && (
          <form onSubmit={saveItem} style={{ background: '#131320', borderRadius: 16, padding: 20, marginBottom: 16, border: '1px solid #f97316' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 15, fontWeight: 700 }}>{editItem ? 'Edit Item' : 'New Inventory Item'}</span>
              <button type="button" onClick={() => { setShowAdd(false); setEditItem(null); }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={LBL}>Item Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Chicken Breast" style={INP} />
              </div>
              <div>
                <label style={LBL}>Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={SEL}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={LBL}>Unit</label>
                <select value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} style={SEL}>
                  {['kg','g','L','ml','pcs','dozen','box','bag','bottle'].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label style={LBL}>Cost/Unit (Rs)</label>
                <input type="number" value={form.cost_per_unit} onChange={e => setForm(f => ({ ...f, cost_per_unit: e.target.value }))} placeholder="0" min="0" step="any" style={INP} />
              </div>
              <div>
                <label style={LBL}>Current Stock</label>
                <input type="number" value={form.current_stock} onChange={e => setForm(f => ({ ...f, current_stock: e.target.value }))} placeholder="0" min="0" step="any" style={INP} />
              </div>
              <div>
                <label style={LBL}>Reorder Level</label>
                <input type="number" value={form.reorder_level} onChange={e => setForm(f => ({ ...f, reorder_level: e.target.value }))} placeholder="0" min="0" step="any" style={INP} />
              </div>
            </div>
            <button type="submit" disabled={saving} style={{ padding: '10px 24px', background: '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {saving ? 'Saving...' : (editItem ? 'Update Item' : 'Add Item')}
            </button>
          </form>
        )}

        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <input placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 160, padding: '9px 12px', background: '#131320', border: '1px solid #1e1e2e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }} />
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
            style={{ padding: '9px 12px', background: '#131320', border: '1px solid #1e1e2e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 }}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {filtered.map(item => {
              const isLow = Number(item.current_stock) <= Number(item.reorder_level);
              return (
                <div key={item.id} style={{ background: '#131320', borderRadius: 14, padding: '16px', border: `1px solid ${isLow ? 'rgba(239,68,68,0.3)' : '#1e1e2e'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9' }}>{item.name}</div>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 2, textTransform: 'capitalize' }}>{item.category}</div>
                    </div>
                    {isLow && <span style={{ fontSize: 10, background: 'rgba(239,68,68,0.15)', color: '#ef4444', padding: '2px 8px', borderRadius: 20, fontWeight: 700 }}>LOW</span>}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Stock</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: isLow ? '#ef4444' : '#22c55e' }}>{Number(item.current_stock).toFixed(1)} {item.unit}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Cost/unit</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>{Rs(item.cost_per_unit)}</div>
                    </div>
                  </div>

                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 12 }}>
                    Reorder at: {item.reorder_level} {item.unit} · Value: {Rs(Number(item.current_stock) * Number(item.cost_per_unit))}
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => { setMoveModal(item); setMoveForm({ type: 'in', quantity: '', cost_per_unit: String(item.cost_per_unit), notes: '', date: today() }); }}
                      style={{ flex: 1, padding: '7px', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 8, color: '#22c55e', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                      Stock In
                    </button>
                    <button onClick={() => { setMoveModal(item); setMoveForm({ type: 'out', quantity: '', cost_per_unit: '0', notes: '', date: today() }); }}
                      style={{ flex: 1, padding: '7px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, color: '#ef4444', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                      Stock Out
                    </button>
                    <button onClick={() => openEdit(item)}
                      style={{ padding: '7px 10px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#94a3b8', fontSize: 12, cursor: 'pointer' }}>
                      ✏️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Movement Modal */}
      {moveModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <form onSubmit={saveMove} style={{ background: '#131320', borderRadius: 16, padding: 24, width: '100%', maxWidth: 420, border: '1px solid #1e1e2e' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <span style={{ fontSize: 16, fontWeight: 700 }}>Stock Movement — {moveModal.name}</span>
              <button type="button" onClick={() => setMoveModal(null)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={LBL}>Type</label>
                <select value={moveForm.type} onChange={e => setMoveForm(f => ({ ...f, type: e.target.value }))} style={SEL}>
                  <option value="in">Stock In</option>
                  <option value="out">Stock Out</option>
                  <option value="adjustment">Adjustment</option>
                  <option value="wastage">Wastage</option>
                </select>
              </div>
              <div>
                <label style={LBL}>Quantity ({moveModal.unit})</label>
                <input type="number" value={moveForm.quantity} onChange={e => setMoveForm(f => ({ ...f, quantity: e.target.value }))} required min="0.01" step="any" placeholder="0" style={INP} />
              </div>
              {moveForm.type === 'in' && (
                <div>
                  <label style={LBL}>Cost/Unit</label>
                  <input type="number" value={moveForm.cost_per_unit} onChange={e => setMoveForm(f => ({ ...f, cost_per_unit: e.target.value }))} min="0" step="any" placeholder="0" style={INP} />
                </div>
              )}
              <div>
                <label style={LBL}>Date</label>
                <input type="date" value={moveForm.date} onChange={e => setMoveForm(f => ({ ...f, date: e.target.value }))} required style={INP} />
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={LBL}>Notes</label>
              <input value={moveForm.notes} onChange={e => setMoveForm(f => ({ ...f, notes: e.target.value }))} placeholder="Supplier name, reason, etc." style={INP} />
            </div>
            <button type="submit" disabled={saving} style={{ width: '100%', padding: 12, background: '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {saving ? 'Saving...' : 'Record Movement'}
            </button>
          </form>
        </div>
      )}
    </>
  );
}

const LBL = { fontSize: 11, color: '#64748b', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase' };
const INP = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14, outline: 'none' };
const SEL = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 };
