const { verifyAccessToken } = require('../utils/jwt');
const db = require('../config/db');

const adminAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    const decoded = verifyAccessToken(authHeader.split(' ')[1]);
    const [rows] = await db.execute(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.status,
              r.name AS role
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r       ON r.id = ur.role_id
       WHERE u.id = ? AND u.status = 'active' AND u.deleted_at IS NULL`,
      [decoded.id]
    );
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ success: false, message: 'Admin account not found or inactive.' });
    }

    req.admin = {
      id:    user.id,
      email: user.email,
      name:  `${user.first_name} ${user.last_name}`.trim(),
      role:  user.role || 'admin',
    };
    next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return res.status(401).json({ success: false, message: 'Authentication failed.', code });
  }
};

module.exports = adminAuth;
