const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

const subscribe = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ success:false, errors:errors.array() });

  const { email } = req.body;
  const existing = db.prepare(`SELECT id, status FROM newsletter_subscribers WHERE email=?`).get(email.toLowerCase().trim());

  if (existing) {
    if (existing.status === 'active')
      return res.status(409).json({ success:false, message:"You're already subscribed!" });
    // Re-subscribe if previously unsubscribed
    db.prepare(`UPDATE newsletter_subscribers SET status='active', unsubscribed_at=NULL WHERE id=?`).run(existing.id);
    return res.json({ success:true, message:"Welcome back! You've been re-subscribed." });
  }

  db.prepare(`INSERT INTO newsletter_subscribers (id,email,status,source) VALUES (?,?,?,?)`)
    .run(uuidv4(), email.toLowerCase().trim(), 'active', 'website');

  console.log('📧 New newsletter subscriber:', email);
  res.status(201).json({ success:true, message:"You're subscribed! Welcome to the iTrainKids family." });
};

module.exports = { subscribe };
