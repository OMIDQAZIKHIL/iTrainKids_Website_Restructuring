const router    = require('express').Router();
const staffAuth = require('../../middleware/staffAuth');
const { requirePermission } = require('../../middleware/staffAuth');
const ctrl      = require('../../controllers/admin/contactsController');

router.use(staffAuth, requirePermission('contacts'));

router.get   ('/',           ctrl.list);
router.get   ('/badge',      ctrl.badgeCount);
router.get   ('/:id',        ctrl.getOne);
router.patch ('/:id/status', ctrl.setStatus);
router.post  ('/:id/reply',  ctrl.reply);
router.put   ('/:id/notes',  ctrl.updateNotes);
router.delete('/:id',        ctrl.deleteContact);

module.exports = router;
