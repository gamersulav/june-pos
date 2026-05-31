import { useState, useEffect } from 'react';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');

export default function Recipes() {
  const [menus, setMenus] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'main', selling_price: '', ingredients: [] });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  async function load() {
    setLoading(true);
    const [m, i] = await Promise.all([
      fetch('/api/menu').then(r => r.json()),
      fetch('/api/inventory').then(r => r.json()),
    ]);
    setMenus(m);
    setInventory(i);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function openEdit(item) {
    setEditItem(item);
    setForm({
      name: item.name,
      category: item.category,
      selling_price: String(item.selling_price),
      ingredients: item.ingredients?.map(i => ({ inventory_item_id: String(i.inventory_item_id), quantity: String(i.quantity) })) || [],
    });
    setShowForm(true);
  }

  function addIng() {
    setForm(f => ({ ...f, ingredients: [...f.ingredients, { inventory_item_id: '', quantity: '' }] }));
  }

  function updateIng(idx, key, val) {
    setForm(f => ({ ...f, ingredients: f.ingredients.map((ing, i) => i === idx ? { ...ing, [key]: val } : ing) }));
  }

  function removeIng(idx) {
    setForm(f => ({ ...f, ingredients: f.ingredients.filter((_, i) => i !== idx) }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const url = editItem ? `/api/menu/${editItem.id}` : '/api/menu';
    const method = editItem ? 'PUT' : 'POST';
    const body = {
      ...form,
      selling_price: Number(form.selling_price),
      ingredients: form.ingredients.filter(i => i.inventory_item_id && i.quantity).map(i => ({
        inventory_item_id: Number(i.inventory_item_id),
        quantity: Number(i.quantity),
      })),
    };
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setSaving(false); setShowForm(false); setEditItem(null);
    setForm({ name: '', category: 'main', selling_price: '', ingredients: [] });
    load();
  }

  async function toggle(item) {
    await fetch(`/api/menu/${item.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !item.active }) });
    load();
  }

  async function del(item) {
    if (!confirm(`Delete "${item.name}"?`)) return;
    await fetch(`/api/menu/${item.id}`, { method: 'DELETE' });
    load();
  }

  const filtered = menus.filter(m => !search || m.name.toLowerCase().includes(search.toLowerCase()));
  const byCategory = filtered.reduce((acc, m) => { (acc[m.category] = acc[m.category] || []).push(m); return acc; }, {});

  // Calculate live food cost for form
  const liveFoodCost = form.ingredients.reduce((s, ing) => {
    const item = inventory.find(i => i.id === Number(ing.inventory_item_id));
    return s + (item ? Number(item.cost_per_unit) * Number(ing.quantity || 0) : 0);
  }, 0);
  const liveMargin = Number(form.selling_price) > 0 ? ((Number(form.selling_price) - liveFoodCost) / Number(form.selling_price) * 100) : 0;

  return (
    <>
      <Head><title>Recipes — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>🍔 Recipe Costing</h1>
          <button onClick={() => { setShowForm(true); setEditItem(null); setForm({ name: '', category: 'main', selling_price: '', ingredients: [] }); }}
            style={{ background: '#f97316', border: 'none', borderRadius: 10, padding: '10px 18px', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            + New Item
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <form onSubmit={save} style={{ background: '#131320', borderRadius: 16, padding: 20, marginBottom: 20, border: '1px solid #f97316' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 15, fontWeight: 700 }}>{editItem ? 'Edit Menu Item' : 'New Menu Item'}</span>
              <button type="button" onClick={() => { setShowForm(false); setEditItem(null); }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div>
                <label style={LBL}>Item Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Classic Burger" style={INP} />
              </div>
              <div>
                <label style={LBL}>Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={SEL}>
                  {['burgers','rice','noodles','pasta','pizza','starters','sides','drinks','desserts','combos','main','other'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={LBL}>Selling Price (Rs)</label>
                <input type="number" value={form.selling_price} onChange={e => setForm(f => ({ ...f, selling_price: e.target.value }))} placeholder="0" min="0" style={INP} />
              </div>
            </div>

            {/* Live cost preview */}
            {(liveFoodCost > 0 || Number(form.selling_price) > 0) && (
              <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                <div style={{ background: '#1a1a2e', borderRadius: 10, padding: '10px 14px', flex: 1 }}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Food Cost</div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: '#ef4444' }}>{Rs(liveFoodCost)}</div>
                </div>
                <div style={{ background: '#1a1a2e', borderRadius: 10, padding: '10px 14px', flex: 1 }}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Profit/Item</div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: '#22c55e' }}>{Rs(Number(form.selling_price) - liveFoodCost)}</div>
                </div>
                <div style={{ background: '#1a1a2e', borderRadius: 10, padding: '10px 14px', flex: 1 }}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Margin</div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: liveMargin > 50 ? '#22c55e' : liveMargin > 30 ? '#f59e0b' : '#ef4444' }}>{liveMargin.toFixed(1)}%</div>
                </div>
              </div>
            )}

            {/* Ingredients */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>Ingredients</label>
                <button type="button" onClick={addIng} style={{ fontSize: 12, background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 6, padding: '4px 12px', color: '#94a3b8', cursor: 'pointer' }}>+ Add</button>
              </div>
              {form.ingredients.map((ing, idx) => {
                const inv = inventory.find(i => i.id === Number(ing.inventory_item_id));
                const cost = inv ? Number(inv.cost_per_unit) * Number(ing.quantity || 0) : 0;
                return (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                    <select value={ing.inventory_item_id} onChange={e => updateIng(idx, 'inventory_item_id', e.target.value)} style={SEL}>
                      <option value="">Select ingredient</option>
                      {inventory.map(i => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                    </select>
                    <input type="number" placeholder="Qty" value={ing.quantity} onChange={e => updateIng(idx, 'quantity', e.target.value)} min="0" step="any" style={INP} />
                    <div style={{ fontSize: 12, color: '#64748b', minWidth: 60, textAlign: 'right' }}>{cost > 0 ? Rs(cost) : '—'}</div>
                    <button type="button" onClick={() => removeIng(idx)} style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 6, padding: '8px 10px', color: '#ef4444', cursor: 'pointer' }}>✕</button>
                  </div>
                );
              })}
              {form.ingredients.length === 0 && <div style={{ fontSize: 13, color: '#64748b' }}>No ingredients added yet</div>}
            </div>

            <button type="submit" disabled={saving} style={{ padding: '10px 24px', background: '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {saving ? 'Saving...' : (editItem ? 'Update Item' : 'Create Item')}
            </button>
          </form>
        )}

        {/* Search */}
        <input placeholder="Search menu items..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ width: '100%', maxWidth: 300, padding: '9px 12px', background: '#131320', border: '1px solid #1e1e2e', borderRadius: 8, color: '#f1f5f9', fontSize: 14, marginBottom: 16 }} />

        {/* Menu by category */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
        ) : (
          Object.entries(byCategory).map(([cat, catItems]) => (
            <div key={cat} style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid #1e1e2e' }}>{cat}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
                {catItems.map(item => (
                  <div key={item.id} style={{ background: '#131320', borderRadius: 14, padding: 16, border: `1px solid ${item.active ? '#1e1e2e' : '#2a2a3e'}`, opacity: item.active ? 1 : 0.6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: '#f1f5f9' }}>{item.name}</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#f97316' }}>{Rs(item.selling_price)}</div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginBottom: 12 }}>
                      <div style={{ background: '#1a1a2e', borderRadius: 8, padding: '6px 8px', textAlign: 'center' }}>
                        <div style={{ fontSize: 10, color: '#64748b' }}>Cost</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#ef4444' }}>{Rs(item.food_cost)}</div>
                      </div>
                      <div style={{ background: '#1a1a2e', borderRadius: 8, padding: '6px 8px', textAlign: 'center' }}>
                        <div style={{ fontSize: 10, color: '#64748b' }}>Profit</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#22c55e' }}>{Rs(Number(item.selling_price) - Number(item.food_cost))}</div>
                      </div>
                      <div style={{ background: '#1a1a2e', borderRadius: 8, padding: '6px 8px', textAlign: 'center' }}>
                        <div style={{ fontSize: 10, color: '#64748b' }}>Margin</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: item.margin > 50 ? '#22c55e' : item.margin > 30 ? '#f59e0b' : '#ef4444' }}>{item.margin}%</div>
                      </div>
                    </div>

                    {item.ingredients?.length > 0 && (
                      <div style={{ marginBottom: 10 }}>
                        {item.ingredients.map(ing => (
                          <div key={ing.id} style={{ fontSize: 11, color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                            <span>{ing.ing_name} × {ing.quantity} {ing.unit}</span>
                            <span>{Rs(Number(ing.quantity) * Number(ing.cost_per_unit))}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(item)} style={{ flex: 1, padding: '6px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#94a3b8', fontSize: 12, cursor: 'pointer' }}>✏️ Edit</button>
                      <button onClick={() => toggle(item)} style={{ padding: '6px 10px', background: item.active ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', border: 'none', borderRadius: 8, color: item.active ? '#ef4444' : '#22c55e', fontSize: 12, cursor: 'pointer' }}>
                        {item.active ? 'Disable' : 'Enable'}
                      </button>
                      <button onClick={() => del(item)} style={{ padding: '6px 10px', background: 'none', border: 'none', color: '#64748b', fontSize: 13, cursor: 'pointer' }}>🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}

const LBL = { fontSize: 11, color: '#64748b', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase' };
const INP = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14, outline: 'none' };
const SEL = { width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#f1f5f9', fontSize: 14 };
