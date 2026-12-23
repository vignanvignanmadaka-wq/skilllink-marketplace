const express = require('express');
const ctrl = require('../controllers/promoController');

const router = express.Router();

router.get('/active', ctrl.getActivePromos);

module.exports = router;
