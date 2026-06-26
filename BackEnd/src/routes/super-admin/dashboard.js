const router = require('express').Router();
const superAdminAuth = require('../../middleware/superAdminAuth');
const db     = require('../../config/db');

router.use(superAdminAuth);

/* GET /api/super-admin/dashboard/stats */
router.get('/stats', async (req, res) => {
  try {
    const [[{ totalAdmins }]] = await db.execute(
      `SELECT COUNT(*) AS totalAdmins FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r       ON r.id = ur.role_id
       WHERE r.name = 'admin' AND u.deleted_at IS NULL`
    );

    const [statusRows] = await db.execute(
      `SELECT aa.approval_status AS s, COUNT(*) AS n
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r       ON r.id = ur.role_id
       JOIN admin_accounts aa ON aa.user_id = u.id
       WHERE r.name = 'admin' AND u.deleted_at IS NULL
       GROUP BY aa.approval_status`
    );
    const byStatus = { pending: 0, approved: 0, rejected: 0, suspended: 0, deactivated: 0 };
    statusRows.forEach(r => { if (r.s) byStatus[r.s] = r.n; });

    const [recentAdmins] = await db.execute(
      `SELECT u.id, u.first_name, u.last_name, u.email, aa.approval_status, aa.created_at
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r       ON r.id = ur.role_id
       JOIN admin_accounts aa ON aa.user_id = u.id
       WHERE r.name = 'admin' AND u.deleted_at IS NULL
       ORDER BY aa.created_at DESC LIMIT 5`
    );

    const [recentLogs] = await db.execute(
      `SELECT al.action, al.created_at, al.entity_id,
              u.first_name, u.last_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE al.entity_type = 'admin_user'
       ORDER BY al.created_at DESC LIMIT 10`
    );

    res.json({
      success: true,
      data: {
        totalAdmins,
        byStatus,
        recentAdmins,
        recentLogs,
      },
    });
  } catch (e) {
    console.error('super-admin dashboard stats:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load dashboard stats.' });
  }
});

module.exports = router;
