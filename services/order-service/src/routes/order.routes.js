const router = require('express').Router();
const ctrl = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.post('/', authorize('buyer'), ctrl.createOrder);
router.get('/', ctrl.listOrders);
router.get('/:id', ctrl.getOrder);
router.put('/:id/cancel', authorize('buyer'), ctrl.cancelOrder);
router.put('/:id/status', authorize('seller', 'admin'), ctrl.updateOrderStatus);

module.exports = router;
