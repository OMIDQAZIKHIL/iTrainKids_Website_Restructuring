import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Bell, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TITLES = {
  '/admin/dashboard':   { title: 'Dashboard',          sub: 'Welcome back — here\'s what\'s happening today' },
  '/admin/enrollments': { title: 'Enrollments',         sub: 'Manage student enrollments' },
  '/admin/courses':     { title: 'Courses',             sub: 'Manage all course programmes' },
  '/admin/events':      { title: 'Events',              sub: 'Upcoming events & bootcamps' },
  '/admin/contacts':    { title: 'Contact Requests',    sub: 'Manage inbound contact submissions' },
  '/admin/franchise':   { title: 'Franchise',           sub: 'Franchise network & inquiries' },
  '/admin/news':        { title: 'News & Blog',         sub: 'Publish and manage content' },
  '/admin/locations':   { title: 'Locations',           sub: 'Manage branch locations' },
  '/admin/settings':    { title: 'Settings',            sub: 'Account and system settings' },
};

export default function TopBar({ onMobileMenu }) {
  const { pathname } = useLocation();
  const { admin }    = useAuth();
  const page = TITLES[pathname] || { title: 'Admin Panel', sub: '' };

  const date = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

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

        <button className="tb-icon-btn" title="Notifications">
          <Bell />
          <span className="tb-notif-dot" />
        </button>

        <div className="tb-profile">
          <div className="tb-avatar">{admin?.name?.[0] || 'A'}</div>
          <div>
            <p className="tb-name">{admin?.name}</p>
            <p className="tb-email">{admin?.email}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
