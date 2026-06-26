import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { StaffAuthProvider }    from './context/AuthContext';
import { PortalApiProvider }    from '../shared/context/PortalApiContext';
import staffApi                 from './utils/staffApi';
import ProtectedRoute           from './components/ProtectedRoute';
import PermissionRoute          from './components/PermissionRoute';
import Sidebar                  from './components/Sidebar';
import TopBar                   from './components/TopBar';
import LoginPage                from './pages/LoginPage';
import RegisterPage             from './pages/RegisterPage';

// Reuse admin page components — PortalApiProvider swaps the API client to staffApi
import DashboardPage     from '../admin/pages/DashboardPage';
import ContactsPage      from '../admin/pages/ContactsPage';
import FranchisesPage    from '../admin/pages/FranchisesPage';
import AdminCareersPage  from '../admin/pages/CareersPage';
import EventsPage        from '../admin/pages/EventsPage';
import EventFormPage     from '../admin/pages/EventFormPage';
import NewsPage          from '../admin/pages/NewsPage';
import NewsEditorPage    from '../admin/pages/NewsEditorPage';
import MediaLibraryPage  from '../admin/pages/MediaLibraryPage';

import '../admin/admin.css';

function StaffLayout() {
  const [collapsed,  setCollapsed]  = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <PortalApiProvider api={staffApi} role="admin">
      <div className="admin-root admin-layout">

        <Sidebar
          collapsed={collapsed}
          onToggle={() => { setCollapsed(v => !v); setMobileOpen(false); }}
          className={mobileOpen ? 'mobile-open' : ''}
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
              <Route path="dashboard" element={<PermissionRoute perm="dashboard"><DashboardPage /></PermissionRoute>} />
              <Route path="contacts"  element={<PermissionRoute perm="contacts"><ContactsPage /></PermissionRoute>} />
              <Route path="franchise" element={<PermissionRoute perm="franchise"><FranchisesPage /></PermissionRoute>} />
              <Route path="careers"   element={<PermissionRoute perm="careers"><AdminCareersPage /></PermissionRoute>} />
              <Route path="events"    element={<PermissionRoute perm="events"><EventsPage /></PermissionRoute>} />
              <Route path="events/new"       element={<PermissionRoute perm="events"><EventFormPage /></PermissionRoute>} />
              <Route path="events/:id/edit"  element={<PermissionRoute perm="events"><EventFormPage /></PermissionRoute>} />
              <Route path="news"      element={<PermissionRoute perm="news"><NewsPage /></PermissionRoute>} />
              <Route path="news/new"         element={<PermissionRoute perm="news"><NewsEditorPage /></PermissionRoute>} />
              <Route path="news/:id/edit"    element={<PermissionRoute perm="news"><NewsEditorPage /></PermissionRoute>} />
              <Route path="media"     element={<PermissionRoute perm="media"><MediaLibraryPage /></PermissionRoute>} />
              <Route path="*"         element={<Navigate to="dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </PortalApiProvider>
  );
}

export default function StaffApp() {
  return (
    <StaffAuthProvider>
      <Routes>
        <Route path="login"    element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="*" element={
          <ProtectedRoute>
            <StaffLayout />
          </ProtectedRoute>
        } />
      </Routes>
    </StaffAuthProvider>
  );
}
