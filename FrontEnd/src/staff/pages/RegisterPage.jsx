import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, Phone, ArrowLeft, CheckCircle } from 'lucide-react';
import staffApi from '../utils/staffApi';
import '../../admin/admin.css';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]).{8,}$/;

export default function StaffRegisterPage() {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPwd,  setShowPwd]  = useState(false);
  const [showCPwd, setShowCPwd] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.firstName.trim() || !form.lastName.trim() || !form.email || !form.password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!PASSWORD_REGEX.test(form.password)) {
      setError('Password must be at least 8 characters with uppercase, lowercase, number and special character.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await staffApi.post('/auth/register', {
        firstName: form.firstName.trim(),
        lastName:  form.lastName.trim(),
        email:     form.email.trim(),
        phone:     form.phone.trim() || undefined,
        password:  form.password,
      });
      setSuccess(true);
    } catch (err) {
      setError(err?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="auth-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="auth-form-card" style={{ textAlign: 'center', maxWidth: 480 }}>
          <CheckCircle size={56} style={{ color: '#10b981', marginBottom: 16 }} />
          <h2 style={{ marginBottom: 8, fontSize: 22, fontWeight: 700 }}>Account Created!</h2>
          <p style={{ color: '#6b7280', fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>
            Your account has been created successfully and is awaiting approval from the Super Admin.
            You will be able to log in once your account has been approved.
          </p>
          <Link
            to="/staff/login"
            style={{
              display: 'inline-block', background: '#1e40af', color: '#fff',
              padding: '10px 24px', borderRadius: 8, fontWeight: 600, textDecoration: 'none',
            }}
          >
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      {/* Left panel */}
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
            Join the<br />
            <span style={{ color: '#4d8fe0' }}>management team</span>
          </h2>
          <p className="auth-panel-sub">
            Create your staff account. A Super Admin will review and approve your access before you can log in.
          </p>
          <div className="auth-feature-list">
            {[
              { icon: '📝', text: 'Submit your registration' },
              { icon: '⏳', text: 'Await Super Admin approval' },
              { icon: '✅', text: 'Log in once approved' },
              { icon: '🔑', text: 'Work within your assigned permissions' },
            ].map(f => (
              <div key={f.text} className="auth-feature">
                <div className="auth-feature-dot">{f.icon}</div>
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="auth-panel-right">
        <div className="auth-form-wrap">
          <Link to="/staff/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6b7280', textDecoration: 'none', fontSize: 13, marginBottom: 20 }}>
            <ArrowLeft size={14} /> Back to Login
          </Link>
          <h1 className="auth-heading">Create Staff Account</h1>
          <p className="auth-subheading">Your account requires Super Admin approval before login.</p>

          {error && (
            <div className="auth-alert auth-alert-error">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form-fields" noValidate>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="auth-field">
                <label className="auth-label">First Name *</label>
                <div className="auth-input-group">
                  <span className="auth-input-icon"><User size={16} /></span>
                  <input type="text" className="auth-input" placeholder="John" value={form.firstName} onChange={set('firstName')} required disabled={loading} />
                </div>
              </div>
              <div className="auth-field">
                <label className="auth-label">Last Name *</label>
                <div className="auth-input-group">
                  <span className="auth-input-icon"><User size={16} /></span>
                  <input type="text" className="auth-input" placeholder="Smith" value={form.lastName} onChange={set('lastName')} required disabled={loading} />
                </div>
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-label">Email Address *</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><Mail size={16} /></span>
                <input type="email" className="auth-input" placeholder="staff@example.com" value={form.email} onChange={set('email')} required disabled={loading} />
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-label">Phone Number (optional)</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><Phone size={16} /></span>
                <input type="tel" className="auth-input" placeholder="+1 234 567 8900" value={form.phone} onChange={set('phone')} disabled={loading} />
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-label">Password *</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><Lock size={16} /></span>
                <input type={showPwd ? 'text' : 'password'} className="auth-input" placeholder="Min 8 chars, mixed case + number + special" value={form.password} onChange={set('password')} required disabled={loading} />
                <button type="button" className="auth-eye-btn" onClick={() => setShowPwd(p => !p)}>
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-label">Confirm Password *</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><Lock size={16} /></span>
                <input type={showCPwd ? 'text' : 'password'} className="auth-input" placeholder="Repeat your password" value={form.confirmPassword} onChange={set('confirmPassword')} required disabled={loading} />
                <button type="button" className="auth-eye-btn" onClick={() => setShowCPwd(p => !p)}>
                  {showCPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : 'Create Account'}
            </button>

            <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-3)', marginTop: 12 }}>
              Already have an account?{' '}
              <Link to="/staff/login" style={{ color: '#1e40af', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
