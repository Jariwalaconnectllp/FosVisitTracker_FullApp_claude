import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatCard from '../components/Dashboard/StatCard';
import Modal from '../components/common/Modal';
import { TableSkeleton } from '../components/common/Loader';
import { formatDate } from '../utils/dateHelpers';

const EyeBtn = ({ show, toggle }) => (
  <button type="button" onClick={toggle} tabIndex={-1}
    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
    {show ? '🙈' : '👁️'}
  </button>
);

export default function AdminPanel() {
  const [tab, setTab] = useState('bh');
  const [stats, setStats] = useState(null);
  const [bhs, setBhs] = useState([]);
  const [bms, setBms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddBH, setShowAddBH] = useState(false);
  const [showAddBM, setShowAddBM] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showResetPw, setShowResetPw] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', region: '' });
  const [addBHForm, setAddBHForm] = useState({ name: '', email: '', phone: '', region: '', password: '' });
  const [addBMForm, setAddBMForm] = useState({ name: '', email: '', phone: '', region: '', password: '', bhId: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [s, bh, bm] = await Promise.all([
        api.get('/visits/dashboard-stats'),
        api.get('/salesmen/bhs/list'),
        api.get('/salesmen/bms/list'),
      ]);
      setStats(s.data); setBhs(bh.data); setBms(bm.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openDetail = async (item, type) => {
    setSelected({ ...item, type });
    setShowDetail(true);
    setDetailLoading(true);
    try {
      const url = type === 'BH' ? `/salesmen/bhs/${item.id}` : `/salesmen/bms/${item.id}`;
      const { data } = await api.get(url);
      setDetail(data);
    } catch { toast.error('Failed to load details'); }
    finally { setDetailLoading(false); }
  };

  const openEdit = (item) => {
    setSelected(item);
    setEditForm({ name: item.name, email: item.email, phone: item.phone || '', region: item.region || '' });
    setShowEdit(true);
  };

  const openResetPw = (item) => { setSelected(item); setShowResetPw(true); };

  const handleAddBH = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.post('/salesmen/bhs/create', addBHForm);
      toast.success('Business Head added'); setShowAddBH(false);
      setAddBHForm({ name: '', email: '', phone: '', region: '', password: '' }); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleAddBM = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.post('/salesmen/bms/create', addBMForm);
      toast.success('Branch Manager added'); setShowAddBM(false);
      setAddBMForm({ name: '', email: '', phone: '', region: '', password: '', bhId: '' }); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const url = selected.type === 'BH' ? `/salesmen/bhs/${selected.id}` : `/salesmen/bms/${selected.id}`;
      await api.patch(url, editForm);
      toast.success('Updated successfully'); setShowEdit(false); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleResetPw = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error('Min 6 characters');
    setSaving(true);
    try {
      await api.post('/auth/admin-reset-password', { userId: selected.id, newPassword });
      toast.success('Password reset'); setShowResetPw(false); setNewPassword('');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const toggle = async (item, type) => {
    try {
      const url = type === 'BH' ? `/salesmen/bhs/${item.id}/toggle` : `/salesmen/bms/${item.id}/toggle`;
      await api.patch(url);
      toast.success('Status updated'); fetchData();
    } catch { toast.error('Failed'); }
  };

  const ActionBtns = ({ item, type }) => (
    <div className="flex gap-1 flex-wrap">
      <button onClick={() => openDetail(item, type)} className="btn-secondary py-1 px-2 text-xs">👁️ View</button>
      <button onClick={() => openEdit(item)} className="btn-secondary py-1 px-2 text-xs">✏️ Edit</button>
      <button onClick={() => openResetPw(item)} className="btn-secondary py-1 px-2 text-xs">🔑 PW</button>
      <button onClick={() => toggle(item, type)} className={`btn py-1 px-2 text-xs ${item.isActive ? 'btn-danger' : 'btn-success'}`}>
        {item.isActive ? 'Deactivate' : 'Activate'}
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>

      {loading ? <div className="grid grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="card h-24 skeleton"/>)}</div> : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Business Heads" value={bhs.length} icon="🏆" color="blue" />
          <StatCard label="Branch Managers" value={bms.length} icon="👔" color="blue" />
          <StatCard label="Total Salesmen" value={stats?.totalUsers || 0} icon="👥" color="green" />
          <StatCard label="Total Dealers" value={stats?.totalDealers || 0} icon="🏪" color="gray" />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab('bh')} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'bh' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
          🏆 Business Heads ({bhs.length})
        </button>
        <button onClick={() => setTab('bm')} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'bm' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
          👔 Branch Managers ({bms.length})
        </button>
      </div>

      {/* BH Table */}
      {tab === 'bh' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900">Business Heads</h3>
            <button onClick={() => setShowAddBH(true)} className="btn-primary">➕ Add Business Head</button>
          </div>
          {loading ? <TableSkeleton rows={4} cols={6} /> : (
            <div className="table-container">
              <table className="table">
                <thead><tr>
                  <th className="th">Name</th><th className="th">Email</th><th className="th">Phone</th>
                  <th className="th">Region</th><th className="th">BMs</th><th className="th">Salesmen</th>
                  <th className="th">Status</th><th className="th">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {bhs.map(b => (
                    <tr key={b.id}>
                      <td className="td">
                        <button onClick={() => openDetail(b, 'BH')} className="font-medium text-blue-600 hover:underline">{b.name}</button>
                      </td>
                      <td className="td text-xs text-gray-500">{b.email}</td>
                      <td className="td text-gray-500">{b.phone || '-'}</td>
                      <td className="td text-gray-500">{b.region || '-'}</td>
                      <td className="td text-center font-medium">{b.bmCount || 0}</td>
                      <td className="td text-center font-medium">{b.salesmanCount || 0}</td>
                      <td className="td"><span className={b.isActive ? 'badge-green' : 'badge-red'}>{b.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className="td"><ActionBtns item={b} type="BH" /></td>
                    </tr>
                  ))}
                  {bhs.length === 0 && <tr><td colSpan={8} className="td text-center py-12 text-gray-400">No Business Heads yet</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* BM Table */}
      {tab === 'bm' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900">Branch Managers</h3>
            <button onClick={() => setShowAddBM(true)} className="btn-primary">➕ Add Branch Manager</button>
          </div>
          {loading ? <TableSkeleton rows={4} cols={6} /> : (
            <div className="table-container">
              <table className="table">
                <thead><tr>
                  <th className="th">Name</th><th className="th">Email</th><th className="th">Phone</th>
                  <th className="th">Region</th><th className="th">Business Head</th><th className="th">Team</th>
                  <th className="th">Status</th><th className="th">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {bms.map(b => (
                    <tr key={b.id}>
                      <td className="td">
                        <button onClick={() => openDetail(b, 'BM')} className="font-medium text-blue-600 hover:underline">{b.name}</button>
                      </td>
                      <td className="td text-xs text-gray-500">{b.email}</td>
                      <td className="td text-gray-500">{b.phone || '-'}</td>
                      <td className="td text-gray-500">{b.region || '-'}</td>
                      <td className="td text-gray-500">{b.bh?.name || <span className="text-red-400 text-xs">Not assigned</span>}</td>
                      <td className="td text-center font-medium">{b.teamSize || 0}</td>
                      <td className="td"><span className={b.isActive ? 'badge-green' : 'badge-red'}>{b.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className="td"><ActionBtns item={b} type="BM" /></td>
                    </tr>
                  ))}
                  {bms.length === 0 && <tr><td colSpan={8} className="td text-center py-12 text-gray-400">No Branch Managers yet</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      <Modal open={showDetail} onClose={() => { setShowDetail(false); setDetail(null); }} title={`${selected?.type === 'BH' ? 'Business Head' : 'Branch Manager'} Details`} size="lg">
        {detailLoading ? <TableSkeleton rows={4} cols={3} /> : detail ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-2xl">{detail.name?.charAt(0)}</div>
              <div>
                <h3 className="text-lg font-bold">{detail.name}</h3>
                <p className="text-sm text-gray-500">{detail.email}</p>
                <span className={detail.isActive ? 'badge-green' : 'badge-red'}>{detail.isActive ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-400">Phone</p><p>{detail.phone || '-'}</p></div>
              <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-400">Region</p><p>{detail.region || '-'}</p></div>
              {selected?.type === 'BH' ? (
                <>
                  <div className="bg-blue-50 rounded-lg p-3 text-center"><p className="text-xs text-gray-400">BMs Managed</p><p className="text-2xl font-bold text-blue-600">{detail.totalBMs}</p></div>
                  <div className="bg-green-50 rounded-lg p-3 text-center"><p className="text-xs text-gray-400">Total Salesmen</p><p className="text-2xl font-bold text-green-600">{detail.totalSalesmen}</p></div>
                </>
              ) : (
                <>
                  <div className="bg-blue-50 rounded-lg p-3 text-center"><p className="text-xs text-gray-400">Team Size</p><p className="text-2xl font-bold text-blue-600">{detail.teamSize}</p></div>
                  <div className="bg-amber-50 rounded-lg p-3 text-center"><p className="text-xs text-gray-400">Visits This Month</p><p className="text-2xl font-bold text-amber-600">{detail.visitsThisMonth}</p></div>
                </>
              )}
            </div>
            {selected?.type === 'BH' && detail.bms?.length > 0 && (
              <div><p className="text-sm font-semibold mb-2">BMs under this Business Head:</p>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {detail.bms.map(bm => <div key={bm.id} className="flex justify-between items-center px-3 py-2 bg-white rounded-lg border border-gray-100 text-sm"><span>{bm.name}</span><span className="text-xs text-gray-400">{bm.email}</span></div>)}
                </div>
              </div>
            )}
            {selected?.type === 'BM' && detail.teamMembers?.length > 0 && (
              <div><p className="text-sm font-semibold mb-2">Salesmen:</p>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {detail.teamMembers.map(sm => <div key={sm.id} className="flex justify-between items-center px-3 py-2 bg-white rounded-lg border border-gray-100 text-sm"><span>{sm.name}</span><span className={sm.isActive ? 'badge-green' : 'badge-red'}>{sm.isActive ? 'Active' : 'Inactive'}</span></div>)}
                </div>
              </div>
            )}
            <div className="bg-gray-50 rounded-lg p-2 text-xs text-gray-400 font-mono">ID: {detail.id} • Joined: {formatDate(detail.createdAt)}</div>
            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <button onClick={() => { setShowDetail(false); openEdit({ ...detail, type: selected?.type }); }} className="btn-secondary flex-1">✏️ Edit</button>
              <button onClick={() => { setShowDetail(false); openResetPw({ ...detail }); }} className="btn-secondary flex-1">🔑 Reset Password</button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Edit Modal */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title={`Edit — ${selected?.name}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          <div><label className="label">Full Name *</label><input required className="input" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
          <div><label className="label">Email *</label><input type="email" required className="input" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
          <div><label className="label">Region</label><input className="input" value={editForm.region} onChange={e => setEditForm({ ...editForm, region: e.target.value })} /></div>
          <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? 'Saving...' : 'Save Changes'}</button>
        </form>
      </Modal>

      {/* Reset PW Modal */}
      <Modal open={showResetPw} onClose={() => { setShowResetPw(false); setNewPassword(''); }} title={`Reset Password — ${selected?.name}`}>
        <form onSubmit={handleResetPw} className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-700">
            ⚠️ Resetting password for <strong>{selected?.name}</strong> ({selected?.email})
          </div>
          <div>
            <label className="label">New Password *</label>
            <div className="relative">
              <input type={showNewPw ? 'text' : 'password'} required className="input pr-12" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" />
              <EyeBtn show={showNewPw} toggle={() => setShowNewPw(!showNewPw)} />
            </div>
          </div>
          <button type="submit" disabled={saving || newPassword.length < 6} className="btn-primary w-full">{saving ? 'Resetting...' : '🔑 Reset Password'}</button>
        </form>
      </Modal>

      {/* Add BH Modal */}
      <Modal open={showAddBH} onClose={() => setShowAddBH(false)} title="Add Business Head">
        <form onSubmit={handleAddBH} className="space-y-4">
          <div><label className="label">Full Name *</label><input required className="input" value={addBHForm.name} onChange={e => setAddBHForm({ ...addBHForm, name: e.target.value })} /></div>
          <div><label className="label">Email *</label><input type="email" required className="input" value={addBHForm.email} onChange={e => setAddBHForm({ ...addBHForm, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={addBHForm.phone} onChange={e => setAddBHForm({ ...addBHForm, phone: e.target.value })} /></div>
          <div><label className="label">Region</label><input className="input" value={addBHForm.region} onChange={e => setAddBHForm({ ...addBHForm, region: e.target.value })} /></div>
          <div><label className="label">Password <span className="text-gray-400 font-normal">(blank = BH@1234)</span></label><input type="password" className="input" value={addBHForm.password} onChange={e => setAddBHForm({ ...addBHForm, password: e.target.value })} /></div>
          <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? 'Adding...' : 'Add Business Head'}</button>
        </form>
      </Modal>

      {/* Add BM Modal */}
      <Modal open={showAddBM} onClose={() => setShowAddBM(false)} title="Add Branch Manager">
        <form onSubmit={handleAddBM} className="space-y-4">
          <div><label className="label">Full Name *</label><input required className="input" value={addBMForm.name} onChange={e => setAddBMForm({ ...addBMForm, name: e.target.value })} /></div>
          <div><label className="label">Email *</label><input type="email" required className="input" value={addBMForm.email} onChange={e => setAddBMForm({ ...addBMForm, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={addBMForm.phone} onChange={e => setAddBMForm({ ...addBMForm, phone: e.target.value })} /></div>
          <div><label className="label">Region</label><input className="input" value={addBMForm.region} onChange={e => setAddBMForm({ ...addBMForm, region: e.target.value })} /></div>
          <div>
            <label className="label">Assign to Business Head</label>
            <select className="input" value={addBMForm.bhId} onChange={e => setAddBMForm({ ...addBMForm, bhId: e.target.value })}>
              <option value="">-- Select Business Head --</option>
              {bhs.map(bh => <option key={bh.id} value={bh.id}>{bh.name} ({bh.region})</option>)}
            </select>
          </div>
          <div><label className="label">Password <span className="text-gray-400 font-normal">(blank = BM@1234)</span></label><input type="password" className="input" value={addBMForm.password} onChange={e => setAddBMForm({ ...addBMForm, password: e.target.value })} /></div>
          <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? 'Adding...' : 'Add Branch Manager'}</button>
        </form>
      </Modal>
    </div>
  );
}
