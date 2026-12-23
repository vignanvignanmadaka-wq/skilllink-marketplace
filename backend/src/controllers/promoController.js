const PromoCode = require('../models/PromoCode');
const { asyncHandler } = require('../middleware/error');

exports.getActivePromos = asyncHandler(async (req, res) => {
  const now = new Date();
  const promos = await PromoCode.find({
    isActive: true,
    validFrom: { $lte: now },
    validUntil: { $gte: now },
  })
    .select('code title description discountType discountValue maxDiscount minOrderAmount validUntil')
    .sort({ createdAt: -1 });

  res.json({ promos });
});
