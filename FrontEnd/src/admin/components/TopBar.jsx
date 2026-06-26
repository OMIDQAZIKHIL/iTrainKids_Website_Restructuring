import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Bell, ExternalLink, CheckCircle, Clock, X, Check, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import adminApi from '../utils/adminApi';

const TITLES = {
  '/admin/dashboard':          { title: 'Dashboard',          sub: "Welcome back — here's what's happening today" },
  '/admin/enrollments':        { title: 'Enrollments',         sub: 'Manage student enrollments' },
  '/admin/courses':            { title: 'Courses',             sub: 'Manage all course programmes' },
  '/admin/events':             { title: 'Events',              sub: 'Upcoming events, bootcamps & workshops' },
  '/admin/events/new':         { title: 'New Event',           sub: 'Create a new event' },
  '/admin/contacts':           { title: 'Contact Requests',    sub: 'Manage inbound contact submissions' },
  '/admin/franchise':          { title: 'Franchise',           sub: 'Franchise network & inquiries' },
  '/admin/news':               { title: 'News & Blog',         sub: 'Create and publish content' },
  '/admin/news/new':           { title: 'New Post',            sub: 'Write a new blog post or news article' },
  '/admin/media':              { title: 'Media Library',       sub: 'Manage images, videos, PDFs and documents' },
  '/admin/locations':          { title: 'Locations',           sub: 'Manage branch locations' },
  '/admin/settings':           { title: 'Settings',            sub: 'Account and system settings' },
  '/admin/admin-users':        { title: 'Admin Users',          sub: 'Manage admin accounts, roles and permissions' },
  '/admin/content-approvals':  { title: 'Content Approvals',   sub: 'Review and approve staff-submitted content' },
};

function getTitle(pathname) {
  if (TITLES[pathname]) return TITLES[pathname];
  if (pathname.includes('/events/') && pathname.endsWith('/edit'))
    return { title: 'Edit Event', sub: 'Update event details' };
  if (pathname.includes('/news/') && pathname.endsWith('/edit'))
    return { title: 'Edit Post', sub: 'Update post content' };
  return { title: 'Admin Panel', sub: '' };
}

const TYPE_ICON = {
  submission_pending: Clock,
  content_approved:   CheckCircle,
  content_rejected:   X,
};
const TYPE_COLOR = {
  submission_pending: '#f59e0b',
  content_approved:   '#10b981',
  content_rejected:   '#ef4444',
};

export default function TopBar({ onMobileMenu }) {
  const { pathname } = useLocation();
  const navigate     = useNavigate();
  const { admin, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };
  const page         = getTitle(pathname);

  const [open,         setOpen]         = useState(false);
  const [notifs,       setNotifs]       = useState([]);
  const [unread,       setUnread]       = useState(0);
  const [loadingNotif, setLoadingNotif] = useState(false);
  const dropRef = useRef(null);

  const date = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const fetchUnread = () => {
    adminApi.get('/approvals/notifications', { params: { unread_only: 'true' } })
      .then(res => setUnread(res.unread || 0))
      .catch(() => {});
  };

  useEffect(() => {
    if (!admin) return;
    fetchUnread();
    const id = setInterval(fetchUnread, 30000);
    return () => clearInterval(id);
  }, [admin]);

  const openPanel = async () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    setLoadingNotif(true);
    try {
      const res = await adminApi.get('/approvals/notifications');
      setNotifs(res.data || []);
      setUnread(res.unread || 0);
    } catch {} finally { setLoadingNotif(false); }
  };

  const markAllRead = async () => {
    await adminApi.post('/approvals/notifications/read').catch(() => {});
    setNotifs(n => n.map(x => ({ ...x, is_read: 1 })));
    setUnread(0);
  };

  // Close on outside click
  useEffect(() => {
    const fn = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  const goToApprovals = (n) => {
    setOpen(false);
    navigate('/admin/content-approvals');
  };

  return (
    <header className="admin-topbar">
      <div className="tb-left">
        <button className="tb-mobile-btn" onClick={onMobileMenu} aria-label="Open menu">
          <Menu />
        </button>
        <div>
          <h1 className="tb-page">{page.title}</h1>
          <p className="tb-date">{date}</p>
        </div>
      </div>

      <div className="tb-right">
        <a href="/" target="_blank" rel="noreferrer" className="tb-site-btn">
          <ExternalLink /> View Site
        </a>

        {/* Notification bell */}
        <div style={{ position: 'relative' }} ref={dropRef}>
          <button className="tb-icon-btn" title="Notifications" onClick={openPanel}>
            <Bell />
            {unread > 0 && (
              <span style={{
                position: 'absolute', top: 4, right: 4,
                width: 16, height: 16, borderRadius: '50%',
                background: '#ff0062', color: '#fff',
                fontSize: 9, fontWeight: 800,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid #fff',
              }}>
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>

          {open && (
            <div style={{
              position: 'absolute', top: 44, right: 0,
              width: 340, maxHeight: 420,
              background: '#fff', borderRadius: 12,
              border: '1px solid #e2e8f0',
              boxShadow: '0 8px 32px rgba(0,55,122,0.14)',
              zIndex: 999, overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
            }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>Notifications</span>
                {unread > 0 && (
                  <button onClick={markAllRead} style={{ fontSize: 11, color: '#0a55c5', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Check size={12} /> Mark all read
                  </button>
                )}
              </div>
              {/* Body */}
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {loadingNotif && (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
                    <div className="admin-boot-spinner" />
                  </div>
                )}
                {!loadingNotif && notifs.length === 0 && (
                  <div style={{ padding: '32px 16px', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                    No notifications yet
                  </div>
                )}
                {!loadingNotif && notifs.map(n => {
                  const Icon  = TYPE_ICON[n.type]  || Bell;
                  const color = TYPE_COLOR[n.type] || '#64748b';
                  return (
                    <div key={n.id}
                      onClick={() => goToApprovals(n)}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: 12,
                        padding: '12px 16px', cursor: 'pointer',
                        background: n.is_read ? '#fff' : '#f0f6ff',
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background 0.15s',
                      }}
                    >
                      <span style={{ width: 32, height: 32, borderRadius: 8, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={15} style={{ color }} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: n.is_read ? 500 : 700, color: '#0f172a', margin: 0, lineHeight: 1.4 }}>{n.title}</p>
                        <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0', lineHeight: 1.4 }}>{n.message}</p>
                        <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 0' }}>
                          {new Date(n.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {!n.is_read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#0a55c5', flexShrink: 0, marginTop: 6 }} />}
                    </div>
                  );
                })}
              </div>
              {/* Footer */}
              <div style={{ padding: '10px 16px', borderTop: '1px solid #f1f5f9' }}>
                <button onClick={() => { setOpen(false); navigate('/admin/content-approvals'); }}
                  style={{ width: '100%', background: '#f0f6ff', color: '#0a55c5', border: 'none', borderRadius: 8, padding: '8px 0', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                  View All Approvals
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="tb-profile">
          <div className="tb-avatar">{admin?.name?.[0] || 'A'}</div>
          <div>
            <p className="tb-name">{admin?.name}</p>
            <p className="tb-email">{admin?.email}</p>
          </div>
        </div>

        <button className="tb-logout-btn" onClick={handleLogout} title="Sign Out">
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
}
