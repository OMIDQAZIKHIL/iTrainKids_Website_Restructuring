import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, ArrowLeft, AlertCircle, Check } from 'lucide-react';
import adminApi from '../utils/adminApi';

const RULES = [
  { re: /.{8,}/,  label: 'At least 8 characters'     },
  { re: /[A-Z]/,  label: 'One uppercase letter'       },
  { re: /[a-z]/,  label: 'One lowercase letter'       },
  { re: /\d/,     label: 'One number'                 },
  { re: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/, label: 'One special character' },
];

const STRENGTH_LABELS = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
const STRENGTH_COLORS = ['', '#ef4444', '#f97316', '#eab308', '#22c55e', '#10b981'];

export default function ResetPasswordPage() {
  const [params]  = useSearchParams();
  const token     = params.get('token');
  const navigate  = useNavigate();

  const [pwd,     setPwd]     = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [done,    setDone]    = useState(false);

  useEffect(() => { if (!token) setError('Invalid or missing reset token.'); }, [token]);

  const score   = RULES.filter(r => r.re.test(pwd)).length;
  const canSubmit = score === 5 && pwd === confirm && !!token;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true); setError('');
    try {
      await adminApi.post('/auth/reset-password', { token, password: pwd });
      setDone(true);
      setTimeout(() => navigate('/admin/login'), 3000);
    } catch (err) {
      setError(err?.message || 'Reset failed. The link may have expired.');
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

        {done ? (
          <div className="auth-success-state">
            <span className="auth-success-icon">✅</span>
            <h2 className="auth-success-title">Password Updated</h2>
            <p className="auth-success-text">Your password has been reset successfully. Redirecting to sign in…</p>
          </div>
        ) : (
          <>
            <h1 className="auth-heading">Reset Password</h1>
            <p className="auth-subheading">Choose a strong new password for your admin account.</p>

            {error && (
              <div className="auth-alert auth-alert-error">
                <AlertCircle size={16} /> <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form-fields" noValidate>
              <div className="auth-field">
                <label className="auth-label">New Password</label>
                <div className="auth-input-group">
                  <span className="auth-input-icon"><Lock /></span>
                  <input
                    type={showPwd ? 'text' : 'password'} className="auth-input"
                    placeholder="Create a strong password"
                    value={pwd}
                    onChange={e => { setPwd(e.target.value); setError(''); }}
                    disabled={loading || !token}
                  />
                  <button type="button" className="auth-eye-btn" onClick={() => setShowPwd(v => !v)}>
                    {showPwd ? <EyeOff /> : <Eye />}
                  </button>
                </div>

                {pwd && (
                  <div className="pwd-strength-wrap">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="pwd-strength-bars">
                        {[1,2,3,4,5].map(i => (
                          <div key={i} className="pwd-strength-seg"
                            style={{ background: i <= score ? STRENGTH_COLORS[score] : undefined }} />
                        ))}
                      </div>
                      <span className="pwd-strength-label" style={{ color: STRENGTH_COLORS[score] }}>
                        {STRENGTH_LABELS[score]}
                      </span>
                    </div>
                    <ul className="pwd-rules">
                      {RULES.map(r => (
                        <li key={r.label} className={r.re.test(pwd) ? 'met' : ''}>
                          <Check size={13} /> {r.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="auth-field">
                <label className="auth-label">Confirm Password</label>
                <div className="auth-input-group">
                  <span className="auth-input-icon"><Lock /></span>
                  <input
                    type={showPwd ? 'text' : 'password'} className="auth-input"
                    placeholder="Re-enter your password"
                    value={confirm}
                    onChange={e => { setConfirm(e.target.value); setError(''); }}
                    disabled={loading || !token}
                  />
                </div>
                {confirm && pwd !== confirm && (
                  <p className="auth-field-error">Passwords do not match</p>
                )}
              </div>

              <button type="submit" className="auth-submit-btn" disabled={loading || !canSubmit} style={{ marginTop: 8 }}>
                {loading ? <span className="auth-spinner" /> : 'Reset Password'}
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
