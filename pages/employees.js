import { useState, useEffect } from 'react';
import Head from 'next/head';

const Rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-IN');
const today = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 10);
const thisMonth = () => new Date(Date.now() + 5 * 3600000 + 45 * 60000).toISOString().slice(0, 7);

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [payForm, setPayForm] = useState({ type: 'salary', amount: '', notes: '', date: today() });
  const [form, setForm] = useState({ name: '', position: '', salary: '', joining_date: today(), contact: '', notes: '' });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setEmployees(await fetch('/api/employees').then(r => r.json()));
    setLoading(false);
  }

  async function loadDetail(id) {
    const d = await fetch(`/api/employees/${id}`).then(r => r.json());
    setDetail(d);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => { if (selected) loadDetail(selected); }, [selected]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    await fetch('/api/employees', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, salary: Number(form.salary) }) });
    setSaving(false); setShowForm(false); setForm({ name: '', position: '', salary: '', joining_date: today(), contact: '', notes: '' }); load();
  }

  async function savePay(e) {
    e.preventDefault();
    if (!payForm.amount) return;
    setSaving(true);
    await fetch(`/api/employees/${selected}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payForm, amount: Number(payForm.amount) }) });
    setSaving(false);
    setPayForm(f => ({ ...f, amount: '', notes: '' }));
    loadDetail(selected);
  }

  const totalSalary = employees.filter(e => e.active).reduce((s, e) => s + Number(e.salary), 0);

  return (
    <>
      <Head><title>Employees — June POS</title></Head>
      <div style={{ padding: '20px 24px', maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>👥 Employees</h1>
          <button onClick={() => setShowForm(!showForm)} style={{ background: '#f97316', border: 'none', borderRadius: 10, padding: '10px 18px', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            + Add Employee
          </button>
        </div>

        <div style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 12, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 14, color: '#94a3b8' }}>Monthly Salary Bill ({employees.filter(e => e.active).length} staff)</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#3b82f6' }}>{Rs(totalSalary)}</div>
        </div>

        {showForm && (
          <form onSubmit={save} style={{ background: '#131320', borderRadius: 16, padding: 20, marginBottom: 16, border: '1px solid #f97316' }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>New Employee</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div><label style={LBL}>Name *</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required style={INP} /></div>
              <div><label style={LBL}>Position</label><input value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} placeholder="e.g. Chef" style={INP} /></div>
              <div><label style={LBL}>Monthly Salary (Rs)</label><input type="number" value={form.salary} onChange={e => setForm(f => ({ ...f, salary: e.target.value }))} placeholder="0" min="0" style={INP} /></div>
              <div><label style={LBL}>Joining Date</label><input type="date" value={form.joining_date} onChange={e => setForm(f => ({ ...f, joining_date: e.target.value }))} style={INP} /></div>
              <div><label style={LBL}>Contact</label><input value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} placeholder="Phone" style={INP} /></div>
              <div><label style={LBL}>Notes</label><input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} style={INP} /></div>
            </div>
            <button type="submit" disabled={saving} style={{ padding: '10px 24px', background: '#f97316', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {saving ? 'Saving...' : 'Add Employee'}
            </button>
          </form>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 1fr' : '1fr', gap: 16 }}>
          {/* Employee list */}
          <div>
            {loading ? <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div> : (
              <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden' }}>
                {employees.map((emp, i) => (
                  <div key={emp.id} onClick={() => setSelected(selected === emp.id ? null : emp.id)}
                    style={{ padding: '16px 18px', borderBottom: i < employees.length - 1 ? '1px solid #1e1e2e' : 'none', cursor: 'pointer', background: selected === emp.id ? '#1a1a2e' : 'transparent', opacity: emp.active ? 1 : 0.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>{emp.name}</div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{emp.position}</div>
                        {emp.contact && <div style={{ fontSize: 12, color: '#64748b' }}>📞 {emp.contact}</div>}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Salary</div>
                        <div style={{ fontSize: 17, fontWeight: 700, color: '#3b82f6' }}>{Rs(emp.salary)}/mo</div>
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
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Record Payment</div>
                <form onSubmit={savePay}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={LBL}>Type</label>
                      <select value={payForm.type} onChange={e => setPayForm(f => ({ ...f, type: e.target.value }))} style={SEL}>
                        <option value="salary">Salary</option>
                        <option value="advance">Advance</option>
                        <option value="bonus">Bonus</option>
                        <option value="deduction">Deduction</option>
                      </select>
                    </div>
                    <div>
                      <label style={LBL}>Amount</label>
                      <input type="number" value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} required min="0" placeholder="0" style={INP} />
                    </div>
                    <div>
                      <label style={LBL}>Date</label>
                      <input type="date" value={payForm.date} onChange={e => setPayForm(f => ({ ...f, date: e.target.value }))} required style={INP} />
                    </div>
                    <div>
                      <label style={LBL}>Notes</label>
                      <input value={payForm.notes} onChange={e => setPayForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional" style={INP} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => setPayForm(f => ({ ...f, amount: String(detail.employee?.salary || '') }))}
                      style={{ padding: '8px 14px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: 8, color: '#94a3b8', fontSize: 12, cursor: 'pointer' }}>
                      Full Salary ({Rs(detail.employee?.salary)})
                    </button>
                    <button type="submit" disabled={saving} style={{ flex: 1, padding: '10px', background: '#3b82f6', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                      {saving ? 'Saving...' : 'Record Payment'}
                    </button>
                  </div>
                </form>
              </div>

              <div style={{ background: '#131320', borderRadius: 16, border: '1px solid #1e1e2e', overflow: 'hidden' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid #1e1e2e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#64748b' }}>Payment History</span>
                  <span style={{ fontSize: 13, color: '#3b82f6', fontWeight: 600 }}>Total: {Rs(detail.totalPaid)}</span>
                </div>
                {detail.payments?.length === 0 && <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: 13 }}>No payments yet</div>}
                {detail.payments?.map((p, i) => (
                  <div key={p.id} style={{ padding: '12px 18px', borderBottom: i < detail.payments.length - 1 ? '1px solid #1e1e2e' : 'none', display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: ['deduction'].includes(p.type) ? '#ef4444' : '#22c55e', textTransform: 'capitalize' }}>{p.type}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{p.date}{p.notes && ` · ${p.notes}`}</div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: p.type === 'deduction' ? '#ef4444' : '#22c55e' }}>{Rs(p.amount)}</div>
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
