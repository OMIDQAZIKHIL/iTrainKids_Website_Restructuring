const fs   = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { UPLOAD_DIR, MIME_TO_FOLDER } = require('../../middleware/upload');

const mediaStore = [];

function getType(mime) {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'pdf';
  return 'document';
}

exports.list = (req, res) => {
  const { type, folder, search, page = 1, limit = 60 } = req.query;
  let items = [...mediaStore];
  if (type   && type   !== 'all') items = items.filter(f => f.type   === type);
  if (folder && folder !== 'all') items = items.filter(f => f.folder === folder);
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(f => f.originalName.toLowerCase().includes(q));
  }
  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total  = items.length;
  const offset = (Number(page) - 1) * Number(limit);
  res.json({
    success: true,
    data:    items.slice(offset, offset + Number(limit)),
    total,
    page:    Number(page),
  });
};

exports.upload = (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  const { folder = 'root' } = req.body;
  const type   = getType(req.file.mimetype);
  const subdir = MIME_TO_FOLDER[req.file.mimetype] || 'documents';
  const url    = `/uploads/${subdir}/${req.file.filename}`;

  const media = {
    id:           uuidv4(),
    filename:     req.file.filename,
    originalName: req.file.originalname,
    type,
    mimeType:     req.file.mimetype,
    size:         req.file.size,
    url,
    folder,
    createdAt: new Date().toISOString(),
  };
  mediaStore.unshift(media);
  res.status(201).json({ success: true, data: media });
};

exports.deleteFile = (req, res) => {
  const idx = mediaStore.findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'File not found' });

  const media   = mediaStore[idx];
  const subdir  = MIME_TO_FOLDER[media.mimeType] || 'documents';
  const filePath = path.join(UPLOAD_DIR, subdir, media.filename);
  try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch { /* ignore */ }

  mediaStore.splice(idx, 1);
  res.json({ success: true, message: 'File deleted' });
};

exports.getFolders = (req, res) => {
  const folders = [...new Set(mediaStore.map(f => f.folder).filter(Boolean))];
  res.json({ success: true, data: folders });
};
