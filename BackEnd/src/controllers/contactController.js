const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { sendContactNotification } = require('../utils/emailService');

const submitContact = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

  const { name, email, phone, message, course } = req.body;
  const id = uuidv4();
  await db.execute(
    `INSERT INTO contact_submissions (id,name,email,phone,course_interest,message,source_page,status) VALUES (?,?,?,?,?,?,?,?)`,
    [id, name, email, phone || null, course || null, message, 'contact_page', 'new']
  );

  console.log('📩 New contact submission:', { id, name, email });

  sendContactNotification({ id, name, email, phone, course, message }).catch((e) =>
    console.error('❌ Contact notification email failed:', e.message)
  );

  res.status(201).json({ success: true, message: "Thank you! We'll be in touch within 24 hours.", id });
};

module.exports = { submitContact };
