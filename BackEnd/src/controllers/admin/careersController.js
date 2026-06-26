const { v4: uuidv4 } = require('uuid');
const db = require('../../config/db');

const VALID_STATUSES = ['new', 'reviewing', 'interviewed', 'offered', 'hired', 'rejected', 'on_hold'];

async function logAudit(userId, action, entityId, oldValues, newValues, req) {
  try {
    await db.execute(
      `INSERT INTO audit_logs (id,user_id,action,entity_type,entity_id,old_values,new_values,ip_address,user_agent)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        uuidv4(), userId || null, action, 'career_application', entityId,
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

    if (status && status !== 'all') { where.push('status = ?'); params.push(status); }
    if (search) {
      where.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR position LIKE ?)');
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }
    if (dateFrom) { where.push('DATE(submitted_at) >= ?'); params.push(dateFrom); }
    if (dateTo)   { where.push('DATE(submitted_at) <= ?'); params.push(dateTo);   }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ n: total }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM career_applications ${whereClause}`, params
    );
    const [rows] = await db.execute(
      `SELECT * FROM career_applications ${whereClause}
       ORDER BY submitted_at DESC
       LIMIT ${lim} OFFSET ${off}`,
      params
    );

    const countResults = await Promise.all(
      VALID_STATUSES.map(s => db.execute(`SELECT COUNT(*) AS n FROM career_applications WHERE status = ?`, [s]))
    );
    const [[{ n: countAll }]] = await db.execute(`SELECT COUNT(*) AS n FROM career_applications`);
    const counts = { all: countAll };
    VALID_STATUSES.forEach((s, i) => { counts[s] = countResults[i][0][0].n; });

    res.json({ success: true, data: rows, total, page: parseInt(page), pages: Math.ceil(total / lim) || 1, counts });
  } catch (e) {
    console.error('careers.list error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load career applications' });
  }
};

/* ── GET ONE ─────────────────────────────────────────────────── */
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT * FROM career_applications WHERE id = ?`, [req.params.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ success: false, message: 'Application not found' });

    if (row.status === 'new') {
      await db.execute(`UPDATE career_applications SET status = 'reviewing' WHERE id = ?`, [row.id]);
      await logAudit(req.admin?.id, 'career.viewed', row.id, { status: 'new' }, { status: 'reviewing' }, req);
      row.status = 'reviewing';
    }

    res.json({ success: true, data: row });
  } catch (e) {
    console.error('careers.getOne error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load application' });
  }
};

/* ── SET STATUS ──────────────────────────────────────────────── */
exports.setStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status' });

    const [rows] = await db.execute(`SELECT * FROM career_applications WHERE id = ?`, [req.params.id]);
    const item = rows[0];
    if (!item) return res.status(404).json({ success: false, message: 'Application not found' });

    await db.execute(`UPDATE career_applications SET status = ? WHERE id = ?`, [status, item.id]);
    await logAudit(req.admin?.id, 'career.status_changed', item.id, { status: item.status }, { status }, req);

    const [updated] = await db.execute(`SELECT * FROM career_applications WHERE id = ?`, [item.id]);
    res.json({ success: true, data: updated[0] });
  } catch (e) {
    console.error('careers.setStatus error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update status' });
  }
};

/* ── UPDATE NOTES ────────────────────────────────────────────── */
exports.updateNotes = async (req, res) => {
  try {
    const { notes } = req.body;
    const [rows] = await db.execute(`SELECT id FROM career_applications WHERE id = ?`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Application not found' });

    await db.execute(`UPDATE career_applications SET internal_notes = ? WHERE id = ?`,
      [notes || null, req.params.id]);
    await logAudit(req.admin?.id, 'career.notes_updated', req.params.id, null, null, req);

    const [updated] = await db.execute(`SELECT * FROM career_applications WHERE id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (e) {
    console.error('careers.updateNotes error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to save notes' });
  }
};

/* ── DELETE ──────────────────────────────────────────────────── */
exports.deleteApplication = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, name FROM career_applications WHERE id = ?`, [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Application not found' });

    await logAudit(req.admin?.id, 'career.deleted', req.params.id, { name: rows[0].name }, null, req);
    await db.execute(`DELETE FROM career_applications WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Application deleted' });
  } catch (e) {
    console.error('careers.deleteApplication error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to delete application' });
  }
};

/* ── BADGE COUNT ─────────────────────────────────────────────── */
exports.badgeCount = async (_req, res) => {
  try {
    const [[{ n }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM career_applications WHERE status = 'new'`
    );
    res.json({ success: true, count: n });
  } catch (e) {
    console.error('careers.badgeCount error:', e.message);
    res.json({ success: true, count: 0 });
  }
};
