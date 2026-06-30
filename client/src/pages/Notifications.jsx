import { useEffect, useState } from 'react';
import api from '../services/api';
import Loader from '../components/common/Loader';
import { formatDateTime } from '../utils/dateHelpers';

const TYPE_ICON = { TARGET_SET: '🎯', TARGET_ACHIEVED: '🎉', VISIT_REMINDER: '⏰', SYSTEM: '📢' };

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    api.get('/notifications').then(r => setNotifications(r.data.notifications)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    fetchData();
  };

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    fetchData();
  };

  if (loading) return <Loader full />;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold text-gray-900">Notifications</h1>
        <button onClick={markAllRead} className="btn-secondary text-xs">Mark all as read</button>
      </div>
      <div className="space-y-2">
        {notifications.map(n => (
          <div key={n.id} onClick={() => !n.isRead && markRead(n.id)} className={`card flex gap-3 cursor-pointer ${!n.isRead ? 'border-l-4 border-l-blue-500' : ''}`}>
            <span className="text-xl">{TYPE_ICON[n.type] || '📢'}</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">{n.title}</p>
              <p className="text-sm text-gray-500">{n.message}</p>
              <p className="text-xs text-gray-400 mt-1">{formatDateTime(n.createdAt)}</p>
            </div>
            {!n.isRead && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />}
          </div>
        ))}
        {notifications.length === 0 && <div className="card text-center py-12 text-gray-400">No notifications yet</div>}
      </div>
    </div>
  );
}
