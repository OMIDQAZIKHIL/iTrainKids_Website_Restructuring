const express = require('express');
const { body } = require('express-validator');
const { submitFranchiseEnquiry } = require('../controllers/franchiseController');

const router = express.Router();

router.post('/', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('A valid email address is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('city').optional().trim(),
  body('country').optional().trim(),
  body('investment_budget').optional().trim(),
  body('message').optional().trim().isLength({ max: 3000 }).withMessage('Message must be under 3000 characters'),
  body('business_background').optional().trim().isLength({ max: 2000 }).withMessage('Business background must be under 2000 characters'),
  body('motivation').optional().trim().isLength({ max: 2000 }).withMessage('Motivation must be under 2000 characters'),
], submitFranchiseEnquiry);

module.exports = router;
