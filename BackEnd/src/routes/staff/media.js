const router    = require('express').Router();
const staffAuth = require('../../middleware/staffAuth');
const { requirePermission } = require('../../middleware/staffAuth');
const { upload } = require('../../middleware/upload');
const ctrl      = require('../../controllers/admin/mediaController');

// Any authenticated staff can browse and upload media (needed for event/news banners)
router.use(staffAuth);

router.get   ('/folders',               ctrl.getFolders);
router.get   ('/',                      ctrl.list);
router.post  ('/', upload.single('file'), ctrl.upload);

// Deleting files from the library requires explicit media permission
router.delete('/:id', requirePermission('media'), ctrl.deleteFile);

module.exports = router;
