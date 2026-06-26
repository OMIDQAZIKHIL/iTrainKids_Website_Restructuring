const bcrypt  = require('bcryptjs');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../../utils/jwt');
const { sendPasswordResetEmail } = require('../../utils/emailService');
const db = require('../../config/db');
const { loginAttempts } = require('../../admin/store');

const MAX_ATTEMPTS   = 5;
const LOCKOUT_MS     = 15 * 60 * 1000;
const COOKIE_NAME    = 'adminRefresh';
const REFRESH_COOKIE = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path:     '/',
  maxAge:   7 * 24 * 60 * 60 * 1000,
};
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]).{8,}$/;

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

const getUser = async (id) => {
  const [rows] = await db.execute(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.password_hash, u.status,
            r.name AS role
     FROM users u
     LEFT JOIN user_roles ur ON ur.user_id = u.id
     LEFT JOIN roles r       ON r.id = ur.role_id
     WHERE u.id = ? AND u.deleted_at IS NULL`,
    [id]
  );
  return rows[0];
};

/* ── POST /api/admin/auth/register ─────────────────────────── */
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

  const { firstName, lastName, email, phone, password } = req.body;
  const lc = email.toLowerCase().trim();

  try {
    // Check email uniqueness
    const [[existing]] = await db.execute(
      `SELECT id FROM users WHERE email = ? AND deleted_at IS NULL`, [lc]
    );
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    if (!PASSWORD_REGEX.test(password)) {
      return res.status(422).json({ success: false, message: 'Password must be 8+ characters with uppercase, lowercase, number and special character.' });
    }

    const id   = uuidv4();
    const hash = await bcrypt.hash(password, 12);

    // Create user with 'active' status (controlled by approval_status separately)
    await db.execute(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, status)
       VALUES (?,?,?,?,?,?,?)`,
      [id, lc, hash, firstName.trim(), lastName.trim(), phone?.trim() || null, 'active']
    );

    // Assign admin role
    const [[adminRole]] = await db.execute(`SELECT id FROM roles WHERE name = 'admin'`);
    if (adminRole) {
      await db.execute(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?,?)`, [id, adminRole.id]);
    }

    // Create admin_accounts record — pending approval
    await db.execute(
      `INSERT INTO admin_accounts (id, user_id, approval_status, created_by) VALUES (?,?,?,?)`,
      [uuidv4(), id, 'pending', null]
    );

    res.status(201).json({
      success: true,
      message: 'Your account has been created successfully and is awaiting approval from the Super Admin. You will be able to log in once your account has been approved.',
    });
  } catch (e) {
    console.error('admin register:', e.message);
    res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
};

/* ── POST /api/admin/auth/login ─────────────────────────────── */
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

  const { email, password, rememberMe } = req.body;
  const lc = email.toLowerCase().trim();

  const lock = checkLock(lc);
  if (lock.locked)
    return res.status(429).json({ success: false, message: `Account locked. Try again in ${lock.remaining} minute(s).` });

  const [userRows] = await db.execute(
    `SELECT u.*, r.name AS role, aa.approval_status
     FROM users u
     LEFT JOIN user_roles ur     ON ur.user_id = u.id
     LEFT JOIN roles r           ON r.id = ur.role_id
     LEFT JOIN admin_accounts aa ON aa.user_id = u.id
     WHERE u.email = ? AND u.deleted_at IS NULL`,
    [lc]
  );
  const user      = userRows[0];
  const dummyHash = '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/oFKVqZbS';
  const valid     = await bcrypt.compare(password, user?.password_hash || dummyHash);

  if (!user || !valid) {
    recordFail(lc);
    const remaining = Math.max(0, MAX_ATTEMPTS - (loginAttempts.get(lc)?.count || 0));
    return res.status(401).json({ success: false, message: 'Invalid email or password.', attemptsRemaining: remaining });
  }

  // This portal is for Super Admins only
  if (user.role !== 'super_admin') {
    return res.status(403).json({ success: false, message: 'This portal is for Super Admin accounts only. Please use the staff portal to log in.' });
  }
  if (user.status !== 'active') {
    return res.status(403).json({ success: false, message: 'Your Super Admin account is inactive. Contact system support.' });
  }

  loginAttempts.delete(lc);
  await db.execute(`UPDATE users SET last_login_at=NOW(), updated_at=NOW() WHERE id=?`, [user.id]);

  const payload      = { id: user.id, email: user.email, role: user.role || 'admin' };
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
      admin: { id: user.id, email: user.email, name: `${user.first_name} ${user.last_name}`.trim(), role: user.role || 'admin', lastLogin: user.last_login_at },
      accessToken,
    },
  });
};

/* ── POST /api/admin/auth/refresh ───────────────────────────── */
const refresh = async (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const [storedRows] = await db.execute(
    `SELECT * FROM refresh_tokens WHERE token_hash=? AND revoked_at IS NULL AND expires_at > NOW()`,
    [tokenHash]
  );
  const stored = storedRows[0];
  if (!stored) return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });

  try {
    const decoded = verifyRefreshToken(token);
    const user    = await getUser(decoded.id);
    if (!user || user.status !== 'active') return res.status(401).json({ success: false, message: 'Admin not found.' });
    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role || 'admin' });
    res.json({ success: true, data: { accessToken } });
  } catch {
    await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=?`, [tokenHash]);
    res.clearCookie(COOKIE_NAME);
    res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
  }
};

/* ── POST /api/admin/auth/logout ────────────────────────────── */
const logout = async (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (token) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=?`, [tokenHash]);
    res.clearCookie(COOKIE_NAME);
  }
  res.json({ success: true, message: 'Logged out.' });
};

/* ── POST /api/admin/auth/forgot-password ───────────────────── */
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const ok = { success: true, message: 'If that email is registered, a reset link has been sent.' };
  if (!email) return res.status(422).json({ success: false, message: 'Email is required.' });

  const [userRows] = await db.execute(
    `SELECT * FROM users WHERE email=? AND deleted_at IS NULL`,
    [email.toLowerCase().trim()]
  );
  const user = userRows[0];
  if (!user) return res.json(ok);

  const rawToken  = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
  await db.execute(`DELETE FROM password_resets WHERE user_id=?`, [user.id]);
  await db.execute(
    `INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?,?,?,?)`,
    [uuidv4(), user.id, tokenHash, expiresAt]
  );

  try { await sendPasswordResetEmail(user.email, rawToken, `${user.first_name} ${user.last_name}`.trim()); } catch (e) { console.error(e.message); }
  res.json(ok);
};

/* ── POST /api/admin/auth/reset-password ────────────────────── */
const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(422).json({ success: false, message: 'Token and password are required.' });

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const [resetRows] = await db.execute(
    `SELECT * FROM password_resets WHERE token_hash=? AND used_at IS NULL AND expires_at > NOW()`,
    [tokenHash]
  );
  const reset = resetRows[0];

  if (!reset) return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired.' });
  if (!PASSWORD_REGEX.test(password)) {
    return res.status(422).json({ success: false, message: 'Password must be 8+ chars with uppercase, lowercase, number, and special character.' });
  }

  const hash = await bcrypt.hash(password, 12);
  await db.execute(`UPDATE users SET password_hash=?, updated_at=NOW() WHERE id=?`, [hash, reset.user_id]);
  await db.execute(`UPDATE password_resets SET used_at=NOW() WHERE token_hash=?`, [tokenHash]);
  await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE user_id=? AND revoked_at IS NULL`, [reset.user_id]);

  res.json({ success: true, message: 'Password updated. Please log in with your new password.' });
};

/* ── GET /api/admin/auth/me ─────────────────────────────────── */
const getMe = (req, res) => res.json({ success: true, data: req.admin });

module.exports = { login, refresh, logout, forgotPassword, resetPassword, getMe };
