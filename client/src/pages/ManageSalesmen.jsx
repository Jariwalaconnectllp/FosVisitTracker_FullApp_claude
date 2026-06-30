import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { TableSkeleton } from '../components/common/Loader';
import Modal from '../components/common/Modal';

export default function ManageSalesmen() {
  const [salesmen, setSalesmen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', region: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchSalesmen = () => {
    setLoading(true);
    api.get('/salesmen').then(r => setSalesmen(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchSalesmen(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/salesmen', form);
      toast.success('Salesman added successfully');
      setShowAdd(false);
      setForm({ name: '', email: '', phone: '', region: '', password: '' });
      fetchSalesmen();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add salesman');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (id) => {
    try {
      await api.patch(`/salesmen/${id}/toggle`);
      toast.success('Status updated');
      fetchSalesmen();
    } catch {
      toast.error('Failed to update');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Manage Salesmen</h1>
          <p className="text-sm text-gray-500">{salesmen.length} salesmen in your team</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">➕ Add Salesman</button>
      </div>

      {loading ? <div className="card"><TableSkeleton rows={6} cols={5} /></div> : (
        <div className="table-container">
          <table className="table">
            <thead><tr>
              <th className="th">Name</th><th className="th">Email</th><th className="th">Phone</th><th className="th">Region</th><th className="th">Status</th><th className="th">Action</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {salesmen.map(s => (
                <tr key={s.id}>
                  <td className="td font-medium">{s.name}</td>
                  <td className="td text-gray-500">{s.email}</td>
                  <td className="td text-gray-500">{s.phone || '-'}</td>
                  <td className="td text-gray-500">{s.region || '-'}</td>
                  <td className="td"><span className={s.isActive ? 'badge-green' : 'badge-red'}>{s.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td className="td"><button onClick={() => toggleActive(s.id)} className="btn-secondary py-1 px-3 text-xs">{s.isActive ? 'Deactivate' : 'Activate'}</button></td>
                </tr>
              ))}
              {salesmen.length === 0 && <tr><td colSpan={6} className="td text-center py-12 text-gray-400">No salesmen yet. Add your first one!</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Salesman">
        <form onSubmit={handleAdd} className="space-y-4">
          <div><label className="label">Full Name *</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email *</label><input type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Region</label><input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></div>
          <div><label className="label">Initial Password</label><input className="input" placeholder="Default: Sales@1234" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">{submitting ? 'Adding...' : 'Add Salesman'}</button>
        </form>
      </Modal>
    </div>
  );
}
