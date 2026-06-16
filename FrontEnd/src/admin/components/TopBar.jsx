import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Bell, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TITLES = {
  '/admin/dashboard':   { title: 'Dashboard',          sub: 'Welcome back — here\'s what\'s happening today' },
  '/admin/enrollments': { title: 'Enrollments',         sub: 'Manage student enrollments' },
  '/admin/courses':     { title: 'Courses',             sub: 'Manage all course programmes' },
  '/admin/events':      { title: 'Events',              sub: 'Upcoming events, bootcamps &amp; workshops' },
  '/admin/events/new':  { title: 'New Event',           sub: 'Create a new event' },
  '/admin/contacts':    { title: 'Contact Requests',    sub: 'Manage inbound contact submissions' },
  '/admin/franchise':   { title: 'Franchise',           sub: 'Franchise network & inquiries' },
  '/admin/news':        { title: 'News & Blog',         sub: 'Create and publish content' },
  '/admin/news/new':    { title: 'New Post',            sub: 'Write a new blog post or news article' },
  '/admin/media':       { title: 'Media Library',       sub: 'Manage images, videos, PDFs and documents' },
  '/admin/locations':   { title: 'Locations',           sub: 'Manage branch locations' },
  '/admin/settings':    { title: 'Settings',            sub: 'Account and system settings' },
};

function getTitle(pathname) {
  if (TITLES[pathname]) return TITLES[pathname];
  if (pathname.includes('/events/') && pathname.endsWith('/edit'))
    return { title: 'Edit Event',  sub: 'Update event details' };
  if (pathname.includes('/news/')   && pathname.endsWith('/edit'))
    return { title: 'Edit Post',   sub: 'Update post content' };
  return { title: 'Admin Panel', sub: '' };
}

export default function TopBar({ onMobileMenu }) {
  const { pathname } = useLocation();
  const { admin }    = useAuth();
  const page = getTitle(pathname);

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
