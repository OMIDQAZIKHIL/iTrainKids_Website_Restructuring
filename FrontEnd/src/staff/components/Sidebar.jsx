import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, GraduationCap, BookOpen, Calendar, Mail,
  Building2, Newspaper, Image, Briefcase, Settings,
  ChevronLeft, ChevronRight, MapPin,
} from 'lucide-react';
import { useStaffAuth } from '../context/AuthContext';
import '../../admin/admin.css';

const GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/staff/dashboard', icon: LayoutDashboard, label: 'Dashboard', perm: 'dashboard' },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/staff/enrollments', icon: GraduationCap, label: 'Enrollments', soon: true },
      { to: '/staff/courses',     icon: BookOpen,      label: 'Courses',     soon: true },
      { to: '/staff/events',      icon: Calendar,      label: 'Events',      perm: 'events'   },
      { to: '/staff/contacts',    icon: Mail,          label: 'Contacts',    perm: 'contacts' },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/staff/news',  icon: Newspaper, label: 'News & Blog',   perm: 'news'  },
      { to: '/staff/media', icon: Image,     label: 'Media Library', perm: 'media' },
    ],
  },
  {
    label: 'Business',
    items: [
      { to: '/staff/franchise', icon: Building2, label: 'Franchise', perm: 'franchise' },
      { to: '/staff/careers',   icon: Briefcase, label: 'Careers',   perm: 'careers'  },
      { to: '/staff/locations', icon: MapPin,    label: 'Locations', soon: true },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/staff/settings', icon: Settings, label: 'Settings', soon: true },
    ],
  },
];

export default function StaffSidebar({ collapsed, onToggle, badges = {} }) {
  const { staff } = useStaffAuth();

  const isVisible = (item) => {
    if (item.soon) return true;
    if (!item.perm) return true;
    const perms = staff?.permissions || [];
    return perms.includes(item.perm);
  };

  return (
    <>
    <button
      className={`sb-toggle${collapsed ? ' collapsed' : ''}`}
      onClick={onToggle}
      title={collapsed ? 'Expand' : 'Collapse'}
    >
      {collapsed ? <ChevronRight style={{ width: 12, height: 12 }} /> : <ChevronLeft style={{ width: 12, height: 12 }} />}
    </button>

    <aside className={`admin-sidebar${collapsed ? ' collapsed' : ''}`}>

      {/* ── Logo + portal label ───────────────────────────── */}
      <div className="sb-logo">
        <img
          src="/itrainlogo.png"
          alt="iTrainKids"
          className={`sb-logo-img${collapsed ? ' collapsed' : ''}`}
        />
        {!collapsed && (
          <div className="sb-portal-badge">
            <span className="sb-portal-dot" />
            <span className="sb-portal-name">Admin Portal</span>
          </div>
        )}
      </div>

      {/* ── Navigation ───────────────────────────────────── */}
      <nav className="sb-nav">
        {GROUPS.map(group => {
          const visibleItems = group.items.filter(isVisible);
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label} className="sb-group">
              {!collapsed && <p className="sb-group-label">{group.label}</p>}
              {visibleItems.map(({ to, icon: Icon, label, soon }) => {
                const routeKey   = to.replace('/staff/', '');
                const badgeCount = badges[routeKey] || 0;
                return (
                  <NavLink
                    key={to}
                    to={soon ? '#' : to}
                    onClick={e => soon && e.preventDefault()}
                    className={({ isActive }) =>
                      `sb-link${isActive && !soon ? ' active' : ''}${soon ? ' soon' : ''}`
                    }
                    title={collapsed ? label : undefined}
                  >
                    <Icon className="sb-icon" />
                    {!collapsed && (
                      <>
                        <span className="sb-label">{label}</span>
                        {soon && <span className="sb-badge">Soon</span>}
                        {!soon && badgeCount > 0 && (
                          <span className="sb-notif-badge">{badgeCount}</span>
                        )}
                      </>
                    )}
                    {collapsed && !soon && badgeCount > 0 && (
                      <span className="sb-notif-dot" />
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>


    </aside>
    </>
  );
}
