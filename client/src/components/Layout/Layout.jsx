import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useState, useEffect } from 'react';
import api from '../../services/api';
import { COMPANY_NAME, COMPANY_TAGLINE, LOGO_PATH, USE_LOGO, APP_TITLE } from '../../config';

// Update browser tab title
document.title = APP_TITLE;

const icons = {
  dashboard: '📊', logVisit: '➕', myVisits: '📋', targets: '🎯',
  bmDashboard: '🏢', setTargets: '📝', manageSalesmen: '👥', manageDealers: '🏪',
  reports: '📈', admin: '⚙️', notifications: '🔔', dealers: '🏪',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api.get('/notifications').then(r => setUnread(r.data.unreadCount)).catch(() => {});
    const interval = setInterval(() => {
      api.get('/notifications').then(r => setUnread(r.data.unreadCount)).catch(() => {});
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const salesmanLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/log-visit', label: 'Log Visit', icon: '➕', primary: true },
    { to: '/my-visits', label: 'My Visits', icon: '📋' },
    { to: '/targets', label: 'My Targets', icon: '🎯' },
  ];

  const bmLinks = [
    { to: '/bm-dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/log-visit', label: 'Log Visit', icon: '➕', primary: true },
    { to: '/my-visits', label: 'My Visits', icon: '📋' },
    { to: '/set-targets', label: 'Set Targets', icon: '🎯' },
    { to: '/manage-salesmen', label: 'Salesmen', icon: '👥' },
    { to: '/manage-dealers', label: 'Dealers', icon: '🏪' },
    { to: '/import', label: 'Import Data', icon: '📥' },
    { to: '/reports', label: 'Reports', icon: '📈' },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Admin Panel', icon: '⚙️' },
    { to: '/manage-dealers', label: 'Dealers', icon: '🏪' },
    { to: '/import', label: 'Import Data', icon: '📥' },
    { to: '/reports', label: 'Reports', icon: '📈' },
  ];

  const links = user?.role === 'BM' ? bmLinks : user?.role === 'ADMIN' ? adminLinks : salesmanLinks;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-blue-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-blue-600 font-bold text-lg">
            {user?.name?.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-white text-sm truncate">{user?.name}</p>
            <p className="text-blue-200 text-xs">{user?.role} {user?.region && `• ${user.region}`}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors
              ${link.primary ? 'bg-white text-blue-700 hover:bg-blue-50 mt-1 mb-1 shadow-sm' :
              isActive ? 'bg-blue-700 text-white' : 'text-blue-100 hover:bg-blue-700 hover:text-white'}`
            }
          >
            <span className="text-base">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-blue-700 space-y-1">
        <NavLink to="/notifications" onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-blue-100 hover:bg-blue-700 hover:text-white transition-colors">
          <span className="text-base">🔔</span>
          Notifications
          {unread > 0 && <span className="ml-auto bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[20px] text-center">{unread}</span>}
        </NavLink>
        <NavLink to="/change-password" onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-blue-100 hover:bg-blue-700 hover:text-white transition-colors">
          <span className="text-base">🔒</span>
          Change Password
        </NavLink>
        <button onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-blue-100 hover:bg-red-600 hover:text-white transition-colors">
          <span className="text-base">🚪</span> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex w-64 bg-blue-800 flex-col flex-shrink-0">
        <div className="p-4 border-b border-blue-700">
          {USE_LOGO ? (
            <img src={LOGO_PATH} alt={COMPANY_NAME} className="h-10 object-contain mb-1" />
          ) : (
            <h1 className="text-white font-bold text-lg">🗺️ {COMPANY_NAME}</h1>
          )}
          <p className="text-blue-300 text-xs">{COMPANY_TAGLINE}</p>
        </div>
        <SidebarContent />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 bg-blue-800 flex flex-col shadow-2xl">
            <div className="p-4 border-b border-blue-700 flex justify-between items-center">
              {USE_LOGO ? (
                <img src={LOGO_PATH} alt={COMPANY_NAME} className="h-8 object-contain" />
              ) : (
                <h1 className="text-white font-bold text-lg">🗺️ {COMPANY_NAME}</h1>
              )}
              <button onClick={() => setMobileOpen(false)} className="text-white text-2xl">✕</button>
            </div>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-sm lg:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden text-gray-500 hover:text-gray-700">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
            <h2 className="text-sm font-medium text-gray-500 lg:hidden">FOS Tracker</h2>
          </div>
          <div className="flex items-center gap-3">
            <NavLink to="/notifications" className="relative text-gray-500 hover:text-gray-700">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
              {unread > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">{unread}</span>}
            </NavLink>
            <span className="text-sm text-gray-600 hidden sm:block">{user?.name}</span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
