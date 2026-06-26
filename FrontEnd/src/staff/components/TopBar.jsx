import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Bell, ExternalLink, CheckCircle, X, Check, LogOut } from 'lucide-react';
import { useStaffAuth } from '../context/AuthContext';
import staffApi from '../utils/staffApi';
import '../../admin/admin.css';

const TITLES = {
  '/staff/dashboard':  { title: 'Dashboard',       sub: "Welcome back — here's what's happening today" },
  '/staff/events':     { title: 'Events',           sub: 'Upcoming events, bootcamps & workshops' },
  '/staff/events/new': { title: 'New Event',        sub: 'Create a new event' },
  '/staff/contacts':   { title: 'Contact Requests', sub: 'Manage inbound contact submissions' },
  '/staff/franchise':  { title: 'Franchise',        sub: 'Franchise network & inquiries' },
  '/staff/news':       { title: 'News & Blog',      sub: 'Create and publish content' },
  '/staff/news/new':   { title: 'New Post',         sub: 'Write a new blog post or news article' },
  '/staff/media':      { title: 'Media Library',    sub: 'Manage images, videos, PDFs and documents' },
  '/staff/careers':    { title: 'Careers',          sub: 'Review and manage career applications' },
};

function getTitle(pathname) {
  if (TITLES[pathname]) return TITLES[pathname];
  if (pathname.includes('/events/') && pathname.endsWith('/edit'))
    return { title: 'Edit Event', sub: 'Update event details' };
  if (pathname.includes('/news/') && pathname.endsWith('/edit'))
    return { title: 'Edit Post',  sub: 'Update post content' };
  return { title: 'Staff Panel', sub: '' };
}

const TYPE_ICON  = { content_approved: CheckCircle, content_rejected: X };
const TYPE_COLOR = { content_approved: '#10b981',   content_rejected: '#ef4444' };

export default function StaffTopBar({ onMobileMenu }) {
  const { pathname } = useLocation();
  const navigate     = useNavigate();
  const { staff, logout } = useStaffAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/staff/login');
  };
  const page         = getTitle(pathname);

  const [open,    setOpen]    = useState(false);
  const [notifs,  setNotifs]  = useState([]);
  const [unread,  setUnread]  = useState(0);
  const [loading, setLoading] = useState(false);
  const dropRef = useRef(null);

  const date = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const fetchUnread = () => {
    staffApi.get('/approvals/my-submissions')
      .then(res => setUnread(res.unread || 0))
      .catch(() => {});
  };

  useEffect(() => {
    if (!staff) return;
    fetchUnread();
    const id = setInterval(fetchUnread, 30000);
    return () => clearInterval(id);
  }, [staff]);

  const openPanel = async () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    setLoading(true);
    try {
      const res = await staffApi.get('/approvals/my-submissions');
      // Show only notif-worthy ones: approved or rejected
      const relevant = (res.data || []).filter(s => ['approved','rejected'].includes(s.status));
      setNotifs(relevant.slice(0, 10));
      setUnread(res.unread || 0);
    } catch {} finally { setLoading(false); }
  };

  const markAllRead = async () => {
    await staffApi.post('/approvals/notifications/read').catch(() => {});
    setUnread(0);
  };

  useEffect(() => {
    const fn = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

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
              width: 320, maxHeight: 380,
              background: '#fff', borderRadius: 12,
              border: '1px solid #e2e8f0',
              boxShadow: '0 8px 32px rgba(0,55,122,0.14)',
              zIndex: 999, overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>My Submissions</span>
                {unread > 0 && (
                  <button onClick={markAllRead} style={{ fontSize: 11, color: '#0a55c5', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Check size={12} /> Mark read
                  </button>
                )}
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {loading && (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
                    <div className="admin-boot-spinner" />
                  </div>
                )}
                {!loading && notifs.length === 0 && (
                  <div style={{ padding: '32px 16px', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                    No updates on your submissions yet
                  </div>
                )}
                {!loading && notifs.map(n => {
                  const Icon  = TYPE_ICON[n.status === 'approved' ? 'content_approved' : 'content_rejected'] || Bell;
                  const color = TYPE_COLOR[n.status === 'approved' ? 'content_approved' : 'content_rejected'] || '#64748b';
                  return (
                    <div key={n.id} style={{
                      display: 'flex', alignItems: 'flex-start', gap: 12,
                      padding: '12px 16px', borderBottom: '1px solid #f1f5f9',
                    }}>
                      <span style={{ width: 32, height: 32, borderRadius: 8, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={15} style={{ color }} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                          {n.content_title}
                          <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 600, padding: '1px 6px', borderRadius: 20, background: color + '20', color }}>
                            {n.status}
                          </span>
                        </p>
                        {n.rejection_reason && (
                          <p style={{ fontSize: 12, color: '#ef4444', margin: '3px 0 0' }}>
                            {n.rejection_reason.slice(0, 80)}{n.rejection_reason.length > 80 ? '…' : ''}
                          </p>
                        )}
                        <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 0' }}>
                          {new Date(n.submitted_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="tb-profile">
          <div className="tb-avatar">{staff?.name?.[0]?.toUpperCase() || 'S'}</div>
          <div>
            <p className="tb-name">{staff?.name || 'Staff Admin'}</p>
            <p className="tb-email">{staff?.email}</p>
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
