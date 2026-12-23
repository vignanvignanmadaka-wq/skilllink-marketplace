const Category = require('../models/Category');
const { asyncHandler } = require('../middleware/error');

exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.aggregate([
    { $match: { isActive: true } },
    {
      $lookup: {
        from: 'workerprofiles',
        localField: '_id',
        foreignField: 'categories',
        as: 'workers',
      },
    },
    {
      $addFields: {
        workerCount: { $size: '$workers' },
        verifiedWorkerCount: {
          $size: {
            $filter: {
              input: '$workers',
              as: 'w',
              cond: { $eq: ['$$w.isVerified', true] },
            },
          },
        },
      },
    },
    { $project: { workers: 0 } },
    { $sort: { name: 1 } },
  ]);

  res.json({ categories });
});

exports.getAllCategoriesAdmin = asyncHandler(async (req, res) => {
  const categories = await Category.aggregate([
    {
      $lookup: {
        from: 'workerprofiles',
        localField: '_id',
        foreignField: 'categories',
        as: 'workers',
      },
    },
    {
      $lookup: {
        from: 'servicerequests',
        localField: '_id',
        foreignField: 'category',
        as: 'requests',
      },
    },
    {
      $addFields: {
        workerCount: { $size: '$workers' },
        requestCount: { $size: '$requests' },
      },
    },
    { $project: { workers: 0, requests: 0 } },
    { $sort: { createdAt: -1 } },
  ]);

  res.json({ categories });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, suggestedMinRate, suggestedMaxRate } = req.body;
  if (!name) {
    return res.status(400).json({ message: 'Category name is required.' });
  }
  const category = await Category.create({
    name,
    description: description || '',
    icon: icon || 'Wrench',
    suggestedMinRate: Number(suggestedMinRate) || 300,
    suggestedMaxRate: Number(suggestedMaxRate) || 1500,
  });
  return res.status(201).json({ category });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return res.status(404).json({ message: 'Category not found.' });
  }
  const { name, description, icon, suggestedMinRate, suggestedMaxRate, isActive } = req.body;
  if (name !== undefined) {
    category.name = name;
    category.slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  if (description !== undefined) category.description = description;
  if (icon !== undefined) category.icon = icon;
  if (suggestedMinRate !== undefined) category.suggestedMinRate = Number(suggestedMinRate);
  if (suggestedMaxRate !== undefined) category.suggestedMaxRate = Number(suggestedMaxRate);
  if (isActive !== undefined) category.isActive = Boolean(isActive);

  await category.save();
  return res.json({ category });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    return res.status(404).json({ message: 'Category not found.' });
  }
  return res.json({ message: 'Category deleted successfully.' });
});
