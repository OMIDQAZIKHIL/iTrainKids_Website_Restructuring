const router    = require('express').Router();
const staffAuth = require('../../middleware/staffAuth');
const ctrl      = require('../../controllers/admin/approvalsController');

router.use(staffAuth);

router.get ('/my-submissions',     ctrl.mySubmissions);
router.post('/notifications/read', ctrl.staffMarkRead);

module.exports = router;
