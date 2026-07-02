import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatCard from '../components/Dashboard/StatCard';
import Modal from '../components/common/Modal';
import { TableSkeleton } from '../components/common/Loader';
import { formatDate } from '../utils/dateHelpers';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [bms, setBms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedBM, setSelectedBM] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showResetPw, setShowResetPw] = useState(false);
  const [bmDetail, setBmDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', region: '' });
  const [addForm, setAddForm] = useState({ name: '', email: '', phone: '', region: '', password: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([api.get('/visits/dashboard-stats'), api.get('/salesmen/bms')])
      .then(([s, b]) => { setStats(s.data); setBms(b.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const openDetail = async (bm) => {
    setSelectedBM(bm);
    setShowDetail(true);
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/salesmen/bms/${bm.id}`);
      setBmDetail(data);
    } catch {
      toast.error('Failed to load BM details');
    } finally {
      setDetailLoading(false);
    }
  };

  const openEdit = (bm) => {
    setSelectedBM(bm);
    setEditForm({ name: bm.name, email: bm.email, phone: bm.phone || '', region: bm.region || '' });
    setShowEdit(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/salesmen/bms', addForm);
      toast.success('Branch Manager added successfully');
      setShowAdd(false);
      setAddForm({ name: '', email: '', phone: '', region: '', password: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add BM');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/salesmen/bms/${selectedBM.id}`, editForm);
      toast.success('BM details updated');
      setShowEdit(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error('Password must be at least 6 characters');
    setSaving(true);
    try {
      await api.post('/auth/admin-reset-password', { userId: selectedBM.id, newPassword });
      toast.success('Password reset successfully');
      setShowResetPw(false);
      setNewPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setSaving(false);
    }
  };

  const toggleBM = async (bm) => {
    try {
      await api.patch(`/salesmen/bms/${bm.id}/toggle`);
      toast.success(`BM ${bm.isActive ? 'deactivated' : 'activated'}`);
      fetchData();
    } catch {
      toast.error('Failed to update');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
          <p className="text-sm text-gray-500">Manage Branch Managers and system settings</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">➕ Add Branch Manager</button>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="card h-24 skeleton" />)}</div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="Total Salesmen" value={stats?.totalUsers || 0} icon="👥" color="blue" />
          <StatCard label="Total Visits (This Month)" value={stats?.totalVisits || 0} icon="✅" color="green" />
          <StatCard label="Total Dealers" value={stats?.totalDealers || 0} icon="🏪" color="gray" />
        </div>
      )}

      {/* BM Table */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Branch Managers ({bms.length})</h3>
        {loading ? <TableSkeleton rows={4} cols={6} /> : (
          <div className="table-container">
            <table className="table">
              <thead><tr>
                <th className="th">Name</th>
                <th className="th">Email</th>
                <th className="th">Phone</th>
                <th className="th">Region</th>
                <th className="th">Team Size</th>
                <th className="th">Status</th>
                <th className="th">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {bms.map(b => (
                  <tr key={b.id} className="tr-hover">
                    <td className="td">
                      <button onClick={() => openDetail(b)} className="font-medium text-blue-600 hover:underline text-left">
                        {b.name}
                      </button>
                    </td>
                    <td className="td text-gray-500 text-xs">{b.email}</td>
                    <td className="td text-gray-500">{b.phone || '-'}</td>
                    <td className="td text-gray-500">{b.region || '-'}</td>
                    <td className="td text-center">{b.teamSize || 0}</td>
                    <td className="td">
                      <span className={b.isActive ? 'badge-green' : 'badge-red'}>{b.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="td">
                      <div className="flex gap-1 flex-wrap">
                        <button onClick={() => openEdit(b)} className="btn-secondary py-1 px-2 text-xs">✏️ Edit</button>
                        <button onClick={() => { setSelectedBM(b); setShowResetPw(true); }} className="btn-secondary py-1 px-2 text-xs">🔑 Reset PW</button>
                        <button onClick={() => toggleBM(b)} className={`py-1 px-2 text-xs btn ${b.isActive ? 'btn-danger' : 'btn-success'}`}>
                          {b.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {bms.length === 0 && (
                  <tr><td colSpan={7} className="td text-center py-12 text-gray-400">No Branch Managers yet. Add one!</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* BM Detail Modal */}
      <Modal open={showDetail} onClose={() => { setShowDetail(false); setBmDetail(null); }} title="BM Details" size="lg">
        {detailLoading ? (
          <div className="space-y-3"><TableSkeleton rows={4} cols={3} /></div>
        ) : bmDetail ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-2xl">
                {bmDetail.name?.charAt(0)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">{bmDetail.name}</h3>
                <p className="text-sm text-gray-500">{bmDetail.email}</p>
                <span className={bmDetail.isActive ? 'badge-green' : 'badge-red'}>{bmDetail.isActive ? 'Active' : 'Inactive'}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-gray-400 text-xs mb-1">Phone</p>
                <p className="font-medium">{bmDetail.phone || '-'}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-gray-400 text-xs mb-1">Region</p>
                <p className="font-medium">{bmDetail.region || '-'}</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-3">
                <p className="text-gray-400 text-xs mb-1">Team Size</p>
                <p className="text-2xl font-bold text-blue-600">{bmDetail.teamSize}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-gray-400 text-xs mb-1">BM's Own Visits (This Month)</p>
                <p className="text-2xl font-bold text-green-600">{bmDetail.visitsThisMonth}</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-500">
              <p>Account ID: <span className="font-mono text-gray-700">{bmDetail.id}</span></p>
              <p className="mt-1">Created: {formatDate(bmDetail.createdAt)}</p>
            </div>

            {bmDetail.teamMembers?.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">Salesmen under this BM:</p>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {bmDetail.teamMembers.map(sm => (
                    <div key={sm.id} className="flex justify-between items-center px-3 py-2 bg-white rounded-lg border border-gray-100 text-sm">
                      <span className="font-medium">{sm.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 text-xs">{sm.email}</span>
                        <span className={sm.isActive ? 'badge-green' : 'badge-red'}>{sm.isActive ? 'Active' : 'Inactive'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <button onClick={() => { setShowDetail(false); openEdit(bmDetail); }} className="btn-secondary flex-1">✏️ Edit Details</button>
              <button onClick={() => { setShowDetail(false); setSelectedBM(bmDetail); setShowResetPw(true); }} className="btn-secondary flex-1">🔑 Reset Password</button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Edit BM Modal */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title={`Edit BM — ${selectedBM?.name}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input required className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Email *</label>
            <input type="email" required className="input" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
          </div>
          <div>
            <label className="label">Region</label>
            <input className="input" value={editForm.region} onChange={(e) => setEditForm({ ...editForm, region: e.target.value })} />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? 'Saving...' : 'Save Changes'}</button>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal open={showResetPw} onClose={() => { setShowResetPw(false); setNewPassword(''); }} title={`Reset Password — ${selectedBM?.name}`}>
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-700">
            ⚠️ You are resetting the password for <strong>{selectedBM?.name}</strong> ({selectedBM?.email}). They will need to use this new password to log in.
          </div>
          <div>
            <label className="label">New Password *</label>
            <div className="relative">
              <input
                type={showNewPw ? 'text' : 'password'}
                required
                className="input pr-12"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
              <button type="button" onClick={() => setShowNewPw(!showNewPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showNewPw ? '🙈' : '👁️'}
              </button>
            </div>
          </div>
          <button type="submit" disabled={saving || newPassword.length < 6} className="btn-primary w-full">
            {saving ? 'Resetting...' : '🔑 Reset Password'}
          </button>
        </form>
      </Modal>

      {/* Add BM Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Branch Manager">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input required className="input" value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Email *</label>
            <input type="email" required className="input" value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} placeholder="jay@jariwala.co.in" />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })} />
          </div>
          <div>
            <label className="label">Region</label>
            <input className="input" value={addForm.region} onChange={(e) => setAddForm({ ...addForm, region: e.target.value })} />
          </div>
          <div>
            <label className="label">Password <span className="text-gray-400 font-normal">(leave blank for BM@1234)</span></label>
            <input className="input" type="password" value={addForm.password} onChange={(e) => setAddForm({ ...addForm, password: e.target.value })} placeholder="Default: BM@1234" />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? 'Adding...' : 'Add Branch Manager'}</button>
        </form>
      </Modal>
    </div>
  );
}
