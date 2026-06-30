import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { TableSkeleton } from '../components/common/Loader';
import Modal from '../components/common/Modal';
import { categoryBadge } from '../utils/formatters';
import { timeAgoLabel } from '../utils/dateHelpers';

export default function ManageDealers() {
  const [dealers, setDealers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', shopName: '', phone: '', address: '', city: '', region: '', dealerCode: '', category: 'GENERAL' });
  const [submitting, setSubmitting] = useState(false);
  const debounceRef = useRef(null);

  const fetchDealers = useCallback(() => {
    setLoading(true);
    api.get('/dealers', { params: { search, category, page, limit: 15 } })
      .then(r => { setDealers(r.data.dealers); setTotal(r.data.total); setPages(r.data.pages); })
      .finally(() => setLoading(false));
  }, [search, category, page]);

  useEffect(() => { fetchDealers(); }, [fetchDealers]);

  const handleSearchChange = (val) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setSearch(val); setPage(1); }, 300);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/dealers', form);
      toast.success('Dealer added successfully');
      setShowAdd(false);
      setForm({ name: '', shopName: '', phone: '', address: '', city: '', region: '', dealerCode: '', category: 'GENERAL' });
      fetchDealers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add dealer');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (id) => {
    try {
      await api.patch(`/dealers/${id}/toggle`);
      toast.success('Status updated');
      fetchDealers();
    } catch {
      toast.error('Failed to update');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Manage Dealers</h1>
          <p className="text-sm text-gray-500">{total} dealers total</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">➕ Add Dealer</button>
      </div>

      <div className="card mb-4 flex flex-wrap gap-3">
        <input className="input flex-1 min-w-[200px]" placeholder="Search by name, shop or code..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="input w-40" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          <option value="PLATINUM">Platinum</option>
          <option value="GOLD">Gold</option>
          <option value="SILVER">Silver</option>
          <option value="GENERAL">General</option>
        </select>
      </div>

      {loading ? <div className="card"><TableSkeleton rows={8} cols={6} /></div> : (
        <>
          <div className="table-container">
            <table className="table">
              <thead><tr>
                <th className="th">Dealer</th><th className="th">City</th><th className="th">Category</th><th className="th">Last Visit</th><th className="th">Status</th><th className="th">Action</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {dealers.map(d => (
                  <tr key={d.id} className="tr-hover">
                    <td className="td">
                      <Link to={`/dealers/${d.id}`} className="font-medium text-blue-600 hover:underline">{d.name}</Link>
                      <p className="text-xs text-gray-400 font-normal">{d.dealerCode}</p>
                    </td>
                    <td className="td text-gray-500">{d.city || '-'}</td>
                    <td className="td"><span className={categoryBadge(d.category)}>{d.category}</span></td>
                    <td className="td">
                      <span className={d.needsAttention ? 'text-red-500' : 'text-gray-500'}>{timeAgoLabel(d.lastVisit)}</span>
                    </td>
                    <td className="td"><span className={d.isActive ? 'badge-green' : 'badge-red'}>{d.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="td"><button onClick={() => toggleActive(d.id)} className="btn-secondary py-1 px-3 text-xs">{d.isActive ? 'Deactivate' : 'Activate'}</button></td>
                  </tr>
                ))}
                {dealers.length === 0 && <tr><td colSpan={6} className="td text-center py-12 text-gray-400">No dealers found</td></tr>}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary disabled:opacity-30">← Prev</button>
              <span className="px-4 py-2 text-sm text-gray-500">Page {page} of {pages}</span>
              <button disabled={page === pages} onClick={() => setPage(p => p + 1)} className="btn-secondary disabled:opacity-30">Next →</button>
            </div>
          )}
        </>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Dealer">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Dealer Name *</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label">Shop Name</label><input className="input" value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Dealer Code *</label><input required className="input" value={form.dealerCode} onChange={(e) => setForm({ ...form, dealerCode: e.target.value })} /></div>
            <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <div><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="label">City</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div><label className="label">Region</label><input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="GENERAL">General</option><option value="SILVER">Silver</option><option value="GOLD">Gold</option><option value="PLATINUM">Platinum</option>
              </select>
            </div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">{submitting ? 'Adding...' : 'Add Dealer'}</button>
        </form>
      </Modal>
    </div>
  );
}
