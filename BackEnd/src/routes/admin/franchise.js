const router = require('express').Router();
const auth   = require('../../middleware/adminAuth');
const { requirePermission } = require('../../middleware/adminAuth');
const ctrl   = require('../../controllers/admin/franchiseController');

router.use(auth, requirePermission('franchise'));

router.get   ('/',           ctrl.list);
router.get   ('/badge',      ctrl.badgeCount);   // before /:id
router.get   ('/:id',        ctrl.getOne);
router.patch ('/:id/status', ctrl.setStatus);
router.put   ('/:id/notes',  ctrl.updateNotes);
router.delete('/:id',        ctrl.deleteEnquiry);

module.exports = router;
