const router = require('express').Router();
const ctrl = require('../controllers/product.controller');
const catCtrl = require('../controllers/category.controller');
const { authenticate, authorize } = require('../middleware/auth');

// Categories
router.get('/categories', catCtrl.listCategories);
router.post('/categories', authenticate, authorize('admin'), catCtrl.createCategory);
router.put('/categories/:id', authenticate, authorize('admin'), catCtrl.updateCategory);

// Products - public
router.get('/', ctrl.listProducts);
router.get('/:id', ctrl.getProduct);

// Products - seller/admin
router.post('/', authenticate, authorize('seller', 'admin'), ctrl.createProduct);
router.put('/:id', authenticate, authorize('seller', 'admin'), ctrl.updateProduct);
router.delete('/:id', authenticate, authorize('seller', 'admin'), ctrl.deleteProduct);

module.exports = router;
