const router = require('express').Router();
const ctrl = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');

// Profile (authenticated)
router.get('/profile', authenticate, ctrl.getProfile);
router.put('/profile', authenticate, ctrl.updateProfile);

// Addresses
router.get('/addresses', authenticate, ctrl.listAddresses);
router.post('/addresses', authenticate, ctrl.addAddress);
router.delete('/addresses/:addressId', authenticate, ctrl.deleteAddress);

// Admin routes
router.get('/', authenticate, authorize('admin'), ctrl.listUsers);
router.get('/:id', authenticate, authorize('admin'), ctrl.getUserById);
router.put('/:id/role', authenticate, authorize('admin'), ctrl.updateUserRole);
router.delete('/:id', authenticate, authorize('admin'), ctrl.deactivateUser);

module.exports = router;
