const router = require('express').Router();
const ctrl   = require('../controllers/admin/eventsController');

// Public — no authentication required
router.get('/',    ctrl.listPublic);
router.get('/:id', ctrl.getOnePublic);

module.exports = router;
