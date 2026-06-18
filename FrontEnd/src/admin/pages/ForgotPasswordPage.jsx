import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, AlertCircle } from 'lucide-react';
import adminApi from '../utils/adminApi';

export default function ForgotPasswordPage() {
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) { setError('Please enter your email address.'); return; }
    setLoading(true); setError('');
    try {
      await adminApi.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-simple">
      <div className="auth-simple-card">
        <div className="auth-simple-logo">
          <div className="auth-simple-logo-icon">iT</div>
          <span className="auth-simple-logo-name">iTrainKids Admin</span>
        </div>

        {sent ? (
          <div className="auth-success-state">
            <span className="auth-success-icon">📬</span>
            <h2 className="auth-success-title">Check your inbox</h2>
            <p className="auth-success-text">
              If <strong>{email}</strong> is registered, a password reset link has been sent.
              The link expires in <strong>1 hour</strong>.
            </p>
            <Link
              to="/admin/login"
              className="auth-submit-btn"
              style={{ display: 'flex', marginTop: 28, textDecoration: 'none' }}
            >
              <ArrowLeft size={16} /> Back to Sign In
            </Link>
          </div>
        ) : (
          <>
            <h1 className="auth-heading">Forgot Password</h1>
            <p className="auth-subheading">Enter your admin email and we'll send a reset link.</p>

            {error && (
              <div className="auth-alert auth-alert-error">
                <AlertCircle size={16} /> <span>{error}</span>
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
                    disabled={loading} autoComplete="email"
                  />
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={loading} style={{ marginTop: 8 }}>
                {loading ? <span className="auth-spinner" /> : 'Send Reset Link'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <Link to="/admin/login" className="auth-text-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <ArrowLeft size={14} /> Back to Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
