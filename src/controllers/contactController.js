const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

// In-memory store (replace with DB in production)
const submissions = [];

const submitContact = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ success: false, errors: errors.array() });
  }

  const { name, email, phone, message, course } = req.body;
  const submission = {
    id: uuidv4(),
    name, email, phone: phone || null,
    message, course: course || null,
    submittedAt: new Date().toISOString(),
    status: 'new',
  };

  submissions.push(submission);
  console.log('📩 New contact submission:', submission);

  // In production: send email via nodemailer or save to DB here

  res.status(201).json({
    success: true,
    message: "Thank you! We'll be in touch within 24 hours.",
    id: submission.id,
  });
};

module.exports = { submitContact, submissions };
