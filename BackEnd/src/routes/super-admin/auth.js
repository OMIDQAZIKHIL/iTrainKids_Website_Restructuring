const express   = require('express');
const router    = express.Router();
const rateLimit = require('express-rate-limit');
const superAdminAuth = require('../../middleware/superAdminAuth');
const ctrl      = require('../../controllers/super-admin/authController');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  message: { success: false, message: 'Too many requests. Try again in 15 minutes.' },
});

router.post('/login',   authLimiter, ctrl.login);
router.post('/refresh', ctrl.refresh);
router.post('/logout',  ctrl.logout);
router.get ('/me',      superAdminAuth, ctrl.getMe);

module.exports = router;
