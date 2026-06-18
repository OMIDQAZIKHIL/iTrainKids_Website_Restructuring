const fs   = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { UPLOAD_DIR, MIME_TO_FOLDER } = require('../../middleware/upload');
const db = require('../../config/db');

function getType(mime) {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'pdf';
  return 'document';
}

exports.list = (req, res) => {
  const { type, folder, search, page=1, limit=60 } = req.query;
  const where = [`deleted_at IS NULL`]; const params = [];
  if (type   && type!=='all')   { where.push(`file_type=?`);    params.push(type); }
  if (folder && folder!=='all') { where.push(`folder_name=?`);  params.push(folder); }
  if (search) { where.push(`original_name LIKE ?`); params.push(`%${search}%`); }
  const whereStr = where.join(' AND ');
  const total  = db.prepare(`SELECT COUNT(*) AS n FROM media_files WHERE ${whereStr}`).get(...params).n;
  const offset = (Number(page)-1)*Number(limit);
  const rows   = db.prepare(`SELECT * FROM media_files WHERE ${whereStr} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, Number(limit), offset);
  res.json({ success:true, data:rows.map(r=>({...r, size:r.file_size_bytes, url:r.file_url, filename:r.file_name, originalName:r.original_name, mimeType:r.mime_type})), total, page:Number(page) });
};

exports.upload = (req, res) => {
  if (!req.file) return res.status(400).json({ success:false, message:'No file uploaded' });
  const { folder='root' } = req.body;
  const type   = getType(req.file.mimetype);
  const subdir = MIME_TO_FOLDER[req.file.mimetype] || 'documents';
  const url    = `/uploads/${subdir}/${req.file.filename}`;
  const id     = uuidv4();
  db.prepare(`INSERT INTO media_files (id,file_name,original_name,file_url,file_type,mime_type,file_size_bytes,folder_name,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run(id, req.file.filename, req.file.originalname, url, type, req.file.mimetype, req.file.size, folder, req.admin?.id||null);
  const row = db.prepare(`SELECT * FROM media_files WHERE id=?`).get(id);
  res.status(201).json({ success:true, data:{...row, size:row.file_size_bytes, url:row.file_url, filename:row.file_name, originalName:row.original_name} });
};

exports.deleteFile = (req, res) => {
  const row = db.prepare(`SELECT * FROM media_files WHERE id=? AND deleted_at IS NULL`).get(req.params.id);
  if (!row) return res.status(404).json({ success:false, message:'File not found' });
  const subdir   = MIME_TO_FOLDER[row.mime_type] || 'documents';
  const filePath = path.join(UPLOAD_DIR, subdir, row.file_name);
  try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch { /* ignore */ }
  db.prepare(`UPDATE media_files SET deleted_at=datetime('now') WHERE id=?`).run(row.id);
  res.json({ success:true, message:'File deleted' });
};

exports.getFolders = (_req, res) => {
  const folders = db.prepare(`SELECT DISTINCT folder_name FROM media_files WHERE deleted_at IS NULL AND folder_name IS NOT NULL`).all().map(r=>r.folder_name);
  res.json({ success:true, data:folders });
};
