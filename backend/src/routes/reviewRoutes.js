const express = require('express');
const ctrl = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/worker/:workerId', ctrl.getWorkerReviews);
router.post('/', protect, authorize('customer'), ctrl.createReview);
router.patch('/:id/reply', protect, authorize('worker'), ctrl.replyToReview);

module.exports = router;
