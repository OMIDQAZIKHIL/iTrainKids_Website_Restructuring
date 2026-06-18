const router  = require('express').Router();
const auth    = require('../../middleware/adminAuth');
const { upload } = require('../../middleware/upload');
const ctrl    = require('../../controllers/admin/mediaController');

router.use(auth);

router.get   ('/folders',              ctrl.getFolders);
router.get   ('/',                     ctrl.list);
router.post  ('/', upload.single('file'), ctrl.upload);
router.delete('/:id',                  ctrl.deleteFile);

module.exports = router;
