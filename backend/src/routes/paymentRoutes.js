const express = require('express');
const ctrl = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/apply-promo', protect, authorize('customer'), ctrl.applyPromoCode);
router.post('/razorpay/order', protect, authorize('customer'), ctrl.createRazorpayOrder);
router.post('/razorpay/verify', protect, authorize('customer'), ctrl.verifyRazorpayPayment);
router.post('/cash', protect, authorize('customer'), ctrl.recordCashPayment);
router.patch('/:id/confirm-cash', protect, authorize('worker', 'admin'), ctrl.confirmCashReceived);
router.get('/my', protect, ctrl.getMyPayments);
router.get('/:id/invoice', protect, ctrl.getInvoiceById);

module.exports = router;
