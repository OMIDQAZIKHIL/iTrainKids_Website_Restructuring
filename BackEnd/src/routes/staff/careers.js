const router    = require('express').Router();
const staffAuth = require('../../middleware/staffAuth');
const { requirePermission } = require('../../middleware/staffAuth');
const ctrl      = require('../../controllers/admin/careersController');

router.use(staffAuth, requirePermission('careers'));

router.get   ('/',           ctrl.list);
router.get   ('/badge',      ctrl.badgeCount);
router.get   ('/:id',        ctrl.getOne);
router.patch ('/:id/status', ctrl.setStatus);
router.put   ('/:id/notes',  ctrl.updateNotes);
router.delete('/:id',        ctrl.deleteApplication);

module.exports = router;
