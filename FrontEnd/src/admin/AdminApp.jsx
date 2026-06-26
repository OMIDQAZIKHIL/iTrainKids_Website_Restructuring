import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute       from './components/ProtectedRoute';
import Sidebar              from './components/Sidebar';
import TopBar               from './components/TopBar';
import LoginPage            from './pages/LoginPage';
import ForgotPasswordPage   from './pages/ForgotPasswordPage';
import ResetPasswordPage    from './pages/ResetPasswordPage';
import DashboardPage        from './pages/DashboardPage';
import EventsPage           from './pages/EventsPage';
import EventFormPage        from './pages/EventFormPage';
import NewsPage             from './pages/NewsPage';
import NewsEditorPage       from './pages/NewsEditorPage';
import MediaLibraryPage     from './pages/MediaLibraryPage';
import ContactsPage         from './pages/ContactsPage';
import FranchisesPage       from './pages/FranchisesPage';
import AdminCareersPage     from './pages/CareersPage';
import adminApi             from './utils/adminApi';
import './admin.css';

function AdminLayout() {
  const [collapsed,  setCollapsed]  = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [badges,     setBadges]     = useState({});
  const { showTimeout, stayLoggedIn, logout } = useAuth();

  // Poll for notification badge counts every 30 s
  useEffect(() => {
    const fetchBadges = () => {
      adminApi.get('/contacts/badge')
        .then(res => setBadges(b => ({ ...b, contacts: res.count || 0 })))
        .catch(() => {});
      adminApi.get('/franchise/badge')
        .then(res => setBadges(b => ({ ...b, franchise: res.count || 0 })))
        .catch(() => {});
      adminApi.get('/careers/badge')
        .then(res => setBadges(b => ({ ...b, careers: res.count || 0 })))
        .catch(() => {});
    };
    fetchBadges();
    const id = setInterval(fetchBadges, 30000);
    return () => clearInterval(id);
  }, []);

  return (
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
            <Route path="dashboard"       element={<DashboardPage />} />
            <Route path="events"          element={<EventsPage />} />
            <Route path="events/new"      element={<EventFormPage />} />
            <Route path="events/:id/edit" element={<EventFormPage />} />
            <Route path="news"            element={<NewsPage />} />
            <Route path="news/new"        element={<NewsEditorPage />} />
            <Route path="news/:id/edit"   element={<NewsEditorPage />} />
            <Route path="media"            element={<MediaLibraryPage />} />
            <Route path="contacts"         element={<ContactsPage />} />
            <Route path="franchise"        element={<FranchisesPage />} />
            <Route path="careers"          element={<AdminCareersPage />} />
            <Route path="*"               element={<Navigate to="dashboard" replace />} />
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
