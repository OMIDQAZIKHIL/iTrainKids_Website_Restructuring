const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { submitContact } = require('../controllers/contactController');

router.post('/',
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
    body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
    body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
    body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 1000 }),
    body('course').optional().trim().isLength({ max: 100 }),
  ],
  submitContact
);

module.exports = router;
