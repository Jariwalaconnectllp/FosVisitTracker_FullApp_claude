import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '../services/api';
import { TableSkeleton } from '../components/common/Loader';
import { MONTHS } from '../utils/dateHelpers';
import { getAchievementColor } from '../components/Dashboard/VisitProgressBar';

export default function Targets() {
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/targets/my').then(r => setTargets(r.data)).finally(() => setLoading(false));
  }, []);

  const chartData = [...targets].reverse().slice(-6).map(t => ({
    name: `${MONTHS[t.targetMonth - 1].slice(0, 3)} ${t.targetYear}`,
    Target: t.targetCount,
    Achieved: t.visitsDone,
  }));

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-1">My Targets</h1>
      <p className="text-sm text-gray-500 mb-6">Track your monthly visit targets vs achievements</p>

      <div className="card mb-6">
        <h3 className="font-semibold text-gray-900 mb-4">Last 6 Months Trend</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Target" fill="#94a3b8" radius={[4,4,0,0]} />
              <Bar dataKey="Achieved" fill="#2563eb" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {loading ? <div className="card"><TableSkeleton rows={6} cols={5} /></div> : (
        <div className="table-container">
          <table className="table">
            <thead><tr>
              <th className="th">Month</th><th className="th">Target</th><th className="th">Done</th><th className="th">Achievement</th><th className="th">Status</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {targets.map(t => {
                const colors = getAchievementColor(t.achievementPct);
                return (
                  <tr key={t.id}>
                    <td className="td font-medium">{MONTHS[t.targetMonth - 1]} {t.targetYear}</td>
                    <td className="td">{t.targetCount}</td>
                    <td className="td">{t.visitsDone}</td>
                    <td className="td">
                      <div className="w-32 progress-bar"><div className={`progress-fill ${colors.bar}`} style={{ width: `${Math.min(t.achievementPct,100)}%` }} /></div>
                      <span className="text-xs text-gray-400">{t.achievementPct}%</span>
                    </td>
                    <td className="td"><span className={colors.badge}>{t.achievementPct >= 100 ? 'Achieved' : t.achievementPct >= 50 ? 'On Track' : 'Behind'}</span></td>
                  </tr>
                );
              })}
              {targets.length === 0 && <tr><td colSpan={5} className="td text-center py-12 text-gray-400">No targets set yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
