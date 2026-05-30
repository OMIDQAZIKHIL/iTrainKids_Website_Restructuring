import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ChevronDown, MessageCircle, Sun, Moon } from 'lucide-react';
import './Navbar.css';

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

export default function Navbar() {
  const [stuck, setStuck] = useState(false);
  const [open, setOpen]   = useState(false);
  const [dd, setDd]       = useState(false);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const fn = () => setStuck(window.scrollY > 50);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  // initialize theme from localStorage or prefers-color-scheme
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

  const close = () => { setDd(false); setOpen(false); };

  return (
    <nav className={`nav${stuck ? ' stuck' : ''}`}>
      <div className="wrap nav-inner">
        <Link to="/" className="nav-logo" onClick={close}>
          <img src="/itrainlogo.png" alt="iTrainKids" className="nav-logo-img" />
        </Link>

        <div className={`nav-links${open ? ' open' : ''}`}>
          <div className="nav-item"
            onMouseEnter={() => setDd(true)}
            onMouseLeave={() => setDd(false)}>
            <button className="nav-link" onClick={() => setDd(!dd)}>
              Our Programs <ChevronDown size={13} />
            </button>
            {dd && (
              <div className="nav-dd">
                <div className="nav-dd-grid">
                  {PROGRAMS.map(p => (
                    <Link
                      key={p.slug}
                      to={`/courses/${p.slug}`}
                      className="nav-dd-item"
                      onClick={close}
                    >
                      <span className="nav-dd-icon">{p.icon}</span>
                      {p.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Link to="/about"        className="nav-link" onClick={close}>About</Link>
          <a href="/#locations"   className="nav-link" onClick={close}>Locations</a>
          <a href="/#contact"     className="nav-link" onClick={close}>Contact</a>
        </div>

        <div className="nav-end">
          <a href="https://wa.link/ijjlze" target="_blank" rel="noopener noreferrer"
            className="btn btn-wa">
            <MessageCircle size={15} /> WhatsApp
          </a>
          <button
            className="btn btn-ghost btn-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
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
