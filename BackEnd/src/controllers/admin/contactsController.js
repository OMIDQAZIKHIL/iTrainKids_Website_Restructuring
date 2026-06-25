const { v4: uuidv4 } = require('uuid');
const db = require('../../config/db');
const { sendContactReply } = require('../../utils/emailService');

const VALID_STATUSES = ['new', 'read', 'responded', 'spam', 'converted'];

/* ── Audit helper ────────────────────────────────────────────── */
async function logAudit(userId, action, entityId, oldValues, newValues, req) {
  try {
    await db.execute(
      `INSERT INTO audit_logs (id,user_id,action,entity_type,entity_id,old_values,new_values,ip_address,user_agent)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        uuidv4(), userId || null, action, 'contact_submission', entityId,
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
    const { status, search, source, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const lim = Math.max(1, parseInt(limit)  || 20);
    const off = Math.max(0, parseInt(page) - 1) * lim;

    const where  = [];
    const params = [];

    if (status && status !== 'all') {
      where.push('cs.status = ?');
      params.push(status);
    }
    if (search) {
      where.push('(cs.name LIKE ? OR cs.email LIKE ? OR cs.message LIKE ? OR cs.phone LIKE ?)');
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }
    if (source && source !== 'all') {
      where.push('cs.source_page = ?');
      params.push(source);
    }
    if (dateFrom) {
      where.push('DATE(cs.submitted_at) >= ?');
      params.push(dateFrom);
    }
    if (dateTo) {
      where.push('DATE(cs.submitted_at) <= ?');
      params.push(dateTo);
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ n: total }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM contact_submissions cs ${whereClause}`, params
    );
    const [rows] = await db.execute(
      `SELECT cs.*,
              CONCAT(u.first_name, ' ', u.last_name) AS assigned_name
       FROM contact_submissions cs
       LEFT JOIN users u ON u.id = cs.assigned_to
       ${whereClause}
       ORDER BY cs.submitted_at DESC
       LIMIT ${lim} OFFSET ${off}`,
      params
    );

    // Per-status counts for tab badges
    const statusList = ['new', 'read', 'responded', 'spam', 'converted'];
    const countResults = await Promise.all(
      statusList.map(s => db.execute(`SELECT COUNT(*) AS n FROM contact_submissions WHERE status = ?`, [s]))
    );
    const [[{ n: countAll }]] = await db.execute(`SELECT COUNT(*) AS n FROM contact_submissions`);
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
    console.error('contacts.list error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load contacts' });
  }
};

/* ── GET ONE ─────────────────────────────────────────────────── */
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT cs.*,
              CONCAT(u.first_name, ' ', u.last_name) AS assigned_name
       FROM contact_submissions cs
       LEFT JOIN users u ON u.id = cs.assigned_to
       WHERE cs.id = ?`,
      [req.params.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ success: false, message: 'Contact not found' });

    // Auto-mark as read when an admin views a new submission
    if (row.status === 'new') {
      await db.execute(`UPDATE contact_submissions SET status = 'read' WHERE id = ?`, [row.id]);
      await logAudit(req.admin?.id, 'contact.viewed', row.id, { status: 'new' }, { status: 'read' }, req);
      row.status = 'read';
    }

    res.json({ success: true, data: row });
  } catch (e) {
    console.error('contacts.getOne error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load contact' });
  }
};

/* ── SET STATUS ──────────────────────────────────────────────── */
exports.setStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status' });

    const [rows] = await db.execute(`SELECT * FROM contact_submissions WHERE id = ?`, [req.params.id]);
    const contact = rows[0];
    if (!contact) return res.status(404).json({ success: false, message: 'Contact not found' });

    const oldStatus = contact.status;
    await db.execute(`UPDATE contact_submissions SET status = ? WHERE id = ?`, [status, contact.id]);
    await logAudit(req.admin?.id, 'contact.status_changed', contact.id,
      { status: oldStatus }, { status }, req);

    const [updated] = await db.execute(`SELECT * FROM contact_submissions WHERE id = ?`, [contact.id]);
    res.json({ success: true, data: updated[0] });
  } catch (e) {
    console.error('contacts.setStatus error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to update status' });
  }
};

/* ── REPLY ───────────────────────────────────────────────────── */
exports.reply = async (req, res) => {
  try {
    const { replyMessage, subject } = req.body;
    if (!replyMessage?.trim())
      return res.status(400).json({ success: false, message: 'Reply message is required' });

    const [rows] = await db.execute(`SELECT * FROM contact_submissions WHERE id = ?`, [req.params.id]);
    const contact = rows[0];
    if (!contact) return res.status(404).json({ success: false, message: 'Contact not found' });

    const adminName  = req.admin?.name || 'Admin';
    const timestamp  = new Date().toLocaleString('en-GB');
    const noteEntry  = `[Reply sent ${timestamp} by ${adminName}]\n${replyMessage}`;
    const mergedNotes = contact.internal_notes
      ? `${contact.internal_notes}\n\n---\n${noteEntry}`
      : noteEntry;

    // Update status, notes, and responded fields (columns may not exist on older installs —
    // the SET uses individual column names so MySQL will error only on the missing ones)
    try {
      await db.execute(
        `UPDATE contact_submissions
         SET status = 'responded', internal_notes = ?, responded_by = ?, responded_at = NOW()
         WHERE id = ?`,
        [mergedNotes, req.admin?.id || null, contact.id]
      );
    } catch (colErr) {
      // Fallback: columns responded_by / responded_at may be missing on an older schema
      console.warn('contacts.reply: responded_by/responded_at columns missing, updating without them:', colErr.message);
      await db.execute(
        `UPDATE contact_submissions SET status = 'responded', internal_notes = ? WHERE id = ?`,
        [mergedNotes, contact.id]
      );
    }

    sendContactReply({
      to:      contact.email,
      name:    contact.name,
      subject: subject || `Re: Your Enquiry to iTrainKids`,
      message: replyMessage,
    }).catch(e => console.error('❌ Contact reply email failed:', e.message));

    await logAudit(req.admin?.id, 'contact.replied', contact.id,
      null, { replied_at: new Date().toISOString() }, req);

    const [updated] = await db.execute(`SELECT * FROM contact_submissions WHERE id = ?`, [contact.id]);
    res.json({ success: true, data: updated[0], message: 'Reply sent successfully' });
  } catch (e) {
    console.error('contacts.reply error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to send reply' });
  }
};

/* ── UPDATE NOTES ────────────────────────────────────────────── */
exports.updateNotes = async (req, res) => {
  try {
    const { notes } = req.body;
    const [rows] = await db.execute(`SELECT id FROM contact_submissions WHERE id = ?`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Contact not found' });

    await db.execute(`UPDATE contact_submissions SET internal_notes = ? WHERE id = ?`,
      [notes || null, req.params.id]);
    await logAudit(req.admin?.id, 'contact.notes_updated', req.params.id, null, null, req);

    const [updated] = await db.execute(`SELECT * FROM contact_submissions WHERE id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (e) {
    console.error('contacts.updateNotes error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to save notes' });
  }
};

/* ── DELETE ──────────────────────────────────────────────────── */
exports.deleteContact = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, name FROM contact_submissions WHERE id = ?`, [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Contact not found' });

    await logAudit(req.admin?.id, 'contact.deleted', req.params.id, { name: rows[0].name }, null, req);
    await db.execute(`DELETE FROM contact_submissions WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Contact deleted' });
  } catch (e) {
    console.error('contacts.deleteContact error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to delete contact' });
  }
};

/* ── BADGE COUNT (new/unread) ────────────────────────────────── */
exports.badgeCount = async (_req, res) => {
  try {
    const [[{ n }]] = await db.execute(
      `SELECT COUNT(*) AS n FROM contact_submissions WHERE status = 'new'`
    );
    res.json({ success: true, count: n });
  } catch (e) {
    console.error('contacts.badgeCount error:', e.message);
    res.json({ success: true, count: 0 }); // non-critical — degrade silently
  }
};
