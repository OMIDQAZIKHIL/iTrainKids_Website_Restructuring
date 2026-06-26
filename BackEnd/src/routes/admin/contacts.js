const router = require('express').Router();
const auth   = require('../../middleware/adminAuth');
const { requirePermission } = require('../../middleware/adminAuth');
const ctrl   = require('../../controllers/admin/contactsController');

router.use(auth, requirePermission('contacts'));

router.get   ('/',           ctrl.list);
router.get   ('/badge',      ctrl.badgeCount);   // must come before /:id
router.get   ('/:id',        ctrl.getOne);
router.patch ('/:id/status', ctrl.setStatus);
router.post  ('/:id/reply',  ctrl.reply);
router.put   ('/:id/notes',  ctrl.updateNotes);
router.delete('/:id',        ctrl.deleteContact);

module.exports = router;
