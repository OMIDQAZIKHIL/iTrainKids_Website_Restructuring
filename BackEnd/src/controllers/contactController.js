const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

const submitContact = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success:false, errors:errors.array() });

  const { name, email, phone, message, course } = req.body;
  const id = uuidv4();
  db.prepare(`INSERT INTO contact_submissions (id,name,email,phone,course_interest,message,source_page,status) VALUES (?,?,?,?,?,?,?,?)`)
    .run(id, name, email, phone||null, course||null, message, 'contact_page', 'new');

  console.log('📩 New contact submission:', { id, name, email });
  res.status(201).json({ success:true, message:"Thank you! We'll be in touch within 24 hours.", id });
};

module.exports = { submitContact };
