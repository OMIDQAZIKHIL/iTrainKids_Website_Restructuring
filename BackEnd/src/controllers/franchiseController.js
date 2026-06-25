const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { sendFranchiseNotification, sendFranchiseConfirmation } = require('../utils/emailService');

const submitFranchiseEnquiry = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const { name, email, phone, city, country, investment_budget, message, business_background, motivation } = req.body;
    const id = uuidv4();

    await db.execute(
      `INSERT INTO franchise_enquiries
        (id, name, email, phone, city, country, investment_budget, message, business_background, motivation, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id, name, email, phone,
        city             || null,
        country          || null,
        investment_budget || null,
        message          || null,
        business_background || null,
        motivation       || null,
        'new',
      ]
    );

    console.log('🏢 New franchise enquiry:', { id, name, email });

    // Fire-and-forget emails — never let email failure break the submission
    sendFranchiseNotification({ id, name, email, phone, city, country, investment_budget, message })
      .catch(e => console.error('❌ Franchise admin notification failed:', e.message));

    sendFranchiseConfirmation({ name, email })
      .catch(e => console.error('❌ Franchise confirmation email failed:', e.message));

    res.status(201).json({
      success: true,
      message: "Thank you for your interest! We'll review your enquiry and be in touch within 2 business days.",
      id,
    });
  } catch (e) {
    console.error('franchiseController.submitFranchiseEnquiry error:', e.message);
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

module.exports = { submitFranchiseEnquiry };
