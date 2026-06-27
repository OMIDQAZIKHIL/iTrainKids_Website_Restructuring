import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, GraduationCap, BookOpen, Calendar, Mail,
  Building2, Newspaper, MapPin, Settings,
  ChevronLeft, ChevronRight, Image, Briefcase, ShieldCheck, ClipboardCheck, GitBranch,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { hasPermission } from '../hooks/usePermission';
// useNavigate no longer needed — logout handled in TopBar

const GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard', perm: 'dashboard' },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/admin/enrollments', icon: GraduationCap, label: 'Enrollments', soon: true },
      { to: '/admin/courses',     icon: BookOpen,       label: 'Courses',     soon: true },
      { to: '/admin/events',      icon: Calendar,       label: 'Events',      perm: 'events'    },
      { to: '/admin/contacts',    icon: Mail,           label: 'Contacts',    perm: 'contacts'  },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/news',  icon: Newspaper, label: 'News & Blog',   perm: 'news'  },
      { to: '/admin/media', icon: Image,     label: 'Media Library', perm: 'media' },
    ],
  },
  {
    label: 'Business',
    items: [
      { to: '/admin/franchise', icon: Building2, label: 'Franchise', perm: 'franchise' },
      { to: '/admin/careers',   icon: Briefcase, label: 'Careers',   perm: 'careers'  },
      { to: '/admin/locations', icon: MapPin,    label: 'Locations', soon: true },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/admin/admin-users',        icon: ShieldCheck,    label: 'Admin Users',        superOnly: true },
      { to: '/admin/content-approvals',  icon: ClipboardCheck, label: 'Content Approvals',  superOnly: true, badge: 'approvals' },
      { to: '/admin/branch-management',  icon: GitBranch,      label: 'Branch Management',  superOnly: true },
      { to: '/admin/settings',           icon: Settings,       label: 'Settings',           soon: true },
    ],
  },
];

export default function Sidebar({ collapsed, onToggle, badges = {} }) {
  const { admin } = useAuth();
  const isSuperAdmin = admin?.role === 'super_admin';

  const isVisible = (item) => {
    if (item.soon) return true;
    if (item.superOnly) return isSuperAdmin;
    if (!item.perm) return true;
    return hasPermission(admin, item.perm);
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
            <span className="sb-portal-name">Super Admin Portal</span>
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
              {visibleItems.map(({ to, icon: Icon, label, soon, badge: badgeKey }) => {
                const routeKey   = badgeKey || to.replace('/admin/', '');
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
