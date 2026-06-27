import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { hasPermission }         from './hooks/usePermission';
import { PortalApiProvider }     from '../shared/context/PortalApiContext';
import adminApi                  from './utils/adminApi';
import ProtectedRoute            from './components/ProtectedRoute';
import Sidebar                   from './components/Sidebar';
import TopBar                    from './components/TopBar';
import LoginPage                 from './pages/LoginPage';
import ForgotPasswordPage        from './pages/ForgotPasswordPage';
import ResetPasswordPage         from './pages/ResetPasswordPage';
import DashboardPage             from './pages/DashboardPage';
import EventsPage                from './pages/EventsPage';
import EventFormPage             from './pages/EventFormPage';
import NewsPage                  from './pages/NewsPage';
import NewsEditorPage            from './pages/NewsEditorPage';
import MediaLibraryPage          from './pages/MediaLibraryPage';
import ContactsPage              from './pages/ContactsPage';
import FranchisesPage            from './pages/FranchisesPage';
import AdminCareersPage          from './pages/CareersPage';
import AdminUsersPage            from './pages/AdminUsersPage';
import ContentApprovalsPage      from './pages/ContentApprovalsPage';
import BranchManagementPage      from './pages/BranchManagementPage';
import './admin.css';

/* ── PermissionRoute: super admins pass all checks ─────────────── */
function PermissionRoute({ perm, children }) {
  const { admin } = useAuth();
  if (perm && !hasPermission(admin, perm)) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return children;
}

/* ── RequireSuperAdmin: guards super-admin-only pages ───────────── */
function RequireSuperAdmin({ children }) {
  const { admin } = useAuth();
  if (admin?.role !== 'super_admin') return <Navigate to="/admin/dashboard" replace />;
  return children;
}

function AdminLayout() {
  const [collapsed,  setCollapsed]  = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [badges,     setBadges]     = useState({});
  const { admin, showTimeout, stayLoggedIn, logout } = useAuth();

  // Poll for badge counts every 30 s — only for permitted sections
  useEffect(() => {
    if (!admin) return;

    const fetchBadges = () => {
      if (hasPermission(admin, 'contacts')) {
        adminApi.get('/contacts/badge')
          .then(res => setBadges(b => ({ ...b, contacts: res.count || 0 })))
          .catch(() => {});
      }
      if (hasPermission(admin, 'franchise')) {
        adminApi.get('/franchise/badge')
          .then(res => setBadges(b => ({ ...b, franchise: res.count || 0 })))
          .catch(() => {});
      }
      if (hasPermission(admin, 'careers')) {
        adminApi.get('/careers/badge')
          .then(res => setBadges(b => ({ ...b, careers: res.count || 0 })))
          .catch(() => {});
      }
      // Pending content approvals badge
      adminApi.get('/approvals', { params: { status: 'pending', limit: 1 } })
        .then(res => setBadges(b => ({ ...b, approvals: res.counts?.pending || 0 })))
        .catch(() => {});
    };

    fetchBadges();
    const id = setInterval(fetchBadges, 30000);
    return () => clearInterval(id);
  }, [admin]);

  return (
    <PortalApiProvider api={adminApi} role="super_admin">
    <div className="admin-root admin-layout">

      <Sidebar
        collapsed={collapsed}
        onToggle={() => { setCollapsed(v => !v); setMobileOpen(false); }}
        className={mobileOpen ? 'mobile-open' : ''}
        badges={badges}
      />

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(6,21,40,0.55)',
            backdropFilter: 'blur(2px)',
            zIndex: 199,
          }}
        />
      )}

      <div className={`admin-main${collapsed ? ' collapsed' : ''}`}>
        <TopBar onMobileMenu={() => setMobileOpen(v => !v)} />
        <main className="admin-content">
          <Routes>
            <Route path="dashboard" element={
              <PermissionRoute perm="dashboard"><DashboardPage /></PermissionRoute>
            } />
            <Route path="events" element={
              <PermissionRoute perm="events"><EventsPage /></PermissionRoute>
            } />
            <Route path="events/new" element={
              <PermissionRoute perm="events"><EventFormPage /></PermissionRoute>
            } />
            <Route path="events/:id/edit" element={
              <PermissionRoute perm="events"><EventFormPage /></PermissionRoute>
            } />
            <Route path="news" element={
              <PermissionRoute perm="news"><NewsPage /></PermissionRoute>
            } />
            <Route path="news/new" element={
              <PermissionRoute perm="news"><NewsEditorPage /></PermissionRoute>
            } />
            <Route path="news/:id/edit" element={
              <PermissionRoute perm="news"><NewsEditorPage /></PermissionRoute>
            } />
            <Route path="media" element={
              <PermissionRoute perm="media"><MediaLibraryPage /></PermissionRoute>
            } />
            <Route path="contacts" element={
              <PermissionRoute perm="contacts"><ContactsPage /></PermissionRoute>
            } />
            <Route path="franchise" element={
              <PermissionRoute perm="franchise"><FranchisesPage /></PermissionRoute>
            } />
            <Route path="careers" element={
              <PermissionRoute perm="careers"><AdminCareersPage /></PermissionRoute>
            } />
            <Route path="admin-users" element={
              <RequireSuperAdmin><AdminUsersPage /></RequireSuperAdmin>
            } />
            <Route path="content-approvals" element={
              <RequireSuperAdmin><ContentApprovalsPage /></RequireSuperAdmin>
            } />
            <Route path="branch-management" element={
              <RequireSuperAdmin><BranchManagementPage /></RequireSuperAdmin>
            } />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </main>
      </div>

      {showTimeout && (
        <div className="timeout-overlay">
          <div className="timeout-modal">
            <div className="timeout-icon">⏱</div>
            <h3>Session Expiring Soon</h3>
            <p>You'll be signed out in <strong>5 minutes</strong> due to inactivity. Would you like to stay logged in?</p>
            <div className="timeout-actions">
              <button className="timeout-stay"  onClick={stayLoggedIn}>Stay Logged In</button>
              <button className="timeout-leave" onClick={() => logout()}>Sign Out</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </PortalApiProvider>
  );
}

export default function AdminApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login"           element={<LoginPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password"  element={<ResetPasswordPage />} />
        <Route path="*" element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        } />
      </Routes>
    </AuthProvider>
  );
}
