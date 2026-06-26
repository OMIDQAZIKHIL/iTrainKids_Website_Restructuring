const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs   = require('fs');
const db = require('../../config/db');

function slugify(t) {
  return t.toLowerCase().replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-+|-+$/g,'') + '-' + Date.now();
}

function parseGallery(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return raw.split(',').map(s => s.trim()).filter(Boolean); }
  }
  return [];
}

async function getGallery(eventId) {
  const [rows] = await db.execute(
    `SELECT image_url FROM event_gallery_images WHERE event_id=? ORDER BY sort_order`,
    [eventId]
  );
  return rows.map(r => r.image_url);
}

async function getAttachments(eventId) {
  const [rows] = await db.execute(
    `SELECT * FROM event_attachments WHERE event_id=? ORDER BY created_at`,
    [eventId]
  );
  return rows;
}

function toDateString(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().split('T')[0];
  if (typeof val === 'string') return val.slice(0, 10); // 'YYYY-MM-DD...' → 'YYYY-MM-DD'
  return String(val);
}

async function rowToEvent(row) {
  if (!row) return null;
  return {
    ...row,
    banner:           row.banner_url,
    date:             toDateString(row.event_date),   // always 'YYYY-MM-DD' string
    venue:            row.venue_name,
    time:             row.start_time,
    endTime:          row.end_time,
    registrationLink: row.registration_link,
    gallery:          await getGallery(row.id),
    attachments:      await getAttachments(row.id),
    featured:         !!row.is_featured,
    capacity:         row.capacity || 0,
    registered:       row.registered_count || 0,
  };
}

/* ── Public ───────────────────────────────────────────────────── */
exports.listPublic = async (req, res) => {
  try {
    const { search, limit = 50 } = req.query;
    const lim = parseInt(limit) || 50;
    let sql = `SELECT * FROM events WHERE status='published' AND deleted_at IS NULL`;
    const params = [];
    if (search) { sql += ` AND (title LIKE ? OR venue_name LIKE ?)`; const q = `%${search}%`; params.push(q, q); }
    sql += ` ORDER BY is_featured DESC, event_date ASC LIMIT ${lim}`;
    const [rawRows] = await db.execute(sql, params);
    const rows = await Promise.all(rawRows.map(rowToEvent));
    res.json({ success: true, data: rows, total: rows.length });
  } catch (e) {
    console.error('events.listPublic error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load events' });
  }
};

exports.getOnePublic = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT * FROM events WHERE id=? AND status='published' AND deleted_at IS NULL`,
      [req.params.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ success: false, message: 'Event not found' });
    res.json({ success: true, data: await rowToEvent(row) });
  } catch (e) {
    console.error('events.getOnePublic error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to load event' });
  }
};

/* ── Admin ────────────────────────────────────────────────────── */
exports.list = async (req, res) => {
  const { status, search, page=1, limit=20 } = req.query;
  const lim = parseInt(limit) || 20;
  const off = Math.max(0, parseInt(page) - 1) * lim;
  let sql = `SELECT * FROM events WHERE deleted_at IS NULL`;
  const whereParams = [];
  if (status && status!=='all') { sql+=` AND status=?`; whereParams.push(status); }
  if (search) { sql+=` AND (title LIKE ? OR venue_name LIKE ?)`; const q=`%${search}%`; whereParams.push(q,q); }

  const [[{ n: total }]] = await db.execute(
    `SELECT COUNT(*) AS n FROM events WHERE deleted_at IS NULL${status&&status!=='all'?' AND status=?':''}${search?' AND (title LIKE ? OR venue_name LIKE ?)':''}`,
    whereParams
  );
  sql += ` ORDER BY created_at DESC LIMIT ${lim} OFFSET ${off}`;
  const [rawRows] = await db.execute(sql, whereParams);
  const rows = await Promise.all(rawRows.map(rowToEvent));
  res.json({ success:true, data:rows, total });
};

exports.getOne = async (req, res) => {
  const [rows] = await db.execute(
    `SELECT * FROM events WHERE id=? AND deleted_at IS NULL`,
    [req.params.id]
  );
  const row = rows[0];
  if (!row) return res.status(404).json({ success:false, message:'Event not found' });
  res.json({ success:true, data:await rowToEvent(row) });
};

exports.create = async (req, res) => {
  const { title, description, date, time, endTime, venue, registrationLink, status, featured, capacity, banner: bodyBanner, gallery: bodyGallery } = req.body;
  if (!title||!date) return res.status(400).json({ success:false, message:'Title and date are required' });
  const bannerUrl  = req.file ? `/uploads/images/${req.file.filename}` : (bodyBanner||null);
  const isStaff    = req.admin?.role === 'admin';
  const finalStatus = isStaff ? 'draft' : (status || 'draft');
  const id = uuidv4();
  await db.execute(
    `INSERT INTO events (id,slug,title,description,event_date,start_time,end_time,venue_name,registration_link,banner_url,status,approval_status,is_featured,capacity,registered_count,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,'draft',?,?,0,?)`,
    [id, slugify(title), title, description||'', date, time||'', endTime||'', venue||'', registrationLink||'', bannerUrl, finalStatus, featured==='true'||featured===true?1:0, parseInt(capacity)||0, req.admin?.id||null]
  );
  for (const [i, url] of parseGallery(bodyGallery).entries()) {
    await db.execute(`INSERT INTO event_gallery_images (event_id,image_url,sort_order) VALUES (?,?,?)`, [id, url, i]);
  }
  const [rows] = await db.execute(`SELECT * FROM events WHERE id=?`, [id]);
  res.status(201).json({ success:true, data:await rowToEvent(rows[0]) });
};

exports.update = async (req, res) => {
  const [evRows] = await db.execute(`SELECT * FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });

  const { title, description, date, time, endTime, venue, registrationLink, status, featured, capacity, banner: bodyBanner, gallery: bodyGallery } = req.body;
  const isStaff    = req.admin?.role === 'admin';
  const finalStatus = isStaff && status === 'published' ? 'draft' : (status ?? ev.status);
  const bannerUrl  = req.file ? `/uploads/images/${req.file.filename}` : (bodyBanner!==undefined ? (bodyBanner||null) : ev.banner_url);
  await db.execute(
    `UPDATE events SET title=?,description=?,event_date=?,start_time=?,end_time=?,venue_name=?,registration_link=?,banner_url=?,status=?,is_featured=?,capacity=?,updated_at=NOW() WHERE id=?`,
    [title??ev.title, description??ev.description, date??ev.event_date, time??ev.start_time, endTime??ev.end_time, venue??ev.venue_name, registrationLink??ev.registration_link, bannerUrl, finalStatus, featured!==undefined?(featured==='true'||featured===true?1:0):ev.is_featured, capacity!==undefined?parseInt(capacity):ev.capacity, ev.id]
  );
  if (bodyGallery !== undefined) {
    await db.execute(`DELETE FROM event_gallery_images WHERE event_id=?`, [ev.id]);
    for (const [i, url] of parseGallery(bodyGallery).entries()) {
      await db.execute(`INSERT INTO event_gallery_images (event_id,image_url,sort_order) VALUES (?,?,?)`, [ev.id, url, i]);
    }
  }
  const [rows] = await db.execute(`SELECT * FROM events WHERE id=?`, [ev.id]);
  res.json({ success:true, data:await rowToEvent(rows[0]) });
};

exports.addGallery = async (req, res) => {
  const [evRows] = await db.execute(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });

  const fileUrls = (req.files||[]).map(f => `/uploads/images/${f.filename}`);
  const bodyUrls = parseGallery(req.body.urls);
  const [[{ n: existing }]] = await db.execute(`SELECT COUNT(*) AS n FROM event_gallery_images WHERE event_id=?`, [ev.id]);
  const newUrls = [...fileUrls, ...bodyUrls].filter(Boolean).slice(0, 20 - Number(existing));
  for (const [i, url] of newUrls.entries()) {
    await db.execute(`INSERT INTO event_gallery_images (event_id,image_url,sort_order) VALUES (?,?,?)`, [ev.id, url, existing + i]);
  }
  await db.execute(`UPDATE events SET updated_at=NOW() WHERE id=?`, [ev.id]);
  const [rows] = await db.execute(`SELECT * FROM events WHERE id=?`, [ev.id]);
  res.json({ success:true, data:await rowToEvent(rows[0]) });
};

exports.removeGalleryImage = async (req, res) => {
  const [evRows] = await db.execute(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  await db.execute(`DELETE FROM event_gallery_images WHERE event_id=? AND image_url=?`, [ev.id, req.body.imageUrl]);
  await db.execute(`UPDATE events SET updated_at=NOW() WHERE id=?`, [ev.id]);
  const [rows] = await db.execute(`SELECT * FROM events WHERE id=?`, [ev.id]);
  res.json({ success:true, data:await rowToEvent(rows[0]) });
};

exports.setStatus = async (req, res) => {
  const { status } = req.body;
  if (!['published','draft','unpublished','cancelled','archived'].includes(status))
    return res.status(400).json({ success:false, message:'Invalid status' });
  if (req.admin?.role === 'admin' && status === 'published')
    return res.status(403).json({ success:false, message:'Staff cannot publish directly. Submit for approval instead.' });
  const [evRows] = await db.execute(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  await db.execute(`UPDATE events SET status=?, updated_at=NOW() WHERE id=?`, [status, ev.id]);
  const [rows] = await db.execute(`SELECT * FROM events WHERE id=?`, [ev.id]);
  res.json({ success:true, data:await rowToEvent(rows[0]) });
};

exports.submitForApproval = async (req, res) => {
  const { createSubmission, notifySuperAdmins, logAudit } = require('../../utils/workflow');
  try {
    const [evRows] = await db.execute(`SELECT * FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
    const ev = evRows[0];
    if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
    if (ev.approval_status === 'approved')
      return res.status(400).json({ success:false, message:'This event is already approved and published.' });
    if (ev.approval_status === 'pending')
      return res.status(400).json({ success:false, message:'This event is already pending review.' });

    await db.execute(
      `UPDATE events SET approval_status='pending', submitted_by=?, submitted_at=NOW(), updated_at=NOW() WHERE id=?`,
      [req.admin.id, ev.id]
    );
    const submissionId = await createSubmission({
      module: 'events', contentId: ev.id,
      contentTitle: ev.title, submittedBy: req.admin.id,
    });
    await notifySuperAdmins({
      type: 'submission_pending',
      title: 'New Event Awaiting Approval',
      message: `${req.admin.name} submitted "${ev.title}" for review.`,
      module: 'events', contentId: ev.id, submissionId,
    });
    await logAudit({ userId: req.admin.id, action: 'content.submitted', entityType: 'events', entityId: ev.id,
      newValues: { approval_status: 'pending', title: ev.title }, ipAddress: req.ip });

    const [rows] = await db.execute(`SELECT * FROM events WHERE id=?`, [ev.id]);
    res.json({ success:true, data:await rowToEvent(rows[0]), message:'Event submitted for approval.' });
  } catch (e) {
    console.error('submitForApproval events:', e.message);
    res.status(500).json({ success:false, message:'Failed to submit for approval.' });
  }
};

exports.deleteEvent = async (req, res) => {
  const [evRows] = await db.execute(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  await db.execute(`UPDATE events SET deleted_at=NOW() WHERE id=?`, [ev.id]);
  res.json({ success:true, message:'Event deleted' });
};

/* ── Attachments ─────────────────────────────────────────────── */
exports.uploadAttachment = async (req, res) => {
  const [evRows] = await db.execute(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  if (!req.file) return res.status(400).json({ success:false, message:'No file uploaded' });

  const { MIME_TO_FOLDER } = require('../../middleware/upload');
  const subdir  = MIME_TO_FOLDER[req.file.mimetype] || 'documents';
  const fileUrl = `/uploads/${subdir}/${req.file.filename}`;
  const fileType = req.file.mimetype.startsWith('image/') ? 'image'
                 : req.file.mimetype.startsWith('video/') ? 'video'
                 : req.file.mimetype === 'application/pdf' ? 'pdf'
                 : 'document';

  const id = uuidv4();
  await db.execute(
    `INSERT INTO event_attachments (id,event_id,file_name,original_name,file_url,file_type,mime_type,file_size_bytes,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)`,
    [id, ev.id, req.file.filename, req.file.originalname, fileUrl, fileType, req.file.mimetype, req.file.size, req.admin?.id||null]
  );
  await db.execute(`UPDATE events SET updated_at=NOW() WHERE id=?`, [ev.id]);
  const [rows] = await db.execute(`SELECT * FROM event_attachments WHERE id=?`, [id]);
  res.status(201).json({ success:true, data: rows[0] });
};

exports.listAttachments = async (req, res) => {
  const [evRows] = await db.execute(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  const [rows] = await db.execute(`SELECT * FROM event_attachments WHERE event_id=? ORDER BY created_at`, [ev.id]);
  res.json({ success:true, data: rows });
};

exports.deleteAttachment = async (req, res) => {
  const [evRows] = await db.execute(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const ev = evRows[0];
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });

  const [attRows] = await db.execute(
    `SELECT * FROM event_attachments WHERE id=? AND event_id=?`,
    [req.params.attachId, ev.id]
  );
  const att = attRows[0];
  if (!att) return res.status(404).json({ success:false, message:'Attachment not found' });

  const { UPLOAD_DIR, MIME_TO_FOLDER } = require('../../middleware/upload');
  const subdir   = MIME_TO_FOLDER[att.mime_type] || 'documents';
  const filePath = path.join(UPLOAD_DIR, subdir, att.file_name);
  try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch { /* ignore */ }

  await db.execute(`DELETE FROM event_attachments WHERE id=?`, [att.id]);
  await db.execute(`UPDATE events SET updated_at=NOW() WHERE id=?`, [ev.id]);
  res.json({ success:true, message:'Attachment deleted' });
};
