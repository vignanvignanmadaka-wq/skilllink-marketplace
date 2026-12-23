const express = require('express');
const ctrl = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', ctrl.register);
router.post('/register/customer', ctrl.registerCustomer);
router.post('/register/worker', ctrl.registerWorker);
router.post('/login', ctrl.login);
router.get('/me', protect, ctrl.getMe);
router.put('/me', protect, ctrl.updateMe);

module.exports = router;
