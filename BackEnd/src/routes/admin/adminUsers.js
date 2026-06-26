const router = require('express').Router();
const { body } = require('express-validator');
const auth = require('../../middleware/adminAuth');
const { requireRole } = require('../../middleware/adminAuth');
const ctrl = require('../../controllers/admin/adminUsersController');

// All routes require a logged-in super_admin
router.use(auth, requireRole('super_admin'));

const createValidators = [
  body('firstName').trim().notEmpty().withMessage('First name is required.'),
  body('lastName').trim().notEmpty().withMessage('Last name is required.'),
  body('email').isEmail().withMessage('Valid email is required.').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~])/)
    .withMessage('Password must be 8+ chars with uppercase, lowercase, number, and special character.'),
];

const updateValidators = [
  body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty.'),
  body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty.'),
];

router.get('/',           ctrl.list);
router.post('/',          createValidators, ctrl.create);
router.get('/audit-logs', ctrl.getAuditLogs);
router.get('/:id',        ctrl.getOne);
router.put('/:id',        updateValidators, ctrl.update);
router.patch('/:id/status',      ctrl.setStatus);
router.put('/:id/permissions',   ctrl.setPermissions);
router.post('/:id/reset-password', ctrl.resetPassword);
router.delete('/:id',    ctrl.deleteAdmin);

module.exports = router;
