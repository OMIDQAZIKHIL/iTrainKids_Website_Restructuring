const router    = require('express').Router();
const staffAuth = require('../../middleware/staffAuth');
const { requirePermission } = require('../../middleware/staffAuth');
const { getStats } = require('../../controllers/admin/dashboardController');

router.get('/stats', staffAuth, requirePermission('dashboard'), getStats);

module.exports = router;
