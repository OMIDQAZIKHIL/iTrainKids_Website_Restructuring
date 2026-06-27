const bcrypt  = require('bcryptjs');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../../utils/jwt');
const db = require('../../config/db');

const COOKIE_NAME    = 'staffRefresh';
const REFRESH_COOKIE = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path:     '/',
  maxAge:   7 * 24 * 60 * 60 * 1000,
};
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]).{8,}$/;

/* ── POST /api/staff/auth/register ─────────────────────────────── */
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

  const { firstName, lastName, email, phone, password, countryId, branchId } = req.body;
  const lc = email.toLowerCase().trim();

  if (!countryId || !branchId) {
    return res.status(422).json({ success: false, message: 'Country and branch are required.' });
  }

  if (!PASSWORD_REGEX.test(password)) {
    return res.status(422).json({ success: false, message: 'Password must be 8+ characters with uppercase, lowercase, number and special character.' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Validate country
    const [[country]] = await conn.execute(
      `SELECT id FROM countries WHERE id = ? AND is_active = 1`, [countryId]
    );
    if (!country) {
      await conn.rollback(); conn.release();
      return res.status(422).json({ success: false, message: 'Invalid or inactive country selected.' });
    }

    // Validate branch belongs to that country
    const [[branch]] = await conn.execute(
      `SELECT id FROM branches WHERE id = ? AND country_id = ? AND is_active = 1`, [branchId, countryId]
    );
    if (!branch) {
      await conn.rollback(); conn.release();
      return res.status(422).json({ success: false, message: 'Invalid branch for the selected country.' });
    }

    const [[existing]] = await conn.execute(
      `SELECT id FROM users WHERE email = ? AND deleted_at IS NULL`, [lc]
    );
    if (existing) {
      await conn.rollback();
      conn.release();
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const id   = uuidv4();
    const hash = await bcrypt.hash(password, 12);

    await conn.execute(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, country_id, branch_id, status)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [id, lc, hash, firstName.trim(), lastName.trim(), phone?.trim() || null, countryId, branchId, 'active']
    );

    const [[adminRole]] = await conn.execute(`SELECT id FROM roles WHERE name = 'admin'`);
    if (adminRole) {
      await conn.execute(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?,?)`, [id, adminRole.id]);
    }

    await conn.execute(
      `INSERT INTO admin_accounts (id, user_id, approval_status, created_by) VALUES (?,?,?,?)`,
      [uuidv4(), id, 'pending', null]
    );

    await conn.commit();
    conn.release();

    res.status(201).json({
      success: true,
      message: 'Your account has been created successfully and is awaiting approval from the Super Admin. You will be able to log in once your account has been approved.',
    });
  } catch (e) {
    await conn.rollback().catch(() => {});
    conn.release();
    console.error('staff register error:', e.message);
    const isDev = process.env.NODE_ENV !== 'production';
    res.status(500).json({ success: false, message: isDev ? `Registration failed: ${e.message}` : 'Registration failed. Please try again.' });
  }
};

/* ── POST /api/staff/auth/login ─────────────────────────────── */
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

  const { email, password, rememberMe } = req.body;
  const lc = email.toLowerCase().trim();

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
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  // Staff portal is for admin role only — super admins use /admin/login
  if (user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'This portal is for Staff Admin accounts only. Super Admins should use the Super Admin portal.' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ success: false, message: 'Your account is inactive. Contact the Super Admin.' });
  }

  // Enforce approval status
  const as = user.approval_status;
  if (as !== 'approved') {
    const msg = as === 'pending'     ? 'Your account is awaiting Super Admin approval. You will be notified once approved.'
              : as === 'rejected'    ? 'Your account application has been rejected. Contact the Super Admin for assistance.'
              : as === 'suspended'   ? 'Your account has been suspended. Contact the Super Admin.'
              : as === 'deactivated' ? 'Your account has been deactivated. Contact the Super Admin.'
              : 'Your account cannot be accessed at this time.';
    return res.status(403).json({ success: false, message: msg, code: 'ACCOUNT_NOT_APPROVED' });
  }

  await db.execute(`UPDATE users SET last_login_at=NOW(), updated_at=NOW() WHERE id=?`, [user.id]);

  const payload      = { id: user.id, email: user.email, role: 'admin' };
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
      admin: { id: user.id, email: user.email, name: `${user.first_name} ${user.last_name}`.trim(), role: 'admin', lastLogin: user.last_login_at },
      accessToken,
    },
  });
};

/* ── POST /api/staff/auth/refresh ───────────────────────────── */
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

    const [userRows] = await db.execute(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.status, r.name AS role, aa.approval_status
       FROM users u
       LEFT JOIN user_roles ur     ON ur.user_id = u.id
       LEFT JOIN roles r           ON r.id = ur.role_id
       LEFT JOIN admin_accounts aa ON aa.user_id = u.id
       WHERE u.id = ? AND u.deleted_at IS NULL`,
      [decoded.id]
    );
    const user = userRows[0];
    if (!user || user.role !== 'admin' || user.status !== 'active' || user.approval_status !== 'approved') {
      return res.status(401).json({ success: false, message: 'Session invalid.' });
    }

    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: 'admin' });
    res.json({ success: true, data: { accessToken } });
  } catch {
    await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=?`, [tokenHash]);
    res.clearCookie(COOKIE_NAME);
    res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
  }
};

/* ── POST /api/staff/auth/logout ────────────────────────────── */
const logout = async (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (token) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=?`, [tokenHash]);
    res.clearCookie(COOKIE_NAME);
  }
  res.json({ success: true, message: 'Logged out.' });
};

/* ── GET /api/staff/auth/me ─────────────────────────────────── */
const getMe = async (req, res) => {
  const { id, email, name, role } = req.admin;
  const [permRows] = await db.execute(
    `SELECT permission FROM admin_permissions WHERE user_id = ?`, [id]
  );
  const permissions = permRows.map(r => r.permission);
  res.json({ success: true, data: { id, email, name, role, permissions } });
};

module.exports = { register, login, refresh, logout, getMe };
