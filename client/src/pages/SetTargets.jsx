import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { TableSkeleton } from '../components/common/Loader';
import { MONTHS, currentMonthYear } from '../utils/dateHelpers';
import { getAchievementColor } from '../components/Dashboard/VisitProgressBar';

export default function SetTargets() {
  const { month: curM, year: curY } = currentMonthYear();
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(curM);
  const [year, setYear] = useState(curY);
  const [editValues, setEditValues] = useState({});
  const [bulkValue, setBulkValue] = useState('');
  const [saving, setSaving] = useState(null);

  const fetchTeam = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/targets/team', { params: { month, year } });
      setTeam(data);
      const ev = {};
      data.forEach(s => ev[s.id] = s.target);
      setEditValues(ev);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTeam(); }, [month, year]);

  const saveTarget = async (salesmanId) => {
    setSaving(salesmanId);
    try {
      await api.post('/targets', { salesmanId, targetMonth: month, targetYear: year, targetCount: editValues[salesmanId] });
      toast.success('Target updated');
      fetchTeam();
    } catch {
      toast.error('Failed to save');
    } finally {
      setSaving(null);
    }
  };

  const saveBulk = async () => {
    if (!bulkValue) return toast.error('Enter a target value');
    try {
      await api.post('/targets/bulk', { salesmanIds: team.map(t => t.id), targetMonth: month, targetYear: year, targetCount: bulkValue });
      toast.success('Bulk targets set for all salesmen');
      setBulkValue('');
      fetchTeam();
    } catch {
      toast.error('Failed to set bulk targets');
    }
  };

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-1">Set Visit Targets</h1>
      <p className="text-sm text-gray-500 mb-6">Assign monthly visit targets to your team</p>

      <div className="card mb-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">Month</label>
          <select className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Year</label>
          <select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[curY, curY + 1, curY - 1].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="label">Bulk Set Target (applies to all)</label>
          <div className="flex gap-2">
            <input type="number" className="input" placeholder="e.g. 60" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} />
            <button onClick={saveBulk} className="btn-secondary whitespace-nowrap">Apply to All</button>
          </div>
        </div>
      </div>

      {loading ? <div className="card"><TableSkeleton rows={6} cols={5} /></div> : (
        <div className="table-container">
          <table className="table">
            <thead><tr>
              <th className="th">Salesman</th><th className="th">Current Target</th><th className="th">Visits Done</th><th className="th">Achievement</th><th className="th">Action</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {team.map(s => {
                const colors = getAchievementColor(s.achievementPct);
                return (
                  <tr key={s.id}>
                    <td className="td font-medium">{s.name}<p className="text-xs text-gray-400 font-normal">{s.email}</p></td>
                    <td className="td">
                      <input type="number" className="input w-24" value={editValues[s.id] ?? s.target} onChange={(e) => setEditValues({ ...editValues, [s.id]: e.target.value })} />
                    </td>
                    <td className="td">{s.visitsDone}</td>
                    <td className="td"><span className={colors.badge}>{s.achievementPct}%</span></td>
                    <td className="td">
                      <button onClick={() => saveTarget(s.id)} disabled={saving === s.id} className="btn-primary py-1.5 px-3 text-xs">
                        {saving === s.id ? 'Saving...' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {team.length === 0 && <tr><td colSpan={5} className="td text-center py-12 text-gray-400">No salesmen found</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
