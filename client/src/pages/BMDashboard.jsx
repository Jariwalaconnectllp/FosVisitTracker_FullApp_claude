import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../services/api';
import StatCard from '../components/Dashboard/StatCard';
import { CardSkeleton } from '../components/common/Loader';
import { getAchievementColor } from '../components/Dashboard/VisitProgressBar';
import { timeAgoLabel } from '../utils/dateHelpers';

export default function BMDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/visits/dashboard-stats').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[1,2,3,4].map(i => <CardSkeleton key={i} />)}</div>;

  const teamAchievement = data?.totalTarget > 0 ? Math.round((data.totalVisits / data.totalTarget) * 100) : 0;
  const sorted = [...(data?.salesmanPerformance || [])].sort((a, b) => {
    const pa = a.target > 0 ? a.visitsDone / a.target : 0;
    const pb = b.target > 0 ? b.visitsDone / b.target : 0;
    return pb - pa;
  });
  const chartData = sorted.map(s => ({ name: s.name.split(' ')[0], pct: s.target > 0 ? Math.round((s.visitsDone / s.target) * 100) : 0 }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Team Dashboard</h1>
          <p className="text-sm text-gray-500">{data?.team} salesmen • {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
        </div>
        <Link to="/log-visit" className="btn-primary">➕ Log My Visit</Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Team Size" value={data?.team || 0} icon="👥" color="blue" />
        <StatCard label="Total Target" value={data?.totalTarget || 0} icon="🎯" color="blue" />
        <StatCard label="Visits Done" value={data?.totalVisits || 0} icon="✅" color={teamAchievement >= 100 ? 'green' : teamAchievement >= 50 ? 'amber' : 'red'} sublabel={`${teamAchievement}% achieved`} />
        <StatCard label="My BM Visits" value={data?.bmVisits || 0} icon="🏢" color="gray" sublabel="this month" />
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Salesman Achievement %</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
              <XAxis type="number" domain={[0, 'dataMax']} fontSize={12} />
              <YAxis type="category" dataKey="name" width={70} fontSize={12} />
              <Tooltip />
              <Bar dataKey="pct" radius={[0,4,4,0]}>
                {chartData.map((d, i) => <Cell key={i} fill={d.pct >= 100 ? '#22c55e' : d.pct >= 50 ? '#f59e0b' : '#ef4444'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Salesman Performance</h3>
        <div className="table-container">
          <table className="table">
            <thead><tr>
              <th className="th">Salesman</th><th className="th">Target</th><th className="th">Done</th><th className="th">Achievement</th><th className="th">Last Visit</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {sorted.map(s => {
                const pct = s.target > 0 ? Math.round((s.visitsDone / s.target) * 100) : 0;
                const colors = getAchievementColor(pct);
                return (
                  <tr key={s.id} className="tr-hover">
                    <td className="td font-medium">{s.name}</td>
                    <td className="td">{s.target}</td>
                    <td className="td">{s.visitsDone}</td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <div className="w-24 progress-bar"><div className={`progress-fill ${colors.bar}`} style={{ width: `${Math.min(pct,100)}%` }} /></div>
                        <span className={`text-xs ${colors.text}`}>{pct}%</span>
                      </div>
                    </td>
                    <td className="td text-gray-400 text-xs">{timeAgoLabel(s.lastVisit)}</td>
                  </tr>
                );
              })}
              {sorted.length === 0 && <tr><td colSpan={5} className="td text-center py-12 text-gray-400">No salesmen in your team yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
