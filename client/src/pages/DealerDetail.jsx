import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import Loader from '../components/common/Loader';
import { formatDate, timeAgoLabel } from '../utils/dateHelpers';
import { purposeLabel, categoryBadge } from '../utils/formatters';

export default function DealerDetail() {
  const { id } = useParams();
  const [dealer, setDealer] = useState(null);
  const [visits, setVisits] = useState([]);
  const [filterRole, setFilterRole] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/dealers/${id}`),
      api.get(`/dealers/${id}/visits`, { params: { visitorRole: filterRole || undefined } }),
    ]).then(([d, v]) => { setDealer(d.data); setVisits(v.data.visits); }).finally(() => setLoading(false));
  }, [id, filterRole]);

  if (loading) return <Loader full />;
  if (!dealer) return <div className="card text-center py-12 text-gray-400">Dealer not found</div>;

  const lastVisit = visits[0];

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex justify-between items-start flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{dealer.name}</h1>
            <p className="text-sm text-gray-500">{dealer.shopName}</p>
          </div>
          <span className={categoryBadge(dealer.category)}>{dealer.category}</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-sm">
          <div><p className="text-gray-400 text-xs">Dealer Code</p><p>{dealer.dealerCode}</p></div>
          <div><p className="text-gray-400 text-xs">City</p><p>{dealer.city}</p></div>
          <div><p className="text-gray-400 text-xs">Phone</p><p>{dealer.phone || '-'}</p></div>
          <div><p className="text-gray-400 text-xs">Last Visit</p><p>{timeAgoLabel(lastVisit?.visitDate)}</p></div>
        </div>
        {dealer.assignments?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-2">Assigned Salesmen</p>
            <div className="flex flex-wrap gap-2">
              {dealer.assignments.map(a => <span key={a.id} className="badge-blue">{a.salesman.name}</span>)}
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
          <h3 className="font-semibold text-gray-900">Visit History ({visits.length})</h3>
          <select className="input w-44" value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
            <option value="">All Visitors</option>
            <option value="SALESMAN">Salesman Only</option>
            <option value="BM">BM Only</option>
          </select>
        </div>
        <div className="space-y-3">
          {visits.map(v => (
            <div key={v.id} className="flex gap-3 p-3 rounded-lg hover:bg-gray-50">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm flex-shrink-0 ${v.visitorRole === 'BM' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                {v.visitor.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <p className="text-sm font-medium text-gray-900">{v.visitor.name} <span className={v.visitorRole === 'BM' ? 'badge-amber ml-1' : 'badge-blue ml-1'}>{v.visitorRole}</span></p>
                  <span className="text-xs text-gray-400">{formatDate(v.visitDate)}</span>
                </div>
                <p className="text-xs text-gray-500">{purposeLabel(v.purpose)}</p>
              </div>
            </div>
          ))}
          {visits.length === 0 && <p className="text-center text-gray-400 py-8">No visits recorded yet</p>}
        </div>
      </div>
    </div>
  );
}
