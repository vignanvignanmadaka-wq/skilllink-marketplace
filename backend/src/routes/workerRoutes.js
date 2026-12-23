const express = require('express');
const ctrl = require('../controllers/workerController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/', ctrl.discoverWorkers);
router.get('/me/profile', protect, authorize('worker'), ctrl.getMyWorkerProfile);
router.put('/me/profile', protect, authorize('worker'), ctrl.updateMyWorkerProfile);
router.post(
  '/me/verification',
  protect,
  authorize('worker'),
  upload.single('document'),
  ctrl.submitVerificationDocument
);
router.get('/:id', ctrl.getWorkerById);

module.exports = router;
