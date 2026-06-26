const router    = require('express').Router();
const staffAuth = require('../../middleware/staffAuth');
const { requirePermission } = require('../../middleware/staffAuth');
const { upload } = require('../../middleware/upload');
const ctrl      = require('../../controllers/admin/newsController');

router.use(staffAuth, requirePermission('news'));

router.get   ('/categories',           ctrl.getCategories);
router.get   ('/',                     ctrl.list);
router.get   ('/:id',                  ctrl.getOne);
router.post  ('/', upload.single('featuredImage'), ctrl.create);
router.put   ('/:id', upload.single('featuredImage'), ctrl.update);
router.post  ('/:id/submit',           ctrl.submitForApproval);
router.delete('/:id',                  ctrl.deletePost);

module.exports = router;
