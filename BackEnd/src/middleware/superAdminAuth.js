const { verifyAccessToken } = require('../utils/jwt');
const db = require('../config/db');

/* ── Super Admin authentication middleware ───────────────────────
   Allows ONLY users with role = 'super_admin' and status = 'active'.
   Sets req.admin so controllers work identically to admin portal.   */
const superAdminAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.', code: 'NO_TOKEN' });
    }

    const decoded = verifyAccessToken(authHeader.split(' ')[1]);

    const [rows] = await db.execute(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.status, r.name AS role
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r       ON r.id = ur.role_id
       WHERE u.id = ? AND u.deleted_at IS NULL`,
      [decoded.id]
    );
    const user = rows[0];

    if (!user || user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Access denied. Super Admin privileges required.' });
    }
    if (user.status !== 'active') {
      return res.status(401).json({ success: false, message: 'Super Admin account is inactive.', code: 'ACCOUNT_INACTIVE' });
    }

    // Set req.admin so all controllers work without modification
    req.admin = {
      id:          user.id,
      email:       user.email,
      name:        `${user.first_name} ${user.last_name}`.trim(),
      role:        'super_admin',
      permissions: null, // null = unrestricted
    };
    next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return res.status(401).json({ success: false, message: 'Authentication failed.', code });
  }
};

module.exports = superAdminAuth;
