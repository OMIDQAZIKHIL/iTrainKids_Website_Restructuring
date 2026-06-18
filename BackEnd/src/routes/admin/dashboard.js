const express   = require('express');
const router    = express.Router();
const adminAuth = require('../../middleware/adminAuth');
const { getStats } = require('../../controllers/admin/dashboardController');

router.get('/stats', adminAuth, getStats);

module.exports = router;
