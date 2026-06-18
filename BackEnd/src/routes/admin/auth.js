const express    = require('express');
const router     = express.Router();
const rateLimit  = require('express-rate-limit');
const { body }   = require('express-validator');
const adminAuth  = require('../../middleware/adminAuth');
const ctrl       = require('../../controllers/admin/authController');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  message: { success: false, message: 'Too many requests. Try again in 15 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  message: { success: false, message: 'Too many attempts. Try again in an hour.' },
});

router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
  body('password').notEmpty().withMessage('Password is required.'),
], ctrl.login);

router.post('/refresh', ctrl.refresh);
router.post('/logout',  ctrl.logout);

router.post('/forgot-password', resetLimiter, ctrl.forgotPassword);

router.post('/reset-password', resetLimiter, [
  body('token').notEmpty(),
  body('password').isLength({ min: 8 }).withMessage('Minimum 8 characters.'),
], ctrl.resetPassword);

router.get('/me', adminAuth, ctrl.getMe);

module.exports = router;
