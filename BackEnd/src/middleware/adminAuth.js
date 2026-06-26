const { verifyAccessToken } = require('../utils/jwt');
const db = require('../config/db');

/* ── Super Admin authentication for /admin/* portal ─────────────
   Allows ONLY role = 'super_admin'.
   Sets req.admin.permissions = null (unrestricted access).       */
const adminAuth = async (req, res, next) => {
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
      return res.status(403).json({ success: false, message: 'Access denied. This portal is for Super Admins only.' });
    }
    if (user.status !== 'active') {
      return res.status(401).json({ success: false, message: 'Account is inactive.', code: 'ACCOUNT_INACTIVE' });
    }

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

/* requireRole — guards routes that need a specific role.
   With super_admin-only middleware this is mostly a safety net.   */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.admin) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  if (!roles.includes(req.admin.role)) {
    return res.status(403).json({ success: false, message: 'Insufficient privileges.' });
  }
  next();
};

/* requirePermission — super admins always pass (permissions = null). */
const requirePermission = (perm) => (req, res, next) => {
  if (!req.admin) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  const perms = req.admin.permissions;
  if (perms === null) return next(); // null = all permissions (super admin)
  if (Array.isArray(perms) && perms.includes(perm)) return next();
  return res.status(403).json({ success: false, message: `Access denied. '${perm}' permission required.`, code: 'PERMISSION_DENIED' });
};

module.exports = adminAuth;
module.exports.requireRole       = requireRole;
module.exports.requirePermission = requirePermission;
