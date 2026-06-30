import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';
import api from '../services/api';
import StatCard from '../components/Dashboard/StatCard';
import { CardSkeleton } from '../components/common/Loader';
import { formatDate, timeAgoLabel } from '../utils/dateHelpers';
import { purposeLabel, statusBadge } from '../utils/formatters';
import { getAchievementColor } from '../components/Dashboard/VisitProgressBar';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/visits/dashboard-stats').then(r => { if (active) setData(r.data); }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const target = data?.target?.targetCount || 0;
  const done = data?.visitsDone || 0;
  const pct = target > 0 ? Math.round((done / target) * 100) : 0;
  const colors = getAchievementColor(pct);
  const chartData = [{ name: 'Achievement', value: Math.min(pct, 100), fill: pct >= 100 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444' }];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">My Dashboard</h1>
          <p className="text-sm text-gray-500">{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} overview</p>
        </div>
        <Link to="/log-visit" className="btn-primary">➕ Log New Visit</Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Monthly Target" value={target} icon="🎯" color="blue" />
        <StatCard label="Visits Done" value={done} icon="✅" color={pct >= 100 ? 'green' : pct >= 50 ? 'amber' : 'red'} sublabel={`${pct}% achieved`} />
        <StatCard label="This Week" value={data?.visitsThisWeek || 0} icon="📅" color="blue" />
        <StatCard label="Dealers Visited" value={data?.topDealers?.length || 0} icon="🏪" color="gray" sublabel="this month" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Achievement Chart */}
        <div className="card flex flex-col items-center">
          <h3 className="font-semibold text-gray-900 mb-2 self-start">Target Achievement</h3>
          <div className="w-full h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart innerRadius="70%" outerRadius="100%" data={chartData} startAngle={90} endAngle={-270}>
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar background dataKey="value" cornerRadius={10} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-bold ${colors.text}`}>{pct}%</span>
              <span className="text-xs text-gray-400">{done} of {target}</span>
            </div>
          </div>
        </div>

        {/* Top Dealers */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">Top Visited Dealers</h3>
          {data?.topDealers?.length ? (
            <div className="space-y-2">
              {data.topDealers.map((td, i) => (
                <div key={td.dealerId} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold text-gray-400 w-4">{i+1}</span>
                    <span className="text-sm text-gray-700 truncate">{td.dealer?.name}</span>
                  </div>
                  <span className="badge-blue flex-shrink-0">{td._count.id} visits</span>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-gray-400 py-8 text-center">No visits logged yet this month</p>}
        </div>

        {/* Planned Visits */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">Upcoming Planned Visits</h3>
          {data?.plannedVisits?.length ? (
            <div className="space-y-2">
              {data.plannedVisits.map(v => (
                <div key={v.id} className="py-2 border-b border-gray-50 last:border-0">
                  <p className="text-sm font-medium text-gray-700">{v.dealer?.name}</p>
                  <p className="text-xs text-gray-400">{formatDate(v.visitDate)}</p>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-gray-400 py-8 text-center">No planned visits</p>}
        </div>
      </div>

      {/* Recent Visits */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-gray-900">Recent Visits</h3>
          <Link to="/my-visits" className="text-sm text-blue-600 hover:underline">View all →</Link>
        </div>
        {data?.recentVisits?.length ? (
          <div className="space-y-3">
            {data.recentVisits.map(v => (
              <div key={v.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0 text-sm font-semibold">
                  {v.dealer?.name?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-gray-900 truncate">{v.dealer?.name}</p>
                    <span className={statusBadge(v.status)}>{v.status}</span>
                  </div>
                  <p className="text-xs text-gray-400">{formatDate(v.visitDate)} • {purposeLabel(v.purpose)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-gray-400 py-8 text-center">No visits yet. <Link to="/log-visit" className="text-blue-600">Log your first visit</Link></p>}
      </div>
    </div>
  );
}
