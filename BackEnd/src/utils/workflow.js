const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

/* Create or update a content_submissions record */
async function createSubmission({ module, contentId, contentTitle, submittedBy }) {
  const id = uuidv4();
  await db.execute(
    `INSERT INTO content_submissions
       (id, module, content_id, content_title, submitted_by, status, submitted_at)
     VALUES (?,?,?,?,?,'pending', NOW())
     ON DUPLICATE KEY UPDATE
       content_title  = VALUES(content_title),
       status         = 'pending',
       submitted_at   = NOW(),
       reviewed_by    = NULL,
       reviewed_at    = NULL,
       rejection_reason = NULL,
       updated_at     = NOW()`,
    [id, module, contentId, contentTitle, submittedBy]
  );
  // Return the actual id (might be pre-existing)
  const [[row]] = await db.execute(
    `SELECT id FROM content_submissions WHERE module=? AND content_id=?`,
    [module, contentId]
  );
  return row?.id || id;
}

/* Notify all super_admin users */
async function notifySuperAdmins({ type, title, message, module, contentId, submissionId }) {
  const [admins] = await db.execute(
    `SELECT u.id FROM users u
     JOIN user_roles ur ON ur.user_id = u.id
     JOIN roles r       ON r.id = ur.role_id
     WHERE r.name = 'super_admin' AND u.deleted_at IS NULL`
  );
  for (const a of admins) {
    await db.execute(
      `INSERT INTO notifications (id,user_id,type,title,message,module,content_id,submission_id)
       VALUES (?,?,?,?,?,?,?,?)`,
      [uuidv4(), a.id, type, title, message || '', module || null, contentId || null, submissionId || null]
    ).catch(() => {});
  }
}

/* Notify a specific user */
async function notifyUser({ userId, type, title, message, module, contentId, submissionId }) {
  await db.execute(
    `INSERT INTO notifications (id,user_id,type,title,message,module,content_id,submission_id)
     VALUES (?,?,?,?,?,?,?,?)`,
    [uuidv4(), userId, type, title, message || '', module || null, contentId || null, submissionId || null]
  ).catch(() => {});
}

/* Append to audit_logs */
async function logAudit({ userId, action, entityType, entityId, newValues, ipAddress }) {
  await db.execute(
    `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, new_values, ip_address)
     VALUES (?,?,?,?,?,?,?)`,
    [uuidv4(), userId || null, action, entityType || null, entityId || null, JSON.stringify(newValues || {}), ipAddress || null]
  ).catch(() => {});
}

module.exports = { createSubmission, notifySuperAdmins, notifyUser, logAudit };
