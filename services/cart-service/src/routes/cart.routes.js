const router = require('express').Router();
const ctrl = require('../controllers/cart.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', ctrl.getCart);
router.post('/items', ctrl.addItem);
router.put('/items/:productId', ctrl.updateItem);
router.delete('/items/:productId', ctrl.removeItem);
router.delete('/', ctrl.clearCart);

module.exports = router;
