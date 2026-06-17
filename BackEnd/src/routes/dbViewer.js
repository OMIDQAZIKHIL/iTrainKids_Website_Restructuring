const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/dbViewerController');

router.get ('/',                             ctrl.serveHtml);
router.get ('/api/overview',                 ctrl.overview);
router.get ('/api/tables',                   ctrl.listTables);
router.get ('/api/tables/:name/schema',      ctrl.tableSchema);
router.get ('/api/tables/:name/data',        ctrl.tableData);
router.post('/api/tables/:name/rows',        ctrl.insertRow);
router.put ('/api/tables/:name/rows',        ctrl.updateRow);
router.delete('/api/tables/:name/rows',      ctrl.deleteRow);
router.post('/api/query',                    ctrl.runQuery);

module.exports = router;
