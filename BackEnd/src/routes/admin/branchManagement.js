const express = require('express');
const router  = express.Router();
const adminAuth = require('../../middleware/adminAuth');
const ctrl = require('../../controllers/admin/branchManagementController');

const requireSA = (req, res, next) =>
  req.admin?.role === 'super_admin' ? next() : res.status(403).json({ success: false, message: 'Super Admin only' });

router.use(adminAuth);

// Countries
router.get('/',       requireSA, ctrl.listCountries);
router.post('/',      requireSA, ctrl.createCountry);
router.put('/:id',    requireSA, ctrl.updateCountry);
router.delete('/:id', requireSA, ctrl.deleteCountry);

// Branches
router.get('/branches',        requireSA, ctrl.listBranches);
router.post('/branches',       requireSA, ctrl.createBranch);
router.put('/branches/:id',    requireSA, ctrl.updateBranch);
router.delete('/branches/:id', requireSA, ctrl.deleteBranch);

module.exports = router;
