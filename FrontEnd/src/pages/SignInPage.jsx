import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, User, ArrowLeft, Mail, Lock,
  Eye, EyeOff, ArrowRight, AlertCircle,
} from 'lucide-react';
import adminApi from '../admin/utils/adminApi';
import staffApi  from '../staff/utils/staffApi';
import '../admin/admin.css';
import './SignInPage.css';

export default function SignInPage() {
  const navigate = useNavigate();

  const [portal,     setPortal]     = useState(null); // null | 'admin' | 'staff'
  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPwd,    setShowPwd]    = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');

  const selectPortal = (p) => {
    setPortal(p);
    setError('');
    setEmail('');
    setPassword('');
    setShowPwd(false);
    setRememberMe(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    try {
      if (portal === 'admin') {
        const res = await adminApi.post('/auth/login', { email, password, rememberMe });
        const { accessToken } = res.data;
        (rememberMe ? localStorage : sessionStorage).setItem('adminToken', accessToken);
        navigate('/admin/dashboard', { replace: true });
      } else {
        const res = await staffApi.post('/auth/login', { email, password, rememberMe });
        const { accessToken } = res.data;
        (rememberMe ? localStorage : sessionStorage).setItem('staffToken', accessToken);
        navigate('/staff/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="si-page">
      <Link to="/" className="si-site-back">
        <ArrowLeft size={15} /> Back to website
      </Link>

      <div className="si-logo-wrap">
        <img src="/itrainlogo.png" alt="iTrainKids" className="si-logo" />
      </div>

      <div className="si-card">

        {/* ── Portal selector ─────────────────────────── */}
        {portal === null && (
          <>
            <h1 className="si-heading">Sign In</h1>
            <p className="si-sub">Choose a portal to continue</p>

            <div className="si-portal-grid">
              <button className="si-portal-btn" onClick={() => selectPortal('admin')}>
                <span className="si-p-icon si-p-icon--admin">
                  <ShieldCheck size={26} />
                </span>
                <span className="si-p-label">Super Admin</span>
              </button>

              <button className="si-portal-btn" onClick={() => selectPortal('staff')}>
                <span className="si-p-icon si-p-icon--staff">
                  <User size={26} />
                </span>
                <span className="si-p-label">Staff</span>
              </button>
            </div>

            <p className="si-footer-note">
              New to iTrainKids?{' '}
              <Link to="/staff/register" className="si-link">Create a staff account</Link>
            </p>
          </>
        )}

        {/* ── Login form ──────────────────────────────── */}
        {portal !== null && (
          <>
            <button className="si-back-btn" onClick={() => selectPortal(null)}>
              <ArrowLeft size={13} /> Change portal
            </button>

            <div className={`si-badge${portal === 'admin' ? ' si-badge--admin' : ' si-badge--staff'}`}>
              {portal === 'admin' ? <ShieldCheck size={13} /> : <User size={13} />}
              {portal === 'admin' ? 'Super Admin Portal' : 'Staff Portal'}
            </div>

            <h1 className="si-heading">Welcome back</h1>
            <p className="si-sub">
              {portal === 'admin'
                ? 'Sign in to access the admin dashboard'
                : 'Sign in to access your assigned modules'}
            </p>

            {error && (
              <div className="auth-alert auth-alert-error" style={{ marginBottom: 16 }}>
                <AlertCircle size={15} />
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
                    placeholder={portal === 'admin' ? 'admin@itrainkids.com' : 'staff@itrainkids.com'}
                    value={email}
                    onChange={e => { setEmail(e.target.value); setError(''); }}
                    autoComplete="email" autoFocus disabled={loading}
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
                {portal === 'admin' && (
                  <Link to="/admin/forgot-password" className="auth-text-link">Forgot password?</Link>
                )}
              </div>

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading
                  ? <span className="auth-spinner" />
                  : <><span>Sign In</span><ArrowRight /></>}
              </button>
            </form>

            {portal === 'staff' && (
              <p className="si-footer-note" style={{ marginTop: 20 }}>
                Don't have an account?{' '}
                <Link to="/staff/register" className="si-link">Create staff account</Link>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
