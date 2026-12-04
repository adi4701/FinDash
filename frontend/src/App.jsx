import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ProtectedRoute } from './components/ProtectedRoute';

import Landing from './pages/Landing';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Records = lazy(() => import('./pages/Records'));
const Insights = lazy(() => import('./pages/Insights'));
const AuditLog = lazy(() => import('./pages/AuditLog'));
const Users = lazy(() => import('./pages/Users'));

function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#FAFAFB] flex items-center justify-center">
      <div className="w-5 h-5 border-2 border-zinc-300 border-t-zinc-900 rounded-full animate-spin" />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />

            <Route element={<DashboardLayout />}>
              {/* Open to all roles */}
              <Route element={<ProtectedRoute allowedRoles={['viewer', 'analyst', 'admin']} />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/insights" element={<Insights />} />
              </Route>

              {/* Open to analyst and admin */}
              <Route element={<ProtectedRoute allowedRoles={['analyst', 'admin']} />}>
                <Route path="/records" element={<Records />} />
                <Route path="/audit" element={<AuditLog />} />
              </Route>

              {/* Open to admin only */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="/users" element={<Users />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
