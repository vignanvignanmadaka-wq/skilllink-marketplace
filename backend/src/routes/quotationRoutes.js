const express = require('express');
const ctrl = require('../controllers/quotationController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, authorize('worker'), ctrl.submitQuotation);
router.get('/my', protect, authorize('worker'), ctrl.getMyQuotations);
router.post('/:id/negotiate', protect, authorize('customer', 'worker'), ctrl.negotiateQuotation);
router.post('/:id/accept', protect, authorize('customer', 'worker'), ctrl.acceptQuotation);
router.post('/:id/reject', protect, authorize('customer', 'worker'), ctrl.rejectQuotation);

module.exports = router;
