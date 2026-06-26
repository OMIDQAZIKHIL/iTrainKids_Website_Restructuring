const { v4: uuidv4 } = require('uuid');
const db = require('../../config/db');
const { notifyUser, logAudit } = require('../../utils/workflow');

/* ── GET /api/admin/approvals ──────────────────────────────────── */
exports.list = async (req, res) => {
  try {
    const { status = 'all', module: mod, submitter, search, page = 1, limit = 20 } = req.query;
    const lim = parseInt(limit) || 20;
    const off = Math.max(0, parseInt(page) - 1) * lim;

    const where = []; const params = [];
    if (status && status !== 'all') { where.push(`cs.status = ?`); params.push(status); }
    if (mod && mod !== 'all')       { where.push(`cs.module = ?`); params.push(mod); }
    if (submitter)                  { where.push(`cs.submitted_by = ?`); params.push(submitter); }
    if (search) {
      where.push(`cs.content_title LIKE ?`);
      params.push(`%${search}%`);
    }
    const whereStr = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ total }]] = await db.execute(
      `SELECT COUNT(*) AS total FROM content_submissions cs ${whereStr}`, params
    );
    const [rows] = await db.execute(
      `SELECT cs.*,
              u.first_name AS sub_first, u.last_name AS sub_last, u.email AS sub_email,
              r.first_name AS rev_first, r.last_name AS rev_last
       FROM content_submissions cs
       LEFT JOIN users u ON u.id = cs.submitted_by
       LEFT JOIN users r ON r.id = cs.reviewed_by
       ${whereStr}
       ORDER BY cs.submitted_at DESC
       LIMIT ${lim} OFFSET ${off}`,
      params
    );

    // Count by status for tabs
    const [countRows] = await db.execute(
      `SELECT status, COUNT(*) AS n FROM content_submissions GROUP BY status`
    );
    const counts = { all: total };
    countRows.forEach(r => { counts[r.status] = Number(r.n); });

    res.json({ success: true, data: rows, total: Number(total), pages: Math.ceil(Number(total) / lim), counts });
  } catch (e) {
    console.error('approvals.list:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load submissions.' });
  }
};

/* ── GET /api/admin/approvals/:id ──────────────────────────────── */
exports.getOne = async (req, res) => {
  try {
    const [[sub]] = await db.execute(
      `SELECT cs.*,
              u.first_name AS sub_first, u.last_name AS sub_last, u.email AS sub_email,
              r.first_name AS rev_first, r.last_name AS rev_last
       FROM content_submissions cs
       LEFT JOIN users u ON u.id = cs.submitted_by
       LEFT JOIN users r ON r.id = cs.reviewed_by
       WHERE cs.id = ?`,
      [req.params.id]
    );
    if (!sub) return res.status(404).json({ success: false, message: 'Submission not found.' });

    // Fetch the actual content for preview
    let content = null;
    if (sub.module === 'events') {
      const [rows] = await db.execute(`SELECT * FROM events WHERE id = ?`, [sub.content_id]);
      content = rows[0] || null;
    } else if (sub.module === 'news') {
      const [rows] = await db.execute(`SELECT * FROM blog_posts WHERE id = ?`, [sub.content_id]);
      content = rows[0] || null;
    }

    res.json({ success: true, data: { ...sub, content } });
  } catch (e) {
    console.error('approvals.getOne:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load submission.' });
  }
};

/* ── POST /api/admin/approvals/:id/approve ─────────────────────── */
exports.approve = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[sub]] = await conn.execute(
      `SELECT * FROM content_submissions WHERE id = ? FOR UPDATE`, [req.params.id]
    );
    if (!sub) { await conn.rollback(); conn.release(); return res.status(404).json({ success: false, message: 'Submission not found.' }); }
    if (sub.status === 'approved') { await conn.rollback(); conn.release(); return res.status(400).json({ success: false, message: 'Already approved.' }); }

    // Update submission
    await conn.execute(
      `UPDATE content_submissions SET status='approved', reviewed_by=?, reviewed_at=NOW(), updated_at=NOW() WHERE id=?`,
      [req.admin.id, sub.id]
    );

    // Publish the content
    if (sub.module === 'events') {
      await conn.execute(
        `UPDATE events SET status='published', approval_status='approved', reviewed_by=?, approved_at=NOW(), updated_at=NOW() WHERE id=?`,
        [req.admin.id, sub.content_id]
      );
    } else if (sub.module === 'news') {
      await conn.execute(
        `UPDATE blog_posts SET status='published', approval_status='approved', reviewed_by=?, approved_at=NOW(), published_at=NOW(), updated_at=NOW() WHERE id=?`,
        [req.admin.id, sub.content_id]
      );
    }

    await conn.commit();
    conn.release();

    // Notify the staff member
    await notifyUser({
      userId: sub.submitted_by,
      type: 'content_approved',
      title: 'Content Approved & Published',
      message: `Your ${sub.module} "${sub.content_title}" has been approved and is now live.`,
      module: sub.module, contentId: sub.content_id, submissionId: sub.id,
    });

    await logAudit({ userId: req.admin.id, action: 'content.approved', entityType: sub.module, entityId: sub.content_id,
      newValues: { approval_status: 'approved', reviewed_by: req.admin.id }, ipAddress: req.ip });

    res.json({ success: true, message: `"${sub.content_title}" approved and published.` });
  } catch (e) {
    await conn.rollback().catch(() => {});
    conn.release();
    console.error('approvals.approve:', e.message);
    res.status(500).json({ success: false, message: 'Failed to approve.' });
  }
};

/* ── POST /api/admin/approvals/:id/reject ──────────────────────── */
exports.reject = async (req, res) => {
  const { reason = '' } = req.body;
  try {
    const [[sub]] = await db.execute(`SELECT * FROM content_submissions WHERE id = ?`, [req.params.id]);
    if (!sub) return res.status(404).json({ success: false, message: 'Submission not found.' });

    await db.execute(
      `UPDATE content_submissions SET status='rejected', reviewed_by=?, reviewed_at=NOW(), rejection_reason=?, updated_at=NOW() WHERE id=?`,
      [req.admin.id, reason, sub.id]
    );
    if (sub.module === 'events') {
      await db.execute(
        `UPDATE events SET approval_status='rejected', reviewed_by=?, rejection_reason=?, updated_at=NOW() WHERE id=?`,
        [req.admin.id, reason, sub.content_id]
      );
    } else if (sub.module === 'news') {
      await db.execute(
        `UPDATE blog_posts SET approval_status='rejected', reviewed_by=?, rejection_reason=?, updated_at=NOW() WHERE id=?`,
        [req.admin.id, reason, sub.content_id]
      );
    }

    await notifyUser({
      userId: sub.submitted_by,
      type: 'content_rejected',
      title: 'Content Rejected',
      message: `Your ${sub.module} "${sub.content_title}" was rejected.${reason ? ` Reason: ${reason}` : ''}`,
      module: sub.module, contentId: sub.content_id, submissionId: sub.id,
    });

    await logAudit({ userId: req.admin.id, action: 'content.rejected', entityType: sub.module, entityId: sub.content_id,
      newValues: { approval_status: 'rejected', reason }, ipAddress: req.ip });

    res.json({ success: true, message: 'Submission rejected.' });
  } catch (e) {
    console.error('approvals.reject:', e.message);
    res.status(500).json({ success: false, message: 'Failed to reject.' });
  }
};

/* ── GET /api/admin/approvals/notifications ─────────────────────── */
exports.getNotifications = async (req, res) => {
  try {
    const { unread_only } = req.query;
    const where = unread_only === 'true' ? `WHERE user_id=? AND is_read=0` : `WHERE user_id=?`;
    const [rows] = await db.execute(
      `SELECT * FROM notifications ${where} ORDER BY created_at DESC LIMIT 50`,
      [req.admin.id]
    );
    const [[{ unread }]] = await db.execute(
      `SELECT COUNT(*) AS unread FROM notifications WHERE user_id=? AND is_read=0`,
      [req.admin.id]
    );
    res.json({ success: true, data: rows, unread: Number(unread) });
  } catch (e) {
    console.error('approvals.getNotifications:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load notifications.' });
  }
};

/* ── POST /api/admin/approvals/notifications/read ──────────────── */
exports.markRead = async (req, res) => {
  try {
    await db.execute(`UPDATE notifications SET is_read=1 WHERE user_id=?`, [req.admin.id]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed.' });
  }
};

/* ── GET /api/staff/approvals/my-submissions ───────────────────── */
exports.mySubmissions = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT cs.*,
              r.first_name AS rev_first, r.last_name AS rev_last
       FROM content_submissions cs
       LEFT JOIN users r ON r.id = cs.reviewed_by
       WHERE cs.submitted_by = ?
       ORDER BY cs.submitted_at DESC`,
      [req.admin.id]
    );
    // Unread notifications for this staff member
    const [[{ unread }]] = await db.execute(
      `SELECT COUNT(*) AS unread FROM notifications WHERE user_id=? AND is_read=0`,
      [req.admin.id]
    );
    res.json({ success: true, data: rows, unread: Number(unread) });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to load submissions.' });
  }
};

/* ── POST /api/staff/approvals/notifications/read ─────────────── */
exports.staffMarkRead = async (req, res) => {
  try {
    await db.execute(`UPDATE notifications SET is_read=1 WHERE user_id=?`, [req.admin.id]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed.' });
  }
};
