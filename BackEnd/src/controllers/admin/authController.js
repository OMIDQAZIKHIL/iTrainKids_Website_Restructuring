const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { validationResult } = require('express-validator');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../../utils/jwt');
const { sendPasswordResetEmail } = require('../../utils/emailService');
const { admins, passwordResetTokens, refreshTokens, loginAttempts } = require('../../admin/store');

const MAX_ATTEMPTS     = 5;
const LOCKOUT_MS       = 15 * 60 * 1000;
const REFRESH_COOKIE   = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge:   7 * 24 * 60 * 60 * 1000,
};
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]).{8,}$/;

/* ── helpers ─────────────────────────────────────────────────── */
const checkLock = (email) => {
  const a = loginAttempts.get(email);
  if (!a || a.count < MAX_ATTEMPTS) return { locked: false };
  const elapsed = Date.now() - a.lastAttempt;
  if (elapsed < LOCKOUT_MS) return { locked: true, remaining: Math.ceil((LOCKOUT_MS - elapsed) / 60000) };
  loginAttempts.delete(email);
  return { locked: false };
};

const recordFail = (email) => {
  const a = loginAttempts.get(email) || { count: 0, lastAttempt: 0 };
  loginAttempts.set(email, { count: a.count + 1, lastAttempt: Date.now() });
};

/* ── POST /api/admin/auth/login ──────────────────────────────── */
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

  const { email, password, rememberMe } = req.body;
  const lc = email.toLowerCase().trim();

  const lock = checkLock(lc);
  if (lock.locked) {
    return res.status(429).json({
      success: false,
      message: `Account locked. Try again in ${lock.remaining} minute(s).`,
    });
  }

  const admin    = admins.find(a => a.email === lc && a.isActive);
  const dummyHash = '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/oFKVqZbS';
  const valid    = await bcrypt.compare(password, admin?.passwordHash || dummyHash);

  if (!admin || !valid) {
    recordFail(lc);
    const remaining = Math.max(0, MAX_ATTEMPTS - (loginAttempts.get(lc)?.count || 0));
    return res.status(401).json({ success: false, message: 'Invalid email or password.', attemptsRemaining: remaining });
  }

  loginAttempts.delete(lc);
  admin.lastLogin = new Date().toISOString();
  admin.loginHistory = [
    { ip: req.ip, userAgent: req.get('user-agent'), at: admin.lastLogin },
    ...(admin.loginHistory || []).slice(0, 9),
  ];

  const payload      = { id: admin.id, email: admin.email, role: admin.role };
  const accessToken  = generateAccessToken(payload);
  const refreshToken = generateRefreshToken({ id: admin.id });

  refreshTokens.add(refreshToken);
  const cookieOpts = rememberMe ? REFRESH_COOKIE : { ...REFRESH_COOKIE, maxAge: undefined };
  res.cookie('adminRefresh', refreshToken, cookieOpts);

  res.json({
    success: true,
    data: {
      admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role, lastLogin: admin.lastLogin },
      accessToken,
    },
  });
};

/* ── POST /api/admin/auth/refresh ────────────────────────────── */
const refresh = (req, res) => {
  const token = req.cookies.adminRefresh;
  if (!token || !refreshTokens.has(token)) {
    return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
  }
  try {
    const decoded  = verifyRefreshToken(token);
    const admin    = admins.find(a => a.id === decoded.id && a.isActive);
    if (!admin) return res.status(401).json({ success: false, message: 'Admin not found.' });
    const accessToken = generateAccessToken({ id: admin.id, email: admin.email, role: admin.role });
    res.json({ success: true, data: { accessToken } });
  } catch {
    refreshTokens.delete(token);
    res.clearCookie('adminRefresh');
    res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
  }
};

/* ── POST /api/admin/auth/logout ─────────────────────────────── */
const logout = (req, res) => {
  const token = req.cookies.adminRefresh;
  if (token) { refreshTokens.delete(token); res.clearCookie('adminRefresh'); }
  res.json({ success: true, message: 'Logged out.' });
};

/* ── POST /api/admin/auth/forgot-password ────────────────────── */
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const ok = { success: true, message: 'If that email is registered, a reset link has been sent.' };
  if (!email) return res.status(422).json({ success: false, message: 'Email is required.' });

  const admin = admins.find(a => a.email === email.toLowerCase().trim());
  if (!admin) return res.json(ok); // don't reveal existence

  const rawToken  = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  passwordResetTokens.set(tokenHash, { adminId: admin.id, expiresAt: Date.now() + 60 * 60 * 1000 });

  try { await sendPasswordResetEmail(admin.email, rawToken, admin.name); } catch (e) { console.error(e.message); }
  res.json(ok);
};

/* ── POST /api/admin/auth/reset-password ─────────────────────── */
const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(422).json({ success: false, message: 'Token and password are required.' });

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const data      = passwordResetTokens.get(tokenHash);

  if (!data || Date.now() > data.expiresAt) {
    return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired.' });
  }
  if (!PASSWORD_REGEX.test(password)) {
    return res.status(422).json({
      success: false,
      message: 'Password must be 8+ chars with uppercase, lowercase, number, and special character.',
    });
  }

  const admin = admins.find(a => a.id === data.adminId);
  if (!admin) return res.status(400).json({ success: false, message: 'Admin not found.' });

  admin.passwordHash = await bcrypt.hash(password, 12);
  passwordResetTokens.delete(tokenHash);
  // Invalidate all refresh sessions for security
  for (const t of refreshTokens) {
    try { const d = require('jsonwebtoken').decode(t); if (d?.id === admin.id) refreshTokens.delete(t); } catch {}
  }

  res.json({ success: true, message: 'Password updated. Please log in with your new password.' });
};

/* ── GET /api/admin/auth/me ──────────────────────────────────── */
const getMe = (req, res) => res.json({ success: true, data: req.admin });

module.exports = { login, refresh, logout, forgotPassword, resetPassword, getMe };
