const express = require('express');
const ctrl = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', ctrl.getCategories);
router.get('/admin/all', protect, authorize('admin'), ctrl.getAllCategoriesAdmin);
router.post('/', protect, authorize('admin'), ctrl.createCategory);
router.put('/:id', protect, authorize('admin'), ctrl.updateCategory);
router.delete('/:id', protect, authorize('admin'), ctrl.deleteCategory);

module.exports = router;
