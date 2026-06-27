const express   = require('express');
const router    = express.Router();
const rateLimit = require('express-rate-limit');
const { body }  = require('express-validator');
const staffAuth = require('../../middleware/staffAuth');
const ctrl      = require('../../controllers/staff/authController');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  message: { success: false, message: 'Too many requests. Try again in 15 minutes.' },
});

router.post('/register', authLimiter, [
  body('firstName').trim().notEmpty().withMessage('First name is required.'),
  body('lastName').trim().notEmpty().withMessage('Last name is required.'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
  body('phone').optional().trim(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  body('countryId').notEmpty().isInt({ min: 1 }).withMessage('Country is required.'),
  body('branchId').notEmpty().isInt({ min: 1 }).withMessage('Branch is required.'),
], ctrl.register);

router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
  body('password').notEmpty().withMessage('Password is required.'),
], ctrl.login);

router.post('/refresh', ctrl.refresh);
router.post('/logout',  ctrl.logout);
router.get ('/me',      staffAuth, ctrl.getMe);

module.exports = router;
