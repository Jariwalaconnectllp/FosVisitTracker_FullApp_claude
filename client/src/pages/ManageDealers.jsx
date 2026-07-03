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
  const [showAssign, setShowAssign] = useState(false);
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [dealerDetail, setDealerDetail] = useState(null);
  const [bms, setBms] = useState([]);
  const [salesmen, setSalesmen] = useState([]);
  const [assignBMId, setAssignBMId] = useState('');
  const [assignSMId, setAssignSMId] = useState('');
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

  useEffect(() => {
    api.get('/salesmen/bms/list').then(r => setBms(r.data)).catch(() => {});
    api.get('/salesmen').then(r => setSalesmen(r.data)).catch(() => {});
  }, []);

  const handleSearchChange = (val) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setSearch(val); setPage(1); }, 300);
  };

  const handleAdd = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      await api.post('/dealers', form);
      toast.success('Dealer added'); setShowAdd(false);
      setForm({ name: '', shopName: '', phone: '', address: '', city: '', region: '', dealerCode: '', category: 'GENERAL' });
      fetchDealers();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  const openAssign = async (dealer) => {
    setSelectedDealer(dealer);
    const { data } = await api.get(`/dealers/${dealer.id}`);
    setDealerDetail(data);
    setShowAssign(true);
  };

  const handleAssignBM = async () => {
    if (!assignBMId) return toast.error('Select a BM');
    try {
      await api.post(`/dealers/${selectedDealer.id}/assign-bm`, { bmId: assignBMId });
      toast.success('BM assigned to dealer');
      const { data } = await api.get(`/dealers/${selectedDealer.id}`);
      setDealerDetail(data); setAssignBMId('');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleAssignSM = async () => {
    if (!assignSMId) return toast.error('Select a Salesman');
    try {
      await api.post(`/dealers/${selectedDealer.id}/assign-salesman`, { salesmanId: assignSMId });
      toast.success('Salesman assigned to dealer');
      const { data } = await api.get(`/dealers/${selectedDealer.id}`);
      setDealerDetail(data); setAssignSMId('');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleRemove = async (type, id) => {
    try {
      await api.delete(`/dealers/${selectedDealer.id}/assignment`, { data: type === 'bm' ? { bmId: id } : { salesmanId: id } });
      toast.success('Assignment removed');
      const { data } = await api.get(`/dealers/${selectedDealer.id}`);
      setDealerDetail(data);
    } catch { toast.error('Failed'); }
  };

  const toggleActive = async (id) => {
    try { await api.patch(`/dealers/${id}/toggle`); toast.success('Status updated'); fetchDealers(); }
    catch { toast.error('Failed'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div><h1 className="text-xl font-bold text-gray-900">Manage Dealers</h1><p className="text-sm text-gray-500">{total} dealers</p></div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">➕ Add Dealer</button>
      </div>

      <div className="card mb-4 flex flex-wrap gap-3">
        <input className="input flex-1 min-w-[200px]" placeholder="Search by name, shop or dealer code..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="input w-40" value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          <option value="PLATINUM">Platinum</option><option value="GOLD">Gold</option>
          <option value="SILVER">Silver</option><option value="GENERAL">General</option>
        </select>
      </div>

      {loading ? <div className="card"><TableSkeleton rows={8} cols={7} /></div> : (
        <>
          <div className="table-container">
            <table className="table">
              <thead><tr>
                <th className="th">Dealer Code</th><th className="th">Name</th><th className="th">City</th>
                <th className="th">Category</th><th className="th">Last Visit</th>
                <th className="th">Status</th><th className="th">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {dealers.map(d => (
                  <tr key={d.id} className="tr-hover">
                    <td className="td font-mono text-xs text-gray-500">{d.dealerCode}</td>
                    <td className="td">
                      <Link to={`/dealers/${d.id}`} className="font-medium text-blue-600 hover:underline">{d.name}</Link>
                      <p className="text-xs text-gray-400">{d.shopName}</p>
                    </td>
                    <td className="td text-gray-500">{d.city || '-'}</td>
                    <td className="td"><span className={categoryBadge(d.category)}>{d.category}</span></td>
                    <td className="td"><span className={d.needsAttention ? 'text-red-500 font-medium' : 'text-gray-500'}>{timeAgoLabel(d.lastVisit)}</span></td>
                    <td className="td"><span className={d.isActive ? 'badge-green' : 'badge-red'}>{d.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="td">
                      <div className="flex gap-1">
                        <button onClick={() => openAssign(d)} className="btn-secondary py-1 px-2 text-xs">👥 Assign</button>
                        <button onClick={() => toggleActive(d.id)} className="btn-secondary py-1 px-2 text-xs">{d.isActive ? 'Deactivate' : 'Activate'}</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {dealers.length === 0 && <tr><td colSpan={7} className="td text-center py-12 text-gray-400">No dealers found</td></tr>}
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

      {/* Assign Modal */}
      <Modal open={showAssign} onClose={() => setShowAssign(false)} title={`Assignments — ${selectedDealer?.name}`} size="lg">
        {dealerDetail && (
          <div className="space-y-6">
            {/* BM Mappings */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">BM Mapping (by Dealer Code)</h4>
              <p className="text-xs text-gray-500 mb-3">The BM responsible for this dealer. One dealer can have multiple BMs across regions.</p>
              <div className="flex gap-2 mb-3">
                <select className="input flex-1" value={assignBMId} onChange={e => setAssignBMId(e.target.value)}>
                  <option value="">-- Select BM to assign --</option>
                  {bms.filter(b => !dealerDetail.bmMappings?.find(m => m.id === b.id)).map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.region || b.email})</option>
                  ))}
                </select>
                <button onClick={handleAssignBM} className="btn-primary">Assign BM</button>
              </div>
              {dealerDetail.bmMappings?.length > 0 ? (
                <div className="space-y-1">
                  {dealerDetail.bmMappings.map(bm => (
                    <div key={bm.id} className="flex items-center justify-between bg-blue-50 rounded-lg px-3 py-2">
                      <div><p className="text-sm font-medium">{bm.name}</p><p className="text-xs text-gray-400">{bm.region}</p></div>
                      <button onClick={() => handleRemove('bm', bm.id)} className="text-red-400 hover:text-red-600 text-xs">✕ Remove</button>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-gray-400 italic">No BM assigned to this dealer yet</p>}
            </div>

            {/* Salesman Mappings */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Salesman Assignments (who visits)</h4>
              <p className="text-xs text-gray-500 mb-3">Salesmen who visit this dealer. A salesman can be assigned to dealers across multiple BMs.</p>
              <div className="flex gap-2 mb-3">
                <select className="input flex-1" value={assignSMId} onChange={e => setAssignSMId(e.target.value)}>
                  <option value="">-- Select Salesman to assign --</option>
                  {salesmen.filter(s => !dealerDetail.salesmanMappings?.find(m => m?.id === s.id)).map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                  ))}
                </select>
                <button onClick={handleAssignSM} className="btn-secondary">Assign</button>
              </div>
              {dealerDetail.salesmanMappings?.length > 0 ? (
                <div className="space-y-1">
                  {dealerDetail.salesmanMappings.map(sm => sm && (
                    <div key={sm.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                      <div><p className="text-sm font-medium">{sm.name}</p><p className="text-xs text-gray-400">{sm.phone}</p></div>
                      <button onClick={() => handleRemove('salesman', sm.id)} className="text-red-400 hover:text-red-600 text-xs">✕ Remove</button>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-gray-400 italic">No salesmen assigned yet</p>}
            </div>
          </div>
        )}
      </Modal>

      {/* Add Dealer Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Dealer">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Dealer Code *</label><input required className="input" value={form.dealerCode} onChange={e => setForm({ ...form, dealerCode: e.target.value })} /></div>
            <div><label className="label">Dealer Name *</label><input required className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Shop Name</label><input className="input" value={form.shopName} onChange={e => setForm({ ...form, shopName: e.target.value })} /></div>
            <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <div><label className="label">Address</label><input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="label">City</label><input className="input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
            <div><label className="label">Region</label><input className="input" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} /></div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                <option value="GENERAL">General</option><option value="SILVER">Silver</option>
                <option value="GOLD">Gold</option><option value="PLATINUM">Platinum</option>
              </select>
            </div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">{submitting ? 'Adding...' : 'Add Dealer'}</button>
        </form>
      </Modal>
    </div>
  );
}
