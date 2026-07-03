import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import Loader from '../components/common/Loader';
import { getAchievementColor } from '../components/Dashboard/VisitProgressBar';
import { formatDate } from '../utils/dateHelpers';

export default function BHBMDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/salesmen/bms/${id}`).then(r => setData(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader full />;
  if (!data) return <div className="card text-center py-12 text-gray-400">BM not found</div>;

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link to="/bh-dashboard" className="text-sm text-blue-600 hover:underline">← Back to Dashboard</Link>

      {/* BM Profile */}
      <div className="card">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-2xl">
            {data.name?.charAt(0)}
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{data.name}</h1>
            <p className="text-sm text-gray-500">{data.email} • {data.phone || '-'}</p>
            <p className="text-sm text-gray-500">Region: {data.region || '-'}</p>
            <span className={data.isActive ? 'badge-green' : 'badge-red'}>{data.isActive ? 'Active' : 'Inactive'}</span>
          </div>
          <div className="ml-auto grid grid-cols-2 gap-3">
            <div className="bg-blue-50 rounded-lg p-3 text-center">
              <p className="text-xs text-gray-400">Team Size</p>
              <p className="text-2xl font-bold text-blue-600">{data.teamSize}</p>
            </div>
            <div className="bg-amber-50 rounded-lg p-3 text-center">
              <p className="text-xs text-gray-400">BM Visits</p>
              <p className="text-2xl font-bold text-amber-600">{data.visitsThisMonth}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Salesmen Table */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Salesmen under {data.name}</h3>
        {data.teamMembers?.length > 0 ? (
          <div className="table-container">
            <table className="table">
              <thead><tr>
                <th className="th">Salesman</th>
                <th className="th">Email</th>
                <th className="th">Phone</th>
                <th className="th">Status</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {data.teamMembers.map(sm => (
                  <tr key={sm.id}>
                    <td className="td font-medium">{sm.name}</td>
                    <td className="td text-gray-500 text-xs">{sm.email}</td>
                    <td className="td text-gray-500">{sm.phone || '-'}</td>
                    <td className="td"><span className={sm.isActive ? 'badge-green' : 'badge-red'}>{sm.isActive ? 'Active' : 'Inactive'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-gray-400 py-8">No salesmen under this BM yet</p>
        )}
      </div>

      {/* Account Info */}
      <div className="card bg-gray-50">
        <p className="text-xs text-gray-400 font-mono">Account ID: {data.id}</p>
        <p className="text-xs text-gray-400 mt-1">Joined: {formatDate(data.createdAt)}</p>
        {data.bh && <p className="text-xs text-gray-400 mt-1">Business Head: {data.bh.name}</p>}
      </div>
    </div>
  );
}
