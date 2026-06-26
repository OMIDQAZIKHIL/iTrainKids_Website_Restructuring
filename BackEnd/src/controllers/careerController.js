const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const db = require('../config/db');
const { MIME_TO_FOLDER } = require('../middleware/upload');
const { sendCareerNotification, sendCareerConfirmation } = require('../utils/emailService');

exports.submitApplication = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(422).json({ success: false, errors: errors.array() });

    const { name, email, phone, position, message } = req.body;
    const resume = req.file;

    const folder    = resume ? (MIME_TO_FOLDER[resume.mimetype] || 'documents') : null;
    const resumeUrl  = resume ? `/uploads/${folder}/${resume.filename}` : null;

    const id = uuidv4();
    await db.execute(
      `INSERT INTO career_applications
         (id, name, email, phone, position, message, resume_url, resume_name, resume_size, resume_type)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [
        id,
        name,
        email,
        phone   || null,
        position,
        message || null,
        resumeUrl,
        resume?.originalname || null,
        resume?.size         || 0,
        resume?.mimetype     || null,
      ]
    );

    sendCareerNotification({ id, name, email, phone, position, message, resumeUrl })
      .catch(e => console.error('❌ Career admin notification failed:', e.message));
    sendCareerConfirmation({ name, email, position })
      .catch(e => console.error('❌ Career confirmation email failed:', e.message));

    res.json({ success: true, message: 'Application received successfully.' });
  } catch (e) {
    console.error('careers.submit error:', e.message);
    res.status(500).json({ success: false, message: 'Failed to submit application. Please try again.' });
  }
};
