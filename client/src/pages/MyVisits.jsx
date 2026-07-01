import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { TableSkeleton } from '../components/common/Loader';
import Modal from '../components/common/Modal';
import { formatDate, formatDateTime, MONTHS, currentMonthYear } from '../utils/dateHelpers';import { purposeLabel, statusBadge } from '../utils/formatters';
import toast from 'react-hot-toast';

export default function MyVisits() {
  const { month: curM, year: curY } = currentMonthYear();
  const [visits, setVisits] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(curM);
  const [year, setYear] = useState(curY);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);

  const fetchVisits = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (month) params.month = month;
      if (year) params.year = year;
      if (status) params.status = status;
      const { data } = await api.get('/visits', { params });
      setVisits(data.visits);
      setTotal(data.total);
      setPages(data.pages);
    } finally {
      setLoading(false);
    }
  }, [page, month, year, status]);

  useEffect(() => { fetchVisits(); }, [fetchVisits]);

  const canEdit = (v) => (new Date() - new Date(v.createdAt)) < 24 * 60 * 60 * 1000;

  const handleDelete = async (id) => {
    if (!confirm('Delete this visit? This cannot be undone.')) return;
    try {
      await api.delete(`/visits/${id}`);
      toast.success('Visit deleted');
      setSelected(null);
      fetchVisits();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">My Visits</h1>
          <p className="text-sm text-gray-500">{total} visits found</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">Month</label>
          <select className="input" value={month} onChange={(e) => { setMonth(Number(e.target.value)); setPage(1); }}>
            <option value="">All</option>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Year</label>
          <select className="input" value={year} onChange={(e) => { setYear(Number(e.target.value)); setPage(1); }}>
            {[curY, curY - 1].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="COMPLETED">Completed</option>
            <option value="PLANNED">Planned</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? <div className="card"><TableSkeleton rows={8} cols={5} /></div> : (
        <>
          <div className="space-y-2">
            {visits.map(v => (
              <div key={v.id} onClick={() => setSelected(v)} className="card tr-hover flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-semibold flex-shrink-0">
                    {v.dealer?.name?.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{v.dealer?.name}</p>
                    <p className="text-xs text-gray-400">{formatDate(v.visitDate)} • {purposeLabel(v.purpose)}</p>
                    <p className="text-xs text-gray-300">Uploaded: {formatDateTime(v.createdAt)}</p>
                  </div>
                </div>
                <span className={statusBadge(v.status)}>{v.status}</span>
              </div>
            ))}
            {visits.length === 0 && <div className="card text-center py-12 text-gray-400">No visits found for selected filters</div>}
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Visit Details" size="md">
        {selected && (
          <div className="space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold text-gray-900">{selected.dealer?.name}</p>
                <p className="text-sm text-gray-500">{selected.dealer?.shopName}</p>
              </div>
              <span className={statusBadge(selected.status)}>{selected.status}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-gray-400 text-xs">Visit Date</p><p className="text-gray-800">{formatDate(selected.visitDate)}</p></div>
              <div><p className="text-gray-400 text-xs">Visit Time</p><p className="text-gray-800">{selected.visitTime || '-'}</p></div>
              <div><p className="text-gray-400 text-xs">Purpose</p><p className="text-gray-800">{purposeLabel(selected.purpose)}</p></div>
              <div><p className="text-gray-400 text-xs">Visitor</p><p className="text-gray-800">{selected.visitor?.name} ({selected.visitorRole})</p></div>
              <div className="col-span-2"><p className="text-gray-400 text-xs">Uploaded At</p><p className="text-gray-800 font-medium">{formatDateTime(selected.createdAt)}</p></div>
            </div>
            <div><p className="text-gray-400 text-xs">Remarks</p><p className="text-gray-700 text-sm">{selected.remarks}</p></div>
            {selected.outcome && <div><p className="text-gray-400 text-xs">Outcome</p><p className="text-gray-700 text-sm">{selected.outcome}</p></div>}
            {selected.nextAction && <div><p className="text-gray-400 text-xs">Next Action</p><p className="text-gray-700 text-sm">{selected.nextAction}</p></div>}
            {selected.photoUrl && <div><p className="text-gray-400 text-xs mb-1">Photo</p><img src={selected.photoUrl} className="rounded-lg w-full max-h-64 object-cover" /></div>}
            {canEdit(selected) && (
              <button onClick={() => handleDelete(selected.id)} className="btn-danger w-full mt-3">🗑️ Delete Visit</button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
