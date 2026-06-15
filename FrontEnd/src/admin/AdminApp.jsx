import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute         from './components/ProtectedRoute';
import Sidebar                from './components/Sidebar';
import TopBar                 from './components/TopBar';
import LoginPage              from './pages/LoginPage';
import ForgotPasswordPage     from './pages/ForgotPasswordPage';
import ResetPasswordPage      from './pages/ResetPasswordPage';
import DashboardPage          from './pages/DashboardPage';
import './admin.css';

function AdminLayout() {
  const [collapsed,  setCollapsed]  = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { showTimeout, stayLoggedIn, logout } = useAuth();

  return (
    <div className="admin-root admin-layout">

      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggle={() => { setCollapsed(v => !v); setMobileOpen(false); }}
        className={mobileOpen ? 'mobile-open' : ''}
      />

      {/* Mobile overlay */}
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

      {/* Main */}
      <div className={`admin-main${collapsed ? ' collapsed' : ''}`}>
        <TopBar onMobileMenu={() => setMobileOpen(v => !v)} />
        <main className="admin-content">
          <Routes>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="*"         element={<Navigate to="dashboard" replace />} />
          </Routes>
        </main>
      </div>

      {/* Session timeout warning */}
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
