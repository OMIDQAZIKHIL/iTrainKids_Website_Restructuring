const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { sendNewsletterWelcome } = require('../utils/emailService');

const subscribe = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

  const { email, firstName } = req.body;
  const normalised = email.toLowerCase().trim();

  const [rows] = await db.execute(
    `SELECT id, status FROM newsletter_subscribers WHERE email=?`,
    [normalised]
  );
  const existing = rows[0];

  if (existing) {
    if (existing.status === 'active')
      return res.status(409).json({ success: false, message: "You're already subscribed!" });
    await db.execute(
      `UPDATE newsletter_subscribers SET status='active', unsubscribed_at=NULL WHERE id=?`,
      [existing.id]
    );
    return res.json({ success: true, message: "Welcome back! You've been re-subscribed." });
  }

  await db.execute(
    `INSERT INTO newsletter_subscribers (id,email,first_name,status,source) VALUES (?,?,?,?,?)`,
    [uuidv4(), normalised, firstName || null, 'active', 'website']
  );

  console.log('📧 New newsletter subscriber:', normalised);

  sendNewsletterWelcome(normalised).catch((e) =>
    console.error('❌ Newsletter welcome email failed:', e.message)
  );

  res.status(201).json({ success: true, message: "You're subscribed! Welcome to the iTrainKids family." });
};

module.exports = { subscribe };
