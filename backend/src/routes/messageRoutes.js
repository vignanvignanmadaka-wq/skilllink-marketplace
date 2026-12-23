const express = require('express');
const ctrl = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/threads', ctrl.getThreads);
router.get('/request/:requestId', ctrl.getMessagesForRequest);
router.post('/', ctrl.sendMessage);

module.exports = router;
