import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useStaffAuth } from '../context/AuthContext';
import '../../admin/admin.css';

const FEATURES = [
  { icon: '📊', text: 'Manage contacts and enquiries' },
  { icon: '📋', text: 'Review career applications' },
  { icon: '🏢', text: 'Handle franchise enquiries' },
  { icon: '📰', text: 'Publish events and news' },
];

export default function StaffLoginPage() {
  const { login, staff } = useStaffAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = location.state?.from?.pathname || '/staff/dashboard';

  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPwd,    setShowPwd]    = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');

  useEffect(() => { if (staff) navigate(from, { replace: true }); }, [staff]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    try {
      await login(email, password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left brand panel */}
      <div className="auth-panel-left">
        <div className="auth-logo">
          <div className="auth-logo-icon">iT</div>
          <div>
            <div className="auth-logo-name">iTrainKids</div>
            <div className="auth-logo-tagline">Staff Panel</div>
          </div>
        </div>

        <div className="auth-panel-body">
          <h2 className="auth-panel-title">
            Manage your<br />
            <span style={{ color: '#4d8fe0' }}>assigned modules</span>
          </h2>
          <p className="auth-panel-sub">
            Sign in to access the modules assigned to you by the Super Admin.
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
          <div className="auth-stat"><div className="auth-stat-val">RBAC</div><div className="auth-stat-lbl">Controlled</div></div>
          <div className="auth-stat"><div className="auth-stat-val">JWT</div><div className="auth-stat-lbl">Secured</div></div>
          <div className="auth-stat"><div className="auth-stat-val">SA</div><div className="auth-stat-lbl">Approved</div></div>
        </div>
      </div>

      {/* Right form */}
      <div className="auth-panel-right">
        <div className="auth-form-wrap">
          <h1 className="auth-heading">Staff Sign In</h1>
          <p className="auth-subheading">Access your assigned management modules</p>

          {error && (
            <div className="auth-alert auth-alert-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form-fields" noValidate>
            <div className="auth-field">
              <label className="auth-label">Email Address</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><Mail /></span>
                <input
                  type="email" className="auth-input"
                  placeholder="staff@itrainkids.com"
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
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : <><span>Sign In</span><ArrowRight /></>}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-3)' }}>
            Don't have an account?{' '}
            <Link to="/staff/register" style={{ color: '#1e40af', fontWeight: 600, textDecoration: 'none' }}>
              Create Account
            </Link>
          </p>

          <p className="auth-divider" style={{ marginTop: 16, fontSize: 12, color: 'var(--text-3)' }}>
            🔒 Requires Super Admin approval to access
          </p>
        </div>
      </div>
    </div>
  );
}
