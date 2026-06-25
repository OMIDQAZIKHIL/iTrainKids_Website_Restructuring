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

exports.list = async (req, res) => {
  const { type, folder, search, page=1, limit=60 } = req.query;
  const lim = parseInt(limit) || 60;
  const off = Math.max(0, parseInt(page) - 1) * lim;
  const where = [`deleted_at IS NULL`]; const params = [];
  if (type   && type!=='all')   { where.push(`file_type=?`);    params.push(type); }
  if (folder && folder!=='all') { where.push(`folder_name=?`);  params.push(folder); }
  if (search) { where.push(`original_name LIKE ?`); params.push(`%${search}%`); }
  const whereStr = where.join(' AND ');
  const [[{ n: total }]] = await db.execute(`SELECT COUNT(*) AS n FROM media_files WHERE ${whereStr}`, params);
  const [rows] = await db.execute(`SELECT * FROM media_files WHERE ${whereStr} ORDER BY created_at DESC LIMIT ${lim} OFFSET ${off}`, params);
  res.json({
    success: true,
    data: rows.map(r => ({ ...r, size:r.file_size_bytes, url:r.file_url, filename:r.file_name, originalName:r.original_name, mimeType:r.mime_type })),
    total,
    page: parseInt(page),
  });
};

exports.upload = async (req, res) => {
  if (!req.file) return res.status(400).json({ success:false, message:'No file uploaded' });
  const { folder='root' } = req.body;
  const type   = getType(req.file.mimetype);
  const subdir = MIME_TO_FOLDER[req.file.mimetype] || 'documents';
  const url    = `/uploads/${subdir}/${req.file.filename}`;
  const id     = uuidv4();
  await db.execute(
    `INSERT INTO media_files (id,file_name,original_name,file_url,file_type,mime_type,file_size_bytes,folder_name,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)`,
    [id, req.file.filename, req.file.originalname, url, type, req.file.mimetype, req.file.size, folder, req.admin?.id||null]
  );
  const [rows] = await db.execute(`SELECT * FROM media_files WHERE id=?`, [id]);
  const row = rows[0];
  res.status(201).json({
    success: true,
    data: { ...row, size:row.file_size_bytes, url:row.file_url, filename:row.file_name, originalName:row.original_name },
  });
};

exports.deleteFile = async (req, res) => {
  const [rows] = await db.execute(`SELECT * FROM media_files WHERE id=? AND deleted_at IS NULL`, [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ success:false, message:'File not found' });
  const subdir   = MIME_TO_FOLDER[row.mime_type] || 'documents';
  const filePath = path.join(UPLOAD_DIR, subdir, row.file_name);
  try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch { /* ignore */ }
  await db.execute(`UPDATE media_files SET deleted_at=NOW() WHERE id=?`, [row.id]);
  res.json({ success:true, message:'File deleted' });
};

exports.getFolders = async (_req, res) => {
  const [rows] = await db.execute(
    `SELECT DISTINCT folder_name FROM media_files WHERE deleted_at IS NULL AND folder_name IS NOT NULL`
  );
  res.json({ success:true, data:rows.map(r => r.folder_name) });
};
