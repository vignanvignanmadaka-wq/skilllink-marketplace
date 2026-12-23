const express = require('express');
const ctrl = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/my', protect, ctrl.getMyBookings);
router.get('/:id', protect, ctrl.getBookingById);
router.patch('/:id/status', protect, ctrl.updateBookingStatus);

module.exports = router;
