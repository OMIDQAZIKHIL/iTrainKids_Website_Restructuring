const bcrypt  = require('bcryptjs');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../../utils/jwt');
const db = require('../../config/db');
const { loginAttempts } = require('../../admin/store');

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS   = 15 * 60 * 1000;

const REFRESH_COOKIE = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path:     '/',
  maxAge:   7 * 24 * 60 * 60 * 1000,
};
const COOKIE_NAME = 'superAdminRefresh';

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

/* ── POST /api/super-admin/auth/login ────────────────────────── */
const login = async (req, res) => {
  const { email, password, rememberMe } = req.body;
  if (!email || !password) {
    return res.status(422).json({ success: false, message: 'Email and password are required.' });
  }

  const lc   = email.toLowerCase().trim();
  const lock = checkLock(lc);
  if (lock.locked) {
    return res.status(429).json({ success: false, message: `Account locked. Try again in ${lock.remaining} minute(s).` });
  }

  const [userRows] = await db.execute(
    `SELECT u.*, r.name AS role
     FROM users u
     LEFT JOIN user_roles ur ON ur.user_id = u.id
     LEFT JOIN roles r       ON r.id = ur.role_id
     WHERE u.email = ? AND u.deleted_at IS NULL`,
    [lc]
  );
  const user      = userRows[0];
  const dummyHash = '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/oFKVqZbS';
  const valid     = await bcrypt.compare(password, user?.password_hash || dummyHash);

  if (!user || !valid || user.role !== 'super_admin') {
    recordFail(lc);
    const remaining = Math.max(0, MAX_ATTEMPTS - (loginAttempts.get(lc)?.count || 0));
    return res.status(401).json({ success: false, message: 'Invalid credentials.', attemptsRemaining: remaining });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ success: false, message: 'Super Admin account is inactive.' });
  }

  loginAttempts.delete(lc);
  await db.execute(`UPDATE users SET last_login_at=NOW(), updated_at=NOW() WHERE id=?`, [user.id]);

  const payload      = { id: user.id, email: user.email, role: 'super_admin' };
  const accessToken  = generateAccessToken(payload);
  const refreshToken = generateRefreshToken({ id: user.id });

  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
  await db.execute(
    `INSERT INTO refresh_tokens (id, user_id, token_hash, ip_address, expires_at) VALUES (?,?,?,?,?)`,
    [uuidv4(), user.id, tokenHash, req.ip, expiresAt]
  );

  const cookieOpts = rememberMe ? REFRESH_COOKIE : { ...REFRESH_COOKIE, maxAge: undefined };
  res.cookie(COOKIE_NAME, refreshToken, cookieOpts);

  res.json({
    success: true,
    data: {
      admin:        { id: user.id, email: user.email, name: `${user.first_name} ${user.last_name}`.trim(), role: 'super_admin', lastLogin: user.last_login_at },
      accessToken,
    },
  });
};

/* ── POST /api/super-admin/auth/refresh ─────────────────────── */
const refresh = async (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const [rows] = await db.execute(
    `SELECT * FROM refresh_tokens WHERE token_hash=? AND revoked_at IS NULL AND expires_at > NOW()`,
    [tokenHash]
  );
  if (!rows[0]) return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });

  try {
    const decoded = verifyRefreshToken(token);
    const [userRows] = await db.execute(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.status, r.name AS role
       FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id
       WHERE u.id=? AND u.deleted_at IS NULL`,
      [decoded.id]
    );
    const user = userRows[0];
    if (!user || user.role !== 'super_admin' || user.status !== 'active') {
      return res.status(401).json({ success: false, message: 'Account not found or inactive.' });
    }
    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: 'super_admin' });
    res.json({ success: true, data: { accessToken } });
  } catch {
    await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=?`, [tokenHash]);
    res.clearCookie(COOKIE_NAME);
    res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
  }
};

/* ── POST /api/super-admin/auth/logout ──────────────────────── */
const logout = async (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (token) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=?`, [tokenHash]);
    res.clearCookie(COOKIE_NAME);
  }
  res.json({ success: true, message: 'Logged out.' });
};

/* ── GET /api/super-admin/auth/me ───────────────────────────── */
const getMe = (req, res) => res.json({ success: true, data: req.admin });

module.exports = { login, refresh, logout, getMe };
