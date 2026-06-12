const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { subscribe } = require('../controllers/newsletterController');

router.post('/',
  [body('email').isEmail().withMessage('Valid email required').normalizeEmail()],
  subscribe
);

module.exports = router;
