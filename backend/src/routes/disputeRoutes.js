const express = require('express');
const ctrl = require('../controllers/disputeController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.post('/', ctrl.createDispute);
router.get('/my', ctrl.getMyDisputes);
router.post('/:id/messages', ctrl.addDisputeMessage);

module.exports = router;
