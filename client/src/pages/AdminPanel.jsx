import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatCard from '../components/Dashboard/StatCard';
import Modal from '../components/common/Modal';
import { TableSkeleton } from '../components/common/Loader';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [bms, setBms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', region: '', password: '' });

  const fetchData = () => {
    setLoading(true);
    Promise.all([api.get('/visits/dashboard-stats'), api.get('/salesmen/bms')])
      .then(([s, b]) => { setStats(s.data); setBms(b.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/salesmen/bms', form);
      toast.success('BM added successfully');
      setShowAdd(false);
      setForm({ name: '', email: '', phone: '', region: '', password: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add BM');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
        <button onClick={() => setShowAdd(true)} className="btn-primary">➕ Add Branch Manager</button>
      </div>

      {loading ? <div className="grid grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="card h-24 skeleton" />)}</div> : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="Total Salesmen" value={stats?.totalUsers || 0} icon="👥" color="blue" />
          <StatCard label="Total Visits (This Month)" value={stats?.totalVisits || 0} icon="✅" color="green" />
          <StatCard label="Total Dealers" value={stats?.totalDealers || 0} icon="🏪" color="gray" />
        </div>
      )}

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Branch Managers</h3>
        {loading ? <TableSkeleton rows={4} cols={4} /> : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Region</th><th className="th">Status</th></tr></thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {bms.map(b => (
                  <tr key={b.id}>
                    <td className="td font-medium">{b.name}</td>
                    <td className="td text-gray-500">{b.email}</td>
                    <td className="td text-gray-500">{b.region || '-'}</td>
                    <td className="td"><span className={b.isActive ? 'badge-green' : 'badge-red'}>{b.isActive ? 'Active' : 'Inactive'}</span></td>
                  </tr>
                ))}
                {bms.length === 0 && <tr><td colSpan={4} className="td text-center py-8 text-gray-400">No BMs added yet</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Branch Manager">
        <form onSubmit={handleAdd} className="space-y-4">
          <div><label className="label">Full Name *</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email *</label><input type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Region</label><input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></div>
          <div><label className="label">Initial Password</label><input className="input" placeholder="Default: BM@1234" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <button type="submit" className="btn-primary w-full">Add Branch Manager</button>
        </form>
      </Modal>
    </div>
  );
}
