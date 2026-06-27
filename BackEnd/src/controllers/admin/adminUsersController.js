const bcrypt  = require('bcryptjs');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const db = require('../../config/db');
const { sendPasswordResetEmail } = require('../../utils/emailService');

const VALID_STATUSES = ['pending', 'approved', 'rejected', 'suspended', 'deactivated'];

const ALL_PERMISSIONS = [
  'dashboard', 'contacts', 'franchise', 'careers',
  'events', 'news', 'media', 'locations', 'reports', 'settings',
];

async function logAudit(actorId, action, targetId, oldVals, newVals, req) {
  try {
    await db.execute(
      `INSERT INTO audit_logs (id,user_id,action,entity_type,entity_id,old_values,new_values,ip_address,user_agent)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        uuidv4(), actorId || null, action, 'admin_user', targetId,
        oldVals ? JSON.stringify(oldVals) : null,
        newVals ? JSON.stringify(newVals) : null,
        req.ip || null, req.get('user-agent') || null,
      ]
    );
  } catch (e) {
    console.error('Audit log failed:', e.message);
  }
}

async function getAdminUser(id) {
  const [rows] = await db.execute(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.status,
            u.last_login_at, u.created_at,
            r.name AS role,
            aa.approval_status, aa.created_by, aa.approved_by, aa.approved_at,
            aa.rejection_reason, aa.notes,
            cb.first_name AS cb_first, cb.last_name AS cb_last,
            ab.first_name AS ab_first, ab.last_name AS ab_last,
            c.name AS country_name, c.code AS country_code,
            b.name AS branch_name
     FROM users u
     LEFT JOIN user_roles ur      ON ur.user_id = u.id
     LEFT JOIN roles r            ON r.id = ur.role_id
     LEFT JOIN admin_accounts aa  ON aa.user_id = u.id
     LEFT JOIN users cb           ON cb.id = aa.created_by
     LEFT JOIN users ab           ON ab.id = aa.approved_by
     LEFT JOIN countries c        ON c.id = u.country_id
     LEFT JOIN branches  b        ON b.id = u.branch_id
     WHERE u.id = ? AND u.deleted_at IS NULL AND r.name = 'admin'`,
    [id]
  );
  return rows[0] || null;
}

async function getPermissions(userId) {
  const [rows] = await db.execute(
    `SELECT permission FROM admin_permissions WHERE user_id = ?`,
    [userId]
  );
  return rows.map(r => r.permission);
}

/* ── LIST ────────────────────────────────────────────────────── */
exports.list = async (req, res) => {
  try {
    const { status, search, country, branch, page = 1, limit = 20 } = req.query;
    const lim = Math.max(1, parseInt(limit) || 20);
    const off = Math.max(0, parseInt(page) - 1) * lim;

    const where  = [`r.name = 'admin'`, `u.deleted_at IS NULL`];
    const params = [];

    if (status && status !== 'all') { where.push('aa.approval_status = ?'); params.push(status); }
    if (search) {
      where.push('(u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)');
      const q = `%${search}%`;
      params.push(q, q, q);
    }
    if (country) { where.push('u.country_id = ?'); params.push(country); }
    if (branch)  { where.push('u.branch_id = ?');  params.push(branch); }

    const whereClause = `WHERE ${where.join(' AND ')}`;

    const [[{ n: total }]] = await db.execute(
      `SELECT COUNT(*) AS n
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r       ON r.id = ur.role_id
       LEFT JOIN admin_accounts aa ON aa.user_id = u.id
       ${whereClause}`,
      params
    );

    const [rows] = await db.execute(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.status,
              u.last_login_at, u.created_at,
              aa.approval_status, aa.created_at AS account_created_at,
              cb.first_name AS cb_first, cb.last_name AS cb_last,
              c.name AS country_name, c.code AS country_code,
              b.name AS branch_name,
              (SELECT COUNT(*) FROM admin_permissions ap WHERE ap.user_id = u.id) AS permission_count
       FROM users u
       LEFT JOIN user_roles ur      ON ur.user_id = u.id
       LEFT JOIN roles r            ON r.id = ur.role_id
       LEFT JOIN admin_accounts aa  ON aa.user_id = u.id
       LEFT JOIN users cb           ON cb.id = aa.created_by
       LEFT JOIN countries c        ON c.id = u.country_id
       LEFT JOIN branches  b        ON b.id = u.branch_id
       ${whereClause}
       ORDER BY aa.created_at DESC
       LIMIT ${lim} OFFSET ${off}`,
      params
    );

    // Count by status
    const [countRows] = await db.execute(
      `SELECT aa.approval_status AS s, COUNT(*) AS n
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r       ON r.id = ur.role_id
       LEFT JOIN admin_accounts aa ON aa.user_id = u.id
       WHERE r.name = 'admin' AND u.deleted_at IS NULL
       GROUP BY aa.approval_status`
    );
    const counts = { all: total };
    countRows.forEach(r => { counts[r.s] = r.n; });

    const [countryList] = await db.execute(
      `SELECT id, name, code FROM countries WHERE is_active = 1 ORDER BY sort_order, name`
    );
    const [branchList] = await db.execute(
      `SELECT id, country_id, name FROM branches WHERE is_active = 1 ORDER BY country_id, sort_order, name`
    );

    res.json({
      success: true,
      data: rows,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / lim) || 1,
      counts,
      allPermissions: ALL_PERMISSIONS,
      countryList,
      branchList,
    });
  } catch (e) {
    console.error('adminUsers.list:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load admin accounts.' });
  }
};

/* ── GET ONE ─────────────────────────────────────────────────── */
exports.getOne = async (req, res) => {
  try {
    const user = await getAdminUser(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Admin account not found.' });
    const permissions = await getPermissions(req.params.id);
    res.json({ success: true, data: { ...user, permissions } });
  } catch (e) {
    console.error('adminUsers.getOne:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load admin account.' });
  }
};

/* ── CREATE ──────────────────────────────────────────────────── */
exports.create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ success: false, errors: errors.array() });

  const { firstName, lastName, email, phone, password, permissions = [], notes } = req.body;

  try {
    // Check email uniqueness
    const [[existing]] = await db.execute(
      `SELECT id FROM users WHERE email = ? AND deleted_at IS NULL`, [email.toLowerCase().trim()]
    );
    if (existing) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });

    const id   = uuidv4();
    const hash = await bcrypt.hash(password, 12);
    const lc   = email.toLowerCase().trim();

    // Create user record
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

    // Create admin_accounts record (pending by default)
    const aaId = uuidv4();
    await db.execute(
      `INSERT INTO admin_accounts (id, user_id, approval_status, created_by, notes)
       VALUES (?,?,?,?,?)`,
      [aaId, id, 'pending', req.admin.id, notes?.trim() || null]
    );

    // Assign permissions
    const validPerms = permissions.filter(p => ALL_PERMISSIONS.includes(p));
    if (validPerms.length > 0) {
      const permValues = validPerms.map(p => [id, p]);
      await db.query(`INSERT IGNORE INTO admin_permissions (user_id, permission) VALUES ?`, [permValues]);
    }

    await logAudit(req.admin.id, 'admin_user.created', id,
      null, { email: lc, firstName, lastName, permissions: validPerms }, req);

    const created = await getAdminUser(id);
    res.status(201).json({ success: true, data: { ...created, permissions: validPerms } });
  } catch (e) {
    console.error('adminUsers.create:', e.message);
    res.status(500).json({ success: false, message: 'Failed to create admin account.' });
  }
};

/* ── UPDATE ──────────────────────────────────────────────────── */
exports.update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ success: false, errors: errors.array() });

  try {
    const user = await getAdminUser(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Admin account not found.' });

    const { firstName, lastName, phone, notes } = req.body;
    const oldVals = { firstName: user.first_name, lastName: user.last_name, phone: user.phone };

    await db.execute(
      `UPDATE users SET first_name=?, last_name=?, phone=?, updated_at=NOW() WHERE id=?`,
      [firstName?.trim() || user.first_name, lastName?.trim() || user.last_name, phone?.trim() || null, user.id]
    );
    if (notes !== undefined) {
      await db.execute(`UPDATE admin_accounts SET notes=?, updated_at=NOW() WHERE user_id=?`, [notes?.trim() || null, user.id]);
    }

    await logAudit(req.admin.id, 'admin_user.updated', user.id, oldVals,
      { firstName, lastName, phone }, req);

    const updated = await getAdminUser(req.params.id);
    const perms   = await getPermissions(req.params.id);
    res.json({ success: true, data: { ...updated, permissions: perms } });
  } catch (e) {
    console.error('adminUsers.update:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update admin account.' });
  }
};

/* ── SET STATUS (approve / reject / suspend / reactivate / deactivate) ── */
exports.setStatus = async (req, res) => {
  const { status, reason } = req.body;
  if (!VALID_STATUSES.includes(status))
    return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });

  try {
    const user = await getAdminUser(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Admin account not found.' });

    const oldStatus = user.approval_status;

    const updateFields = ['approval_status = ?', 'updated_at = NOW()'];
    const updateParams = [status];

    if (status === 'approved') {
      updateFields.push('approved_by = ?', 'approved_at = NOW()');
      updateParams.push(req.admin.id);
      // Ensure user is active
      await db.execute(`UPDATE users SET status='active', updated_at=NOW() WHERE id=?`, [user.id]);
    } else if (status === 'rejected') {
      updateFields.push('rejection_reason = ?');
      updateParams.push(reason?.trim() || null);
      await db.execute(`UPDATE users SET status='inactive', updated_at=NOW() WHERE id=?`, [user.id]);
    } else if (status === 'suspended' || status === 'deactivated') {
      await db.execute(`UPDATE users SET status='inactive', updated_at=NOW() WHERE id=?`, [user.id]);
      // Revoke all refresh tokens
      await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE user_id=? AND revoked_at IS NULL`, [user.id]);
    } else if (status === 'pending') {
      await db.execute(`UPDATE users SET status='active', updated_at=NOW() WHERE id=?`, [user.id]);
    }

    updateParams.push(user.id);
    await db.execute(
      `UPDATE admin_accounts SET ${updateFields.join(', ')} WHERE user_id = ?`,
      updateParams
    );

    await logAudit(req.admin.id, `admin_user.status_changed`, user.id,
      { approval_status: oldStatus }, { approval_status: status, reason }, req);

    const updated = await getAdminUser(req.params.id);
    const perms   = await getPermissions(req.params.id);
    res.json({ success: true, data: { ...updated, permissions: perms } });
  } catch (e) {
    console.error('adminUsers.setStatus:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update status.' });
  }
};

/* ── SET PERMISSIONS ─────────────────────────────────────────── */
exports.setPermissions = async (req, res) => {
  const { permissions = [] } = req.body;
  if (!Array.isArray(permissions))
    return res.status(400).json({ success: false, message: 'permissions must be an array.' });

  try {
    const user = await getAdminUser(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Admin account not found.' });

    const oldPerms  = await getPermissions(req.params.id);
    const validPerms = permissions.filter(p => ALL_PERMISSIONS.includes(p));

    // Replace all permissions
    await db.execute(`DELETE FROM admin_permissions WHERE user_id = ?`, [user.id]);
    if (validPerms.length > 0) {
      const vals = validPerms.map(p => [user.id, p]);
      await db.query(`INSERT IGNORE INTO admin_permissions (user_id, permission) VALUES ?`, [vals]);
    }

    await logAudit(req.admin.id, 'admin_user.permissions_changed', user.id,
      { permissions: oldPerms }, { permissions: validPerms }, req);

    res.json({ success: true, data: { permissions: validPerms } });
  } catch (e) {
    console.error('adminUsers.setPermissions:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update permissions.' });
  }
};

/* ── RESET PASSWORD ──────────────────────────────────────────── */
exports.resetPassword = async (req, res) => {
  try {
    const user = await getAdminUser(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Admin account not found.' });

    const rawToken  = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');

    await db.execute(`DELETE FROM password_resets WHERE user_id=?`, [user.id]);
    await db.execute(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?,?,?,?)`,
      [uuidv4(), user.id, tokenHash, expiresAt]
    );

    try {
      await sendPasswordResetEmail(user.email, rawToken, `${user.first_name} ${user.last_name}`.trim());
    } catch (emailErr) {
      console.error('Password reset email failed:', emailErr.message);
    }

    await logAudit(req.admin.id, 'admin_user.password_reset', user.id, null, { email: user.email }, req);

    res.json({ success: true, message: `Password reset email sent to ${user.email}.` });
  } catch (e) {
    console.error('adminUsers.resetPassword:', e.message);
    res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};

/* ── DELETE ──────────────────────────────────────────────────── */
exports.deleteAdmin = async (req, res) => {
  try {
    const user = await getAdminUser(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Admin account not found.' });

    // Revoke all tokens first
    await db.execute(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE user_id=? AND revoked_at IS NULL`, [user.id]);

    // Soft-delete
    await db.execute(`UPDATE users SET deleted_at=NOW(), updated_at=NOW() WHERE id=?`, [user.id]);

    await logAudit(req.admin.id, 'admin_user.deleted', user.id,
      { email: user.email, name: `${user.first_name} ${user.last_name}` }, null, req);

    res.json({ success: true, message: 'Admin account deleted.' });
  } catch (e) {
    console.error('adminUsers.deleteAdmin:', e.message);
    res.status(500).json({ success: false, message: 'Failed to delete admin account.' });
  }
};

/* ── AUDIT LOGS ──────────────────────────────────────────────── */
exports.getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const lim = Math.max(1, parseInt(limit) || 30);
    const off = Math.max(0, parseInt(page) - 1) * lim;

    const [rows] = await db.execute(
      `SELECT al.*, u.first_name, u.last_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE al.entity_type = 'admin_user'
       ORDER BY al.created_at DESC
       LIMIT ${lim} OFFSET ${off}`
    );
    const [[{ n: total }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM audit_logs WHERE entity_type = 'admin_user'`
    );
    res.json({ success: true, data: rows, total, page: parseInt(page), pages: Math.ceil(total / lim) || 1 });
  } catch (e) {
    console.error('adminUsers.getAuditLogs:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load audit logs.' });
  }
};
