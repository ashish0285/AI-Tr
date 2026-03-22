const router = require('express').Router();
const controller = require('../controllers/auth.controller');
const { validate, registerSchema, loginSchema } = require('../utils/validators');
const { authenticate } = require('../middleware/auth');

router.post('/register', validate(registerSchema), controller.register);
router.post('/login', validate(loginSchema), controller.login);
router.post('/refresh', controller.refresh);
router.post('/logout', authenticate, controller.logout);
router.get('/verify', authenticate, controller.verify);

module.exports = router;
