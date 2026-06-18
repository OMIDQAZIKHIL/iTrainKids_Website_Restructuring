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
    try { return JSON.parse(raw); } catch { return raw.split(',').map(s=>s.trim()).filter(Boolean); }
  }
  return [];
}

function getGallery(eventId) {
  return db.prepare(`SELECT image_url FROM event_gallery_images WHERE event_id=? ORDER BY sort_order`).all(eventId).map(r=>r.image_url);
}

function getAttachments(eventId) {
  return db.prepare(`SELECT * FROM event_attachments WHERE event_id=? ORDER BY created_at`).all(eventId);
}

function rowToEvent(row) {
  if (!row) return null;
  return {
    ...row,
    // camelCase aliases for frontend compatibility
    banner:           row.banner_url,
    date:             row.event_date,
    venue:            row.venue_name,
    time:             row.start_time,
    endTime:          row.end_time,
    registrationLink: row.registration_link,
    gallery:          getGallery(row.id),
    attachments:      getAttachments(row.id),
    featured:         !!row.is_featured,
    capacity:         row.capacity || 0,
    registered:       row.registered_count || 0,
  };
}

/* ── Public ───────────────────────────────────────────────────── */
exports.listPublic = (req, res) => {
  const { search, limit=50 } = req.query;
  let sql  = `SELECT * FROM events WHERE status='published' AND deleted_at IS NULL`;
  const params = [];
  if (search) { sql += ` AND (title LIKE ? OR venue_name LIKE ?)`; const q=`%${search}%`; params.push(q,q); }
  sql += ` ORDER BY event_date ASC LIMIT ?`;
  params.push(Number(limit));
  const rows = db.prepare(sql).all(...params).map(rowToEvent);
  res.json({ success:true, data:rows, total:rows.length });
};

exports.getOnePublic = (req, res) => {
  const row = db.prepare(`SELECT * FROM events WHERE id=? AND status='published' AND deleted_at IS NULL`).get(req.params.id);
  if (!row) return res.status(404).json({ success:false, message:'Event not found' });
  res.json({ success:true, data:rowToEvent(row) });
};

/* ── Admin ────────────────────────────────────────────────────── */
exports.list = (req, res) => {
  const { status, search, page=1, limit=20 } = req.query;
  let sql = `SELECT * FROM events WHERE deleted_at IS NULL`;
  const params = [];
  if (status && status!=='all') { sql+=` AND status=?`; params.push(status); }
  if (search) { sql+=` AND (title LIKE ? OR venue_name LIKE ?)`; const q=`%${search}%`; params.push(q,q); }
  const total  = db.prepare(`SELECT COUNT(*) AS n FROM events WHERE deleted_at IS NULL${status&&status!=='all'?' AND status=?':''}${search?' AND (title LIKE ? OR venue_name LIKE ?)':''}`).get(...params).n;
  sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), (Number(page)-1)*Number(limit));
  const rows = db.prepare(sql).all(...params).map(rowToEvent);
  res.json({ success:true, data:rows, total });
};

exports.getOne = (req, res) => {
  const row = db.prepare(`SELECT * FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!row) return res.status(404).json({ success:false, message:'Event not found' });
  res.json({ success:true, data:rowToEvent(row) });
};

exports.create = (req, res) => {
  const { title, description, date, time, endTime, venue, registrationLink, status, featured, capacity, banner: bodyBanner, gallery: bodyGallery } = req.body;
  if (!title||!date) return res.status(400).json({ success:false, message:'Title and date are required' });
  const bannerUrl = req.file ? `/uploads/images/${req.file.filename}` : (bodyBanner||null);
  const id = uuidv4();
  db.prepare(`INSERT INTO events (id,slug,title,description,event_date,start_time,end_time,venue_name,registration_link,banner_url,status,is_featured,capacity,registered_count,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,?)`)
    .run(id, slugify(title), title, description||'', date, time||'', endTime||'', venue||'', registrationLink||'', bannerUrl, status||'draft', featured==='true'||featured===true?1:0, parseInt(capacity)||0, req.admin?.id||null);
  parseGallery(bodyGallery).forEach((url,i)=>db.prepare(`INSERT INTO event_gallery_images (event_id,image_url,sort_order) VALUES (?,?,?)`).run(id,url,i));
  res.status(201).json({ success:true, data:rowToEvent(db.prepare(`SELECT * FROM events WHERE id=?`).get(id)) });
};

exports.update = (req, res) => {
  const ev = db.prepare(`SELECT * FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  const { title, description, date, time, endTime, venue, registrationLink, status, featured, capacity, banner: bodyBanner, gallery: bodyGallery } = req.body;
  const bannerUrl = req.file ? `/uploads/images/${req.file.filename}` : (bodyBanner!==undefined ? (bodyBanner||null) : ev.banner_url);
  db.prepare(`UPDATE events SET title=?,description=?,event_date=?,start_time=?,end_time=?,venue_name=?,registration_link=?,banner_url=?,status=?,is_featured=?,capacity=?,updated_at=datetime('now') WHERE id=?`)
    .run(title??ev.title, description??ev.description, date??ev.event_date, time??ev.start_time, endTime??ev.end_time, venue??ev.venue_name, registrationLink??ev.registration_link, bannerUrl, status??ev.status, featured!==undefined?(featured==='true'||featured===true?1:0):ev.is_featured, capacity!==undefined?parseInt(capacity):ev.capacity, ev.id);
  if (bodyGallery!==undefined) {
    db.prepare(`DELETE FROM event_gallery_images WHERE event_id=?`).run(ev.id);
    parseGallery(bodyGallery).forEach((url,i)=>db.prepare(`INSERT INTO event_gallery_images (event_id,image_url,sort_order) VALUES (?,?,?)`).run(ev.id,url,i));
  }
  res.json({ success:true, data:rowToEvent(db.prepare(`SELECT * FROM events WHERE id=?`).get(ev.id)) });
};

exports.addGallery = (req, res) => {
  const ev = db.prepare(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  const fileUrls = (req.files||[]).map(f=>`/uploads/images/${f.filename}`);
  const bodyUrls = parseGallery(req.body.urls);
  const existing = db.prepare(`SELECT COUNT(*) AS n FROM event_gallery_images WHERE event_id=?`).get(ev.id).n;
  [...fileUrls,...bodyUrls].filter(Boolean).slice(0,20-existing).forEach((url,i)=>db.prepare(`INSERT INTO event_gallery_images (event_id,image_url,sort_order) VALUES (?,?,?)`).run(ev.id,url,existing+i));
  db.prepare(`UPDATE events SET updated_at=datetime('now') WHERE id=?`).run(ev.id);
  res.json({ success:true, data:rowToEvent(db.prepare(`SELECT * FROM events WHERE id=?`).get(ev.id)) });
};

exports.removeGalleryImage = (req, res) => {
  const ev = db.prepare(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  db.prepare(`DELETE FROM event_gallery_images WHERE event_id=? AND image_url=?`).run(ev.id, req.body.imageUrl);
  db.prepare(`UPDATE events SET updated_at=datetime('now') WHERE id=?`).run(ev.id);
  res.json({ success:true, data:rowToEvent(db.prepare(`SELECT * FROM events WHERE id=?`).get(ev.id)) });
};

exports.setStatus = (req, res) => {
  const { status } = req.body;
  if (!['published','draft','unpublished'].includes(status)) return res.status(400).json({ success:false, message:'Invalid status' });
  const ev = db.prepare(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  db.prepare(`UPDATE events SET status=?, updated_at=datetime('now') WHERE id=?`).run(status, ev.id);
  res.json({ success:true, data:rowToEvent(db.prepare(`SELECT * FROM events WHERE id=?`).get(ev.id)) });
};

exports.deleteEvent = (req, res) => {
  const ev = db.prepare(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  db.prepare(`UPDATE events SET deleted_at=datetime('now') WHERE id=?`).run(ev.id);
  res.json({ success:true, message:'Event deleted' });
};

/* ── Attachments ─────────────────────────────────────────────── */
exports.uploadAttachment = (req, res) => {
  const ev = db.prepare(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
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
  db.prepare(`INSERT INTO event_attachments (id,event_id,file_name,original_name,file_url,file_type,mime_type,file_size_bytes,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run(id, ev.id, req.file.filename, req.file.originalname, fileUrl, fileType, req.file.mimetype, req.file.size, req.admin?.id||null);

  db.prepare(`UPDATE events SET updated_at=datetime('now') WHERE id=?`).run(ev.id);
  const row = db.prepare(`SELECT * FROM event_attachments WHERE id=?`).get(id);
  res.status(201).json({ success:true, data: row });
};

exports.listAttachments = (req, res) => {
  const ev = db.prepare(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  const rows = db.prepare(`SELECT * FROM event_attachments WHERE event_id=? ORDER BY created_at`).all(ev.id);
  res.json({ success:true, data: rows });
};

exports.deleteAttachment = (req, res) => {
  const ev = db.prepare(`SELECT id FROM events WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!ev) return res.status(404).json({ success:false, message:'Event not found' });
  const att = db.prepare(`SELECT * FROM event_attachments WHERE id=? AND event_id=?`).get(req.params.attachId, ev.id);
  if (!att) return res.status(404).json({ success:false, message:'Attachment not found' });

  const { UPLOAD_DIR, MIME_TO_FOLDER } = require('../../middleware/upload');
  const subdir   = MIME_TO_FOLDER[att.mime_type] || 'documents';
  const filePath = path.join(UPLOAD_DIR, subdir, att.file_name);
  try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch { /* ignore */ }

  db.prepare(`DELETE FROM event_attachments WHERE id=?`).run(att.id);
  db.prepare(`UPDATE events SET updated_at=datetime('now') WHERE id=?`).run(ev.id);
  res.json({ success:true, message:'Attachment deleted' });
};
