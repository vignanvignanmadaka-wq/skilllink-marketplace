const express = require('express');
const ctrl = require('../controllers/requestController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, authorize('customer'), ctrl.createServiceRequest);
router.get('/my', protect, authorize('customer'), ctrl.getMyRequests);
router.get('/available', protect, authorize('worker'), ctrl.getAvailableJobsForWorker);
router.get('/:id', protect, ctrl.getRequestById);
router.patch('/:id/cancel', protect, authorize('customer', 'admin'), ctrl.cancelRequest);

module.exports = router;
