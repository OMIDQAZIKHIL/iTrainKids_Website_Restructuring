const { validationResult } = require('express-validator');

const subscribers = [];

const subscribe = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ success: false, errors: errors.array() });
  }

  const { email } = req.body;
  if (subscribers.find(s => s.email === email)) {
    return res.status(409).json({ success: false, message: "You're already subscribed!" });
  }

  subscribers.push({ email, subscribedAt: new Date().toISOString() });
  console.log('📧 New newsletter subscriber:', email);

  res.status(201).json({ success: true, message: "You're subscribed! Welcome to the iTrainKids family." });
};

module.exports = { subscribe };
