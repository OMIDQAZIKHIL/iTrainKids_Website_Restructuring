const router = require('express').Router();
const auth   = require('../../middleware/adminAuth');
const { requirePermission } = require('../../middleware/adminAuth');
const ctrl   = require('../../controllers/admin/careersController');

router.use(auth, requirePermission('careers'));

router.get   ('/',           ctrl.list);
router.get   ('/badge',      ctrl.badgeCount);    // must be before /:id
router.get   ('/:id',        ctrl.getOne);
router.patch ('/:id/status', ctrl.setStatus);
router.put   ('/:id/notes',  ctrl.updateNotes);
router.delete('/:id',        ctrl.deleteApplication);

module.exports = router;
