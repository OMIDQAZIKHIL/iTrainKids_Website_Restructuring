const router  = require('express').Router();
const auth    = require('../../middleware/adminAuth');
const { requirePermission } = require('../../middleware/adminAuth');
const { upload } = require('../../middleware/upload');
const ctrl    = require('../../controllers/admin/newsController');

router.use(auth, requirePermission('news'));

router.get   ('/categories',           ctrl.getCategories);
router.get   ('/',                     ctrl.list);
router.get   ('/:id',                  ctrl.getOne);
router.post  ('/', upload.single('featuredImage'), ctrl.create);
router.put   ('/:id', upload.single('featuredImage'), ctrl.update);
router.delete('/:id',                  ctrl.deletePost);

module.exports = router;
