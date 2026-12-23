const express = require('express');
const ctrl = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', ctrl.getAdminAnalytics);
router.get('/verifications', ctrl.getVerifications);
router.patch('/verifications/:id', ctrl.reviewWorkerVerification);

router.get('/users', ctrl.getAllUsers);
router.patch('/users/:id/status', ctrl.updateUserStatus);

router.get('/jobs', ctrl.getAllJobsAdmin);

router.get('/disputes', ctrl.getAllDisputesAdmin);
router.patch('/disputes/:id', ctrl.resolveDisputeAdmin);

router.get('/promos', ctrl.getAllPromosAdmin);
router.post('/promos', ctrl.createPromoAdmin);
router.patch('/promos/:id', ctrl.updatePromoAdmin);
router.delete('/promos/:id', ctrl.deletePromoAdmin);

module.exports = router;
