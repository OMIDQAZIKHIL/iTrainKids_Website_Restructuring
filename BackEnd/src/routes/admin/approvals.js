const router  = require('express').Router();
const adminAuth = require('../../middleware/adminAuth');
const ctrl    = require('../../controllers/admin/approvalsController');

router.use(adminAuth);

router.get ('/',                          ctrl.list);
router.get ('/notifications',             ctrl.getNotifications);
router.post('/notifications/read',        ctrl.markRead);
router.get ('/:id',                       ctrl.getOne);
router.post('/:id/approve',               ctrl.approve);
router.post('/:id/reject',                ctrl.reject);

module.exports = router;
