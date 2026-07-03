import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../services/api';
import StatCard from '../components/Dashboard/StatCard';
import { CardSkeleton } from '../components/common/Loader';
import { getAchievementColor } from '../components/Dashboard/VisitProgressBar';

export default function BHDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/salesmen/bhs/dashboard').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[1,2,3,4].map(i => <CardSkeleton key={i} />)}</div>;

  const overall = data?.overallPct || 0;
  const colors = getAchievementColor(overall);
  const chartData = (data?.bmBreakdown || []).map(bm => ({ name: bm.name.split(' ')[0], pct: bm.pct }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Business Head Dashboard</h1>
          <p className="text-sm text-gray-500">{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} overview</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total BMs" value={data?.totalBMs || 0} icon="👔" color="blue" />
        <StatCard label="Total Salesmen" value={data?.totalSalesmen || 0} icon="👥" color="blue" />
        <StatCard label="Total Target" value={data?.totalTarget || 0} icon="🎯" color="blue" />
        <StatCard label="Visits Done" value={data?.totalDone || 0} icon="✅" color={overall >= 100 ? 'green' : overall >= 50 ? 'amber' : 'red'} sublabel={`${overall}% achieved`} />
        <StatCard label="Total Dealers" value={data?.totalDealers || 0} icon="🏪" color="gray" />
      </div>

      {/* BM Performance Chart */}
      {chartData.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">BM-wise Achievement %</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" domain={[0, 'dataMax']} fontSize={12} />
                <YAxis type="category" dataKey="name" width={80} fontSize={12} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="pct" radius={[0, 4, 4, 0]}>
                  {chartData.map((d, i) => <Cell key={i} fill={d.pct >= 100 ? '#22c55e' : d.pct >= 50 ? '#f59e0b' : '#ef4444'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* BM Cards */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-4">Branch Manager Performance</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(data?.bmBreakdown || []).map(bm => {
            const c = getAchievementColor(bm.pct);
            return (
              <Link key={bm.id} to={`/bh/bm/${bm.id}`} className="card tr-hover block">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg">
                      {bm.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-blue-600 hover:underline">{bm.name}</p>
                      <p className="text-xs text-gray-400">{bm.region} • {bm.teamSize} salesmen</p>
                    </div>
                  </div>
                  <span className={c.badge}>{bm.pct}%</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-sm mb-3">
                  <div className="bg-gray-50 rounded-lg p-2">
                    <p className="text-xs text-gray-400">Target</p>
                    <p className="font-bold text-gray-700">{bm.totalTarget}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2">
                    <p className="text-xs text-gray-400">Done</p>
                    <p className={`font-bold ${c.text}`}>{bm.totalDone}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2">
                    <p className="text-xs text-gray-400">BM Visits</p>
                    <p className="font-bold text-amber-600">{bm.bmVisits}</p>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${c.bar}`} style={{ width: `${Math.min(bm.pct, 100)}%` }} />
                </div>
              </Link>
            );
          })}
          {(!data?.bmBreakdown || data.bmBreakdown.length === 0) && (
            <div className="col-span-2 card text-center py-12 text-gray-400">
              No BMs assigned to you yet. Ask Admin to assign BMs to your account.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
