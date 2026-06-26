import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, GraduationCap, BookOpen, Calendar, Mail,
  Building2, Newspaper, MapPin, Settings, LogOut,
  ChevronLeft, ChevronRight, Image, Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/admin/enrollments', icon: GraduationCap, label: 'Enrollments', soon: true },
      { to: '/admin/courses',     icon: BookOpen,       label: 'Courses',     soon: true },
      { to: '/admin/events',      icon: Calendar,       label: 'Events'      },
      { to: '/admin/contacts',    icon: Mail,           label: 'Contacts'                },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/news',  icon: Newspaper, label: 'News & Blog'    },
      { to: '/admin/media', icon: Image,     label: 'Media Library' },
    ],
  },
  {
    label: 'Business',
    items: [
      { to: '/admin/franchise', icon: Building2, label: 'Franchise'             },
      { to: '/admin/careers',   icon: Briefcase, label: 'Careers'               },
      { to: '/admin/locations', icon: MapPin,    label: 'Locations', soon: true },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/admin/settings', icon: Settings, label: 'Settings', soon: true },
    ],
  },
];

export default function Sidebar({ collapsed, onToggle, badges = {} }) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <aside className={`admin-sidebar${collapsed ? ' collapsed' : ''}`}>
      {/* Logo */}
      <div className="sb-logo">
        <div className="sb-logo-icon">iT</div>
        {!collapsed && (
          <div className="sb-logo-text">
            <span className="sb-logo-name">iTrainKids</span>
            <span className="sb-logo-sub">Admin Panel</span>
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button className="sb-toggle" onClick={onToggle} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        {collapsed
          ? <ChevronRight style={{ width: 12, height: 12 }} />
          : <ChevronLeft  style={{ width: 12, height: 12 }} />
        }
      </button>

      {/* Navigation */}
      <nav className="sb-nav">
        {GROUPS.map(group => (
          <div key={group.label} className="sb-group">
            {!collapsed && <p className="sb-group-label">{group.label}</p>}
            {group.items.map(({ to, icon: Icon, label, soon }) => {
              const routeKey   = to.replace('/admin/', '');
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
        ))}
      </nav>

      {/* Footer */}
      <div className="sb-footer">
        <div className="sb-user">
          <div className="sb-avatar">{admin?.name?.[0] || 'A'}</div>
          {!collapsed && (
            <div style={{ minWidth: 0 }}>
              <p className="sb-user-name">{admin?.name}</p>
              <p className="sb-user-role">{admin?.role?.replace('_', ' ')}</p>
            </div>
          )}
        </div>
        <button className="sb-logout" onClick={handleLogout} title="Logout">
          <LogOut className="sb-icon" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
