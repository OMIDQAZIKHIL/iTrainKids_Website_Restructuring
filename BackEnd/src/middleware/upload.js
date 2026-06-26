const multer = require('multer');
const path   = require('path');
const fs     = require('fs');
const { v4: uuidv4 } = require('uuid');

const UPLOAD_DIR = path.join(__dirname, '../../../uploads');

const SUB_DIRS = ['images', 'videos', 'pdfs', 'documents'];
SUB_DIRS.forEach(d => {
  const p = path.join(UPLOAD_DIR, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

const MIME_TO_FOLDER = {
  'image/jpeg':       'images',
  'image/jpg':        'images',
  'image/png':        'images',
  'image/webp':       'images',
  'image/gif':        'images',
  'image/svg+xml':    'images',
  'video/mp4':        'videos',
  'video/webm':       'videos',
  'video/quicktime':  'videos',
  'application/pdf':  'pdfs',
  'application/msword': 'documents',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'documents',
  'application/vnd.ms-excel': 'documents',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'documents',
  'text/plain': 'documents',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = MIME_TO_FOLDER[file.mimetype] || 'documents';
    cb(null, path.join(UPLOAD_DIR, folder));
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (MIME_TO_FOLDER[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error(`File type not allowed: ${file.mimetype}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB — matches frontend validation
});

module.exports = { upload, UPLOAD_DIR, MIME_TO_FOLDER };
