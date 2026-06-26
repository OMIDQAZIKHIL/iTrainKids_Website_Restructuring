const router    = require('express').Router();
const staffAuth = require('../../middleware/staffAuth');
const { requirePermission } = require('../../middleware/staffAuth');
const { upload } = require('../../middleware/upload');
const ctrl      = require('../../controllers/admin/eventsController');

router.use(staffAuth, requirePermission('events'));

router.get   ('/',                     ctrl.list);
router.get   ('/:id',                  ctrl.getOne);
router.post  ('/', upload.single('banner'), ctrl.create);
router.put   ('/:id', upload.single('banner'), ctrl.update);
router.post  ('/:id/gallery', upload.array('images', 20), ctrl.addGallery);
router.delete('/:id/gallery',          ctrl.removeGalleryImage);
router.get   ('/:id/attachments',      ctrl.listAttachments);
router.post  ('/:id/attachments', upload.single('file'), ctrl.uploadAttachment);
router.delete('/:id/attachments/:attachId', ctrl.deleteAttachment);
router.patch ('/:id/status',           ctrl.setStatus);
router.post  ('/:id/submit',           ctrl.submitForApproval);
router.delete('/:id',                  ctrl.deleteEvent);

module.exports = router;
