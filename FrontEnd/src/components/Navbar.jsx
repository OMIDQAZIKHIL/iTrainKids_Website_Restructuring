import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ChevronDown, MessageCircle, Sun, Moon, ChevronRight } from 'lucide-react';
import './Navbar.css';
import { LOCATION_MENU_GROUPS } from '../data/locations';

const PROGRAMS = [
  { label: '3D Printing',               slug: '3d-printing',            icon: '🖨️' },
  { label: 'Minecraft Education',        slug: 'minecraft-education',    icon: '⛏️' },
  { label: 'MIT App Inventor',           slug: 'mit-app-inventor',       icon: '📱' },
  { label: 'Scratch Animation',          slug: 'scratch-animation',      icon: '🎮' },
  { label: 'Web Development',            slug: 'web-development',        icon: '🌐' },
  { label: 'Robotics with Coding',       slug: 'robotics-coding',        icon: '🤖' },
  { label: 'STEAM Science Kit',          slug: 'steam-science-kit',      icon: '🔬' },
  { label: 'Data Science For Kids',      slug: 'data-science-kids',      icon: '📊' },
  { label: 'Generation AI & Cybersafe',  slug: 'generation-ai-cybersafe',icon: '🛡️' },
  { label: 'Google & Microsoft Literacy',slug: 'digital-literacy',       icon: '💻' },
];

const GROUP_META = {
  Malaysia: { flag: '🇲🇾', color: '#0a55c5' },
  Asia:     { flag: '🌏',   color: '#01956a' },
  Worldwide:{ flag: '🌍',   color: '#3b1c63' },
};

export default function Navbar() {
  const [stuck, setStuck]               = useState(false);
  const [open, setOpen]                 = useState(false);
  const [programsDd, setProgramsDd]     = useState(false);
  const [locationsDd, setLocationsDd]   = useState(false);
  const [locationHover, setLocationHover] = useState('Malaysia');
  const [isDesktop, setIsDesktop]       = useState(() => (typeof window !== 'undefined' ? window.innerWidth > 860 : true));
  const [theme, setTheme]               = useState('light');

  useEffect(() => {
    const fn = () => setStuck(window.scrollY > 50);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth > 860);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    } else {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const init = prefersDark ? 'dark' : 'light';
      setTheme(init);
      document.documentElement.setAttribute('data-theme', init);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));

  const close = () => {
    setProgramsDd(false);
    setLocationsDd(false);
    setLocationHover('Malaysia');
    setOpen(false);
  };

  const openPrograms  = () => { setProgramsDd(true);  setLocationsDd(false); };
  const openLocations = () => { setLocationsDd(true); setProgramsDd(false); };

  return (
    <nav className={`nav${stuck ? ' stuck' : ''}`}>
      <div className="wrap nav-inner">

        <Link to="/" className="nav-logo" onClick={close}>
          <img src="/itrainlogo.png" alt="iTrainKids" className="nav-logo-img" />
        </Link>

        <div className={`nav-links${open ? ' open' : ''}`}>

          {/* Our Programs */}
          <div className="nav-item"
            onMouseEnter={isDesktop ? openPrograms  : undefined}
            onMouseLeave={isDesktop ? () => setProgramsDd(false) : undefined}>
            <button className="nav-link" onClick={() => setProgramsDd(v => !v)}>
              Our Programs <ChevronDown size={13} className="nav-chevron" />
            </button>

            {programsDd && (
              <div className="nav-dd nav-dd--programs">
                <div className="nav-dd-title">All Programs</div>
                <div className="nav-dd-grid">
                  {PROGRAMS.map(p => (
                    <Link key={p.slug} to={`/courses/${p.slug}`} className="nav-dd-item" onClick={close}>
                      <span className="nav-dd-icon">{p.icon}</span>
                      {p.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link to="/about"               className="nav-link" onClick={close}>About</Link>
          <Link to="/itrainkids-islamic"  className="nav-link" onClick={close}>iTrainKids Islamic</Link>

          {/* Locations */}
          <div className="nav-item nav-item--loc"
            onMouseEnter={isDesktop ? openLocations  : undefined}
            onMouseLeave={isDesktop ? () => setLocationsDd(false) : undefined}>
            <button className="nav-link" onClick={() => setLocationsDd(v => !v)}>
              Locations <ChevronDown size={13} className="nav-chevron" />
            </button>

            {locationsDd && (() => {
              const my   = LOCATION_MENU_GROUPS.find(g => g.title === 'Malaysia');
              const asia = LOCATION_MENU_GROUPS.find(g => g.title === 'Asia');
              return (
                <div className="nav-dd nav-dd--locations">
                  <div className="nav-loc-col">
                    {my && (
                      <Link
                        to={my.href}
                        className={`nav-loc-row${locationHover === 'Malaysia' ? ' is-active' : ''}`}
                        onMouseEnter={isDesktop ? () => setLocationHover('Malaysia') : undefined}
                        onClick={close}
                      >
                        Malaysia <ChevronRight size={12} className="nav-loc-chevron" />
                      </Link>
                    )}
                    {asia && asia.items.map(item => (
                      <Link
                        key={item.href}
                        to={item.href}
                        className="nav-loc-row"
                        onMouseEnter={isDesktop ? () => setLocationHover('') : undefined}
                        onClick={close}
                      >
                        {item.label.replace('iTrainKids ', '')}
                      </Link>
                    ))}
                  </div>

                  {locationHover === 'Malaysia' && my && (
                    <div className="nav-loc-col nav-loc-col--right">
                      {my.branches.map(branch => (
                        <Link key={branch.href} to={branch.href} className="nav-loc-row nav-loc-row--branch" onClick={close}>
                          {branch.label.replace('iTrainKids @ ', '')}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <Link to="/events"    className="nav-link" onClick={close}>Events</Link>
          <Link to="/franchise" className="nav-link" onClick={close}>Franchise</Link>
          <Link to="/contact"   className="nav-link" onClick={close}>Contact</Link>

          {/* ── Mobile auth links (inside hamburger menu) ── */}
          <div className="nav-auth-mobile">
            <Link to="/sign-in"        className="nav-auth-mobile-link" onClick={close}>Sign In</Link>
            <Link to="/staff/register" className="nav-auth-mobile-link nav-auth-mobile-link--up" onClick={close}>Sign Up</Link>
          </div>
        </div>

        {/* ── Right controls ───────────────────────────── */}
        <div className="nav-controls">
          <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer" className="nav-wa-btn">
            <MessageCircle size={15} /> WhatsApp
          </a>

          <div className="nav-ctrl-divider" />

          <button
            className="nav-theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <div className="nav-ctrl-divider" />

          {/* Sign In — outlined */}
          <Link to="/sign-in" className="nav-auth-btn nav-auth-btn--in">
            Sign In
          </Link>

          {/* Sign Up — filled */}
          <Link to="/staff/register" className="nav-auth-btn nav-auth-btn--up">
            Sign Up
          </Link>
        </div>

        <button className="hamburger" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className="nav-wave" aria-hidden="true">
        <svg viewBox="0 0 1200 28" preserveAspectRatio="none" width="100%" height="28" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,8 C150,24 350,0 600,8 C850,16 1050,4 1200,12 L1200,30 L0,30 Z" fill="var(--violet-soft)" />
        </svg>
      </div>
    </nav>
  );
}
