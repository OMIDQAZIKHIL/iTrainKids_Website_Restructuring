import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: '📊', text: 'Real-time analytics & enrollment tracking' },
  { icon: '🔐', text: 'Secure role-based access control' },
  { icon: '📚', text: 'Full course & content management' },
  { icon: '🏢', text: 'Franchise network oversight' },
];

export default function LoginPage() {
  const { login, admin } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = location.state?.from?.pathname || '/admin/dashboard';
  const reason    = new URLSearchParams(location.search).get('reason');

  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPwd,    setShowPwd]    = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [attempts,   setAttempts]   = useState(null);

  useEffect(() => { if (admin) navigate(from, { replace: true }); }, [admin]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    try {
      await login(email, password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.');
      if (err?.attemptsRemaining !== undefined) setAttempts(err.attemptsRemaining);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* ── Left brand panel ── */}
      <div className="auth-panel-left">
        <div className="auth-logo">
          <div className="auth-logo-icon">iT</div>
          <div>
            <div className="auth-logo-name">iTrainKids</div>
            <div className="auth-logo-tagline">Admin Panel</div>
          </div>
        </div>

        <div className="auth-panel-body">
          <h2 className="auth-panel-title">
            Manage your<br />
            <span style={{ color: '#4d8fe0' }}>entire academy</span><br />
            from one place.
          </h2>
          <p className="auth-panel-sub">
            A powerful dashboard built for the iTrainKids team — monitor enrollments, courses, events, and more.
          </p>
          <div className="auth-feature-list">
            {FEATURES.map(f => (
              <div key={f.text} className="auth-feature">
                <div className="auth-feature-dot">{f.icon}</div>
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="auth-panel-stats">
          <div className="auth-stat"><div className="auth-stat-val">10+</div><div className="auth-stat-lbl">Courses</div></div>
          <div className="auth-stat"><div className="auth-stat-val">12K+</div><div className="auth-stat-lbl">Students</div></div>
          <div className="auth-stat"><div className="auth-stat-val">5+</div><div className="auth-stat-lbl">Locations</div></div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="auth-panel-right">
        <div className="auth-form-wrap">
          <h1 className="auth-heading">Welcome back</h1>
          <p className="auth-subheading">Sign in to access the admin dashboard</p>

          {reason === 'timeout' && (
            <div className="auth-alert auth-alert-warn">
              <Clock size={16} />
              <span>Your session expired due to inactivity. Please sign in again.</span>
            </div>
          )}

          {error && (
            <div className="auth-alert auth-alert-error">
              <AlertCircle size={16} />
              <span>
                {error}
                {attempts !== null && attempts > 0 && (
                  <span className="auth-attempts"> · {attempts} attempt{attempts !== 1 ? 's' : ''} left</span>
                )}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form-fields" noValidate>
            <div className="auth-field">
              <label className="auth-label">Email Address</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><Mail /></span>
                <input
                  type="email" className="auth-input"
                  placeholder="admin@itrainkids.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  autoComplete="email" disabled={loading}
                />
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-label">Password</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><Lock /></span>
                <input
                  type={showPwd ? 'text' : 'password'} className="auth-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
                  autoComplete="current-password" disabled={loading}
                />
                <button type="button" className="auth-eye-btn" onClick={() => setShowPwd(v => !v)}>
                  {showPwd ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            <div className="auth-row">
              <label className="auth-check-wrap">
                <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} />
                <span className="auth-check-label">Remember me for 7 days</span>
              </label>
              <Link to="/admin/forgot-password" className="auth-text-link">Forgot password?</Link>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : <><span>Sign In</span><ArrowRight /></>}
            </button>
          </form>

          <p className="auth-divider" style={{ marginTop: 24, fontSize: 12, color: 'var(--text-3)' }}>
            🔒 Protected by JWT · Rate limiting · Brute-force detection
          </p>

        </div>
      </div>
    </div>
  );
}
