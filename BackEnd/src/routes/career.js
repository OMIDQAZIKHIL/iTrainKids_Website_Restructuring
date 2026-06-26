const express = require('express');
const { body } = require('express-validator');
const { upload } = require('../middleware/upload');
const { submitApplication } = require('../controllers/careerController');

const router = express.Router();

/* Wrap multer so file-upload errors return clean JSON instead of
   falling through to the global error handler with 500 status.      */
function multerUpload(req, res, next) {
  upload.single('resume')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE')
      return res.status(413).json({ success: false, message: 'File too large. Maximum size is 10 MB.' });
    if (err.message && err.message.includes('File type not allowed'))
      return res.status(415).json({ success: false, message: 'Only PDF or Word documents (.pdf, .doc, .docx) are accepted.' });
    return res.status(400).json({ success: false, message: err.message || 'File upload failed.' });
  });
}

router.post(
  '/',
  multerUpload,
  [
    body('name').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().normalizeEmail().withMessage('A valid email address is required'),
    body('phone').optional().trim(),
    body('position').trim().notEmpty().withMessage('Position is required'),
    body('message').optional().trim().isLength({ max: 5000 }).withMessage('Message must be under 5000 characters'),
  ],
  submitApplication
);

module.exports = router;
