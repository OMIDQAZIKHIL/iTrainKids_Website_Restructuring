const { verifyAccessToken } = require('../utils/jwt');
const db = require('../config/db');

/* ── Staff Admin authentication for /staff/* portal ─────────────
   Allows ONLY role = 'admin' with approval_status = 'approved'.
   Loads per-user permissions from admin_permissions table.        */
const staffAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.', code: 'NO_TOKEN' });
    }

    const decoded = verifyAccessToken(authHeader.split(' ')[1]);

    const [rows] = await db.execute(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.status,
              r.name AS role,
              aa.approval_status
       FROM users u
       LEFT JOIN user_roles ur     ON ur.user_id = u.id
       LEFT JOIN roles r           ON r.id = ur.role_id
       LEFT JOIN admin_accounts aa ON aa.user_id = u.id
       WHERE u.id = ? AND u.deleted_at IS NULL`,
      [decoded.id]
    );
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ success: false, message: 'Account not found.' });
    }

    // Super admins use the /admin portal, not /staff
    if (user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied. This portal is for Staff Admin accounts only.' });
    }

    if (user.status !== 'active') {
      return res.status(401).json({ success: false, message: 'Your account is inactive.', code: 'ACCOUNT_INACTIVE' });
    }

    // Must be approved by Super Admin
    const as = user.approval_status;
    if (as !== 'approved') {
      const msg = as === 'pending'     ? 'Your account is awaiting Super Admin approval.'
                : as === 'rejected'    ? 'Your account has been rejected. Please contact the Super Admin.'
                : as === 'suspended'   ? 'Your account has been suspended. Please contact the Super Admin.'
                : as === 'deactivated' ? 'Your account has been deactivated. Please contact the Super Admin.'
                : 'Admin account is not accessible.';
      return res.status(403).json({ success: false, message: msg, code: 'ACCOUNT_NOT_APPROVED' });
    }

    // Load assigned permissions
    const [permRows] = await db.execute(
      `SELECT permission FROM admin_permissions WHERE user_id = ?`,
      [user.id]
    );
    const permissions = permRows.map(r => r.permission);

    req.admin = {
      id:          user.id,
      email:       user.email,
      name:        `${user.first_name} ${user.last_name}`.trim(),
      role:        'admin',
      permissions,
    };
    next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return res.status(401).json({ success: false, message: 'Authentication failed.', code });
  }
};

/* requirePermission — checks permissions array for staff admins. */
const requirePermission = (perm) => (req, res, next) => {
  if (!req.admin) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  const perms = req.admin.permissions;
  if (perms === null) return next(); // null = all permissions
  if (Array.isArray(perms) && perms.includes(perm)) return next();
  return res.status(403).json({ success: false, message: `Access denied. '${perm}' permission required.`, code: 'PERMISSION_DENIED' });
};

module.exports = staffAuth;
module.exports.requirePermission = requirePermission;
