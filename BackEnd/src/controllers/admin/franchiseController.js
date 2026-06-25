const { v4: uuidv4 } = require('uuid');
const db = require('../../config/db');

const VALID_STATUSES = ['new', 'contacted', 'interested', 'application_sent', 'approved', 'rejected', 'on_hold'];

/* ── Audit helper ────────────────────────────────────────────── */
async function logAudit(userId, action, entityId, oldValues, newValues, req) {
  try {
    await db.execute(
      `INSERT INTO audit_logs (id,user_id,action,entity_type,entity_id,old_values,new_values,ip_address,user_agent)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        uuidv4(), userId || null, action, 'franchise_enquiry', entityId,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        req.ip || null, req.get('user-agent') || null,
      ]
    );
  } catch (e) {
    console.error('Audit log failed:', e.message);
  }
}

/* ── LIST ────────────────────────────────────────────────────── */
exports.list = async (req, res) => {
  try {
    const { status, search, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const lim = Math.max(1, parseInt(limit) || 20);
    const off = Math.max(0, parseInt(page) - 1) * lim;

    const where  = [];
    const params = [];

    if (status && status !== 'all') {
      where.push('fe.status = ?');
      params.push(status);
    }
    if (search) {
      where.push('(fe.name LIKE ? OR fe.email LIKE ? OR fe.phone LIKE ? OR fe.city LIKE ?)');
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }
    if (dateFrom) {
      where.push('DATE(fe.submitted_at) >= ?');
      params.push(dateFrom);
    }
    if (dateTo) {
      where.push('DATE(fe.submitted_at) <= ?');
      params.push(dateTo);
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ n: total }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM franchise_enquiries fe ${whereClause}`, params
    );
    const [rows] = await db.execute(
      `SELECT fe.*,
              CONCAT(u.first_name, ' ', u.last_name) AS assigned_name
       FROM franchise_enquiries fe
       LEFT JOIN users u ON u.id = fe.assigned_to
       ${whereClause}
       ORDER BY fe.submitted_at DESC
       LIMIT ${lim} OFFSET ${off}`,
      params
    );

    // Per-status counts
    const statusList = VALID_STATUSES;
    const countResults = await Promise.all(
      statusList.map(s => db.execute(`SELECT COUNT(*) AS n FROM franchise_enquiries WHERE status = ?`, [s]))
    );
    const [[{ n: countAll }]] = await db.execute(`SELECT COUNT(*) AS n FROM franchise_enquiries`);
    const counts = { all: countAll };
    statusList.forEach((s, i) => { counts[s] = countResults[i][0][0].n; });

    res.json({
      success: true,
      data:    rows,
      total,
      page:    parseInt(page),
      pages:   Math.ceil(total / lim) || 1,
      counts,
    });
  } catch (e) {
    console.error('franchise.list error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load franchise enquiries' });
  }
};

/* ── GET ONE ─────────────────────────────────────────────────── */
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT fe.*,
              CONCAT(u.first_name, ' ', u.last_name) AS assigned_name
       FROM franchise_enquiries fe
       LEFT JOIN users u ON u.id = fe.assigned_to
       WHERE fe.id = ?`,
      [req.params.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ success: false, message: 'Enquiry not found' });

    if (row.status === 'new') {
      await db.execute(`UPDATE franchise_enquiries SET status = 'contacted' WHERE id = ?`, [row.id]);
      await logAudit(req.admin?.id, 'franchise.viewed', row.id, { status: 'new' }, { status: 'contacted' }, req);
      row.status = 'contacted';
    }

    res.json({ success: true, data: row });
  } catch (e) {
    console.error('franchise.getOne error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load enquiry' });
  }
};

/* ── SET STATUS ──────────────────────────────────────────────── */
exports.setStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status' });

    const [rows] = await db.execute(`SELECT * FROM franchise_enquiries WHERE id = ?`, [req.params.id]);
    const item = rows[0];
    if (!item) return res.status(404).json({ success: false, message: 'Enquiry not found' });

    const oldStatus = item.status;
    await db.execute(`UPDATE franchise_enquiries SET status = ? WHERE id = ?`, [status, item.id]);
    await logAudit(req.admin?.id, 'franchise.status_changed', item.id,
      { status: oldStatus }, { status }, req);

    const [updated] = await db.execute(`SELECT * FROM franchise_enquiries WHERE id = ?`, [item.id]);
    res.json({ success: true, data: updated[0] });
  } catch (e) {
    console.error('franchise.setStatus error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update status' });
  }
};

/* ── UPDATE NOTES ────────────────────────────────────────────── */
exports.updateNotes = async (req, res) => {
  try {
    const { notes } = req.body;
    const [rows] = await db.execute(`SELECT id FROM franchise_enquiries WHERE id = ?`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Enquiry not found' });

    await db.execute(`UPDATE franchise_enquiries SET internal_notes = ? WHERE id = ?`,
      [notes || null, req.params.id]);
    await logAudit(req.admin?.id, 'franchise.notes_updated', req.params.id, null, null, req);

    const [updated] = await db.execute(`SELECT * FROM franchise_enquiries WHERE id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (e) {
    console.error('franchise.updateNotes error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to save notes' });
  }
};

/* ── DELETE ──────────────────────────────────────────────────── */
exports.deleteEnquiry = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, name FROM franchise_enquiries WHERE id = ?`, [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Enquiry not found' });

    await logAudit(req.admin?.id, 'franchise.deleted', req.params.id, { name: rows[0].name }, null, req);
    await db.execute(`DELETE FROM franchise_enquiries WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Enquiry deleted' });
  } catch (e) {
    console.error('franchise.deleteEnquiry error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to delete enquiry' });
  }
};

/* ── BADGE COUNT ─────────────────────────────────────────────── */
exports.badgeCount = async (_req, res) => {
  try {
    const [[{ n }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM franchise_enquiries WHERE status = 'new'`
    );
    res.json({ success: true, count: n });
  } catch (e) {
    console.error('franchise.badgeCount error:', e.message);
    res.json({ success: true, count: 0 });
  }
};
