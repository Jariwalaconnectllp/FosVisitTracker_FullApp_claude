import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout/Layout';
import Login from './pages/Login';
import Loader from './components/common/Loader';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const LogVisit = lazy(() => import('./pages/LogVisit'));
const MyVisits = lazy(() => import('./pages/MyVisits'));
const Targets = lazy(() => import('./pages/Targets'));
const BMDashboard = lazy(() => import('./pages/BMDashboard'));
const BHDashboard = lazy(() => import('./pages/BHDashboard'));
const BHBMDetail = lazy(() => import('./pages/BHBMDetail'));
const SetTargets = lazy(() => import('./pages/SetTargets'));
const ManageSalesmen = lazy(() => import('./pages/ManageSalesmen'));
const ManageDealers = lazy(() => import('./pages/ManageDealers'));
const Reports = lazy(() => import('./pages/Reports'));
const DealerDetail = lazy(() => import('./pages/DealerDetail'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Notifications = lazy(() => import('./pages/Notifications'));
const ImportData = lazy(() => import('./pages/ImportData'));
const ChangePassword = lazy(() => import('./pages/ChangePassword'));

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><Loader size="lg" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (user.role === 'BM') return <Navigate to="/bm-dashboard" />;
  if (user.role === 'BH') return <Navigate to="/bh-dashboard" />;
  if (user.role === 'ADMIN') return <Navigate to="/admin" />;
  return <Navigate to="/dashboard" />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader size="lg" /></div>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route index element={<RoleRedirect />} />
              <Route path="dashboard" element={<PrivateRoute roles={['SALESMAN']}><Dashboard /></PrivateRoute>} />
              <Route path="log-visit" element={<PrivateRoute roles={['SALESMAN', 'BM']}><LogVisit /></PrivateRoute>} />
              <Route path="my-visits" element={<PrivateRoute roles={['SALESMAN', 'BM']}><MyVisits /></PrivateRoute>} />
              <Route path="targets" element={<PrivateRoute roles={['SALESMAN']}><Targets /></PrivateRoute>} />
              <Route path="bm-dashboard" element={<PrivateRoute roles={['BM']}><BMDashboard /></PrivateRoute>} />
              <Route path="bh-dashboard" element={<PrivateRoute roles={['BH']}><BHDashboard /></PrivateRoute>} />
              <Route path="bh/bm/:id" element={<PrivateRoute roles={['BH','ADMIN']}><BHBMDetail /></PrivateRoute>} />
              <Route path="set-targets" element={<PrivateRoute roles={['BM', 'ADMIN']}><SetTargets /></PrivateRoute>} />
              <Route path="manage-salesmen" element={<PrivateRoute roles={['BM', 'BH', 'ADMIN']}><ManageSalesmen /></PrivateRoute>} />
              <Route path="manage-dealers" element={<PrivateRoute roles={['BM', 'BH', 'ADMIN']}><ManageDealers /></PrivateRoute>} />
              <Route path="reports" element={<PrivateRoute roles={['BM', 'BH', 'ADMIN']}><Reports /></PrivateRoute>} />
              <Route path="dealers/:id" element={<DealerDetail />} />
              <Route path="admin" element={<PrivateRoute roles={['ADMIN']}><AdminPanel /></PrivateRoute>} />
              <Route path="import" element={<PrivateRoute roles={['BM', 'BH', 'ADMIN']}><ImportData /></PrivateRoute>} />
              <Route path="change-password" element={<PrivateRoute><ChangePassword /></PrivateRoute>} />
              <Route path="notifications" element={<Notifications />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
