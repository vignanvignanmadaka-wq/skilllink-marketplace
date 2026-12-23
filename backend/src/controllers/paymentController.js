const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const PromoCode = require('../models/PromoCode');
const razorpayCfg = require('../config/razorpay');
const { asyncHandler } = require('../middleware/error');
const { notifyUser } = require('../utils/notify');

async function computePromoDiscount(code, baseAmount) {
  if (!code || !code.trim()) {
    return { valid: false, discountAmount: 0, promo: null };
  }
  const promo = await PromoCode.findOne({ code: code.trim().toUpperCase(), isActive: true });
  if (!promo) {
    return { valid: false, discountAmount: 0, message: 'Invalid or inactive promo code.' };
  }
  const now = new Date();
  if (promo.validFrom > now || promo.validUntil < now) {
    return { valid: false, discountAmount: 0, message: 'Promo code has expired.' };
  }
  if (promo.usedCount >= promo.usageLimit) {
    return { valid: false, discountAmount: 0, message: 'Promo code usage limit reached.' };
  }
  if (baseAmount < promo.minOrderAmount) {
    return {
      valid: false,
      discountAmount: 0,
      message: `Minimum order amount of ₹${promo.minOrderAmount} required for this offer.`,
    };
  }

  let discount =
    promo.discountType === 'percentage'
      ? Math.round((baseAmount * promo.discountValue) / 100)
      : promo.discountValue;

  if (promo.maxDiscount && discount > promo.maxDiscount) {
    discount = promo.maxDiscount;
  }
  discount = Math.min(discount, baseAmount);

  return { valid: true, discountAmount: discount, promo };
}

exports.applyPromoCode = asyncHandler(async (req, res) => {
  const { bookingId, code } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }
  const result = await computePromoDiscount(code, booking.agreedAmount);
  if (!result.valid) {
    return res.status(400).json({ message: result.message });
  }

  const platformFee = booking.platformFee || 0;
  const payable = Math.max(1, booking.agreedAmount - result.discountAmount + platformFee);

  return res.json({
    code: result.promo.code,
    title: result.promo.title,
    agreedAmount: booking.agreedAmount,
    discountAmount: result.discountAmount,
    platformFee,
    finalAmount: payable,
  });
});

exports.createRazorpayOrder = asyncHandler(async (req, res) => {
  const { bookingId, promoCode } = req.body;
  const booking = await Booking.findById(bookingId).populate('serviceRequest', 'title');
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }
  if (!booking.customer.equals(req.user._id)) {
    return res.status(403).json({ message: 'Only the booking customer can initiate payment.' });
  }
  if (booking.paymentStatus === 'paid') {
    return res.status(400).json({ message: 'This booking has already been paid.' });
  }

  let discountAmount = 0;
  let appliedPromo = '';
  if (promoCode) {
    const promoRes = await computePromoDiscount(promoCode, booking.agreedAmount);
    if (!promoRes.valid) {
      return res.status(400).json({ message: promoRes.message });
    }
    discountAmount = promoRes.discountAmount;
    appliedPromo = promoRes.promo.code;
  }

  const platformFee = booking.platformFee || 0;
  const finalAmount = Math.max(1, booking.agreedAmount - discountAmount + platformFee);
  const amountInPaise = Math.round(finalAmount * 100);

  const { order, keyId, isSimulated } = await razorpayCfg.createOrder({
    amountInPaise,
    currency: 'INR',
    receipt: booking.bookingNumber,
    notes: {
      bookingId: booking._id.toString(),
      customerId: req.user._id.toString(),
    },
  });

  const payment = await Payment.create({
    booking: booking._id,
    serviceRequest: booking.serviceRequest._id || booking.serviceRequest,
    customer: booking.customer,
    worker: booking.worker,
    method: 'razorpay',
    baseAmount: booking.agreedAmount,
    promoCode: appliedPromo,
    discountAmount,
    platformFee,
    taxAmount: 0,
    totalPaid: finalAmount,
    status: 'created',
    razorpayOrderId: order.id,
    isSimulated,
  });

  return res.status(201).json({
    order,
    keyId,
    isSimulated,
    payment,
  });
});

exports.verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { paymentId, razorpay_order_id, razorpay_payment_id, razorpay_signature, simulateSuccess } =
    req.body;

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    return res.status(404).json({ message: 'Payment record not found.' });
  }
  if (!payment.customer.equals(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to verify this payment.' });
  }

  let finalPayId = razorpay_payment_id;
  let finalSig = razorpay_signature;

  const cfg = razorpayCfg.getRazorpayConfig();
  if (simulateSuccess && !cfg.isLiveConfigured && payment.isSimulated) {
    finalPayId = finalPayId || `pay_sim_${Date.now()}`;
    finalSig = razorpayCfg.generateSignature(payment.razorpayOrderId, finalPayId);
  }

  const isValid = razorpayCfg.verifySignature({
    orderId: razorpay_order_id || payment.razorpayOrderId,
    paymentId: finalPayId,
    signature: finalSig,
  });

  if (!isValid) {
    payment.status = 'failed';
    await payment.save();
    return res.status(400).json({ message: 'Invalid Razorpay payment signature.' });
  }

  payment.razorpayPaymentId = finalPayId;
  payment.razorpaySignature = finalSig;
  payment.status = 'paid';
  payment.paidAt = new Date();
  payment.receiptEmailSent = true;
  await payment.save();

  const booking = await Booking.findById(payment.booking);
  if (booking) {
    booking.promoCode = payment.promoCode;
    booking.discountAmount = payment.discountAmount;
    booking.finalAmount = payment.totalPaid;
    booking.paymentStatus = 'paid';
    booking.paymentMethod = 'razorpay';
    booking.timeline.push({
      status: 'paid',
      note: `Online Razorpay payment ₹${payment.totalPaid} completed (${payment.invoiceNumber})`,
      updatedBy: req.user._id,
    });
    await booking.save();
  }

  if (payment.promoCode) {
    await PromoCode.findOneAndUpdate(
      { code: payment.promoCode },
      { $inc: { usedCount: 1 } }
    );
  }

  await Promise.all([
    notifyUser({
      userId: payment.customer,
      type: 'payment',
      title: 'Payment Successful & Invoice Ready',
      message: `Paid ₹${payment.totalPaid} via Razorpay. Invoice ${payment.invoiceNumber} has been generated.`,
      link: `/requests/${payment.serviceRequest}`,
      sendEmail: true,
      emailSubject: `SkillLink Receipt — ${payment.invoiceNumber}`,
    }),
    notifyUser({
      userId: payment.worker,
      type: 'payment',
      title: 'Customer Payment Received',
      message: `Customer completed online payment of ₹${payment.totalPaid} (${payment.invoiceNumber}).`,
      link: `/requests/${payment.serviceRequest}`,
      sendEmail: true,
    }),
  ]);

  return res.json({ payment, booking });
});

exports.recordCashPayment = asyncHandler(async (req, res) => {
  const { bookingId, promoCode } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }
  if (!booking.customer.equals(req.user._id)) {
    return res.status(403).json({ message: 'Only the customer can select cash payment.' });
  }
  if (booking.paymentStatus === 'paid') {
    return res.status(400).json({ message: 'Booking is already paid.' });
  }

  let discountAmount = 0;
  let appliedPromo = '';
  if (promoCode) {
    const promoRes = await computePromoDiscount(promoCode, booking.agreedAmount);
    if (!promoRes.valid) {
      return res.status(400).json({ message: promoRes.message });
    }
    discountAmount = promoRes.discountAmount;
    appliedPromo = promoRes.promo.code;
  }

  const platformFee = booking.platformFee || 0;
  const finalAmount = Math.max(1, booking.agreedAmount - discountAmount + platformFee);

  const payment = await Payment.create({
    booking: booking._id,
    serviceRequest: booking.serviceRequest,
    customer: booking.customer,
    worker: booking.worker,
    method: 'cash',
    baseAmount: booking.agreedAmount,
    promoCode: appliedPromo,
    discountAmount,
    platformFee,
    taxAmount: 0,
    totalPaid: finalAmount,
    status: 'pending_cash',
  });

  booking.promoCode = appliedPromo;
  booking.discountAmount = discountAmount;
  booking.finalAmount = finalAmount;
  booking.paymentStatus = 'pending_cash';
  booking.paymentMethod = 'cash';
  booking.timeline.push({
    status: 'pending_cash',
    note: `Cash payment of ₹${finalAmount} selected; awaiting worker confirmation on receipt.`,
    updatedBy: req.user._id,
  });
  await booking.save();

  await notifyUser({
    userId: booking.worker,
    type: 'payment',
    title: 'Cash Payment Selected',
    message: `Customer selected Cash on Service (₹${finalAmount}). Confirm receipt once collected.`,
    link: `/requests/${booking.serviceRequest}`,
  });

  return res.status(201).json({ payment, booking });
});

exports.confirmCashReceived = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    return res.status(404).json({ message: 'Payment record not found.' });
  }
  if (!payment.worker.equals(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the assigned worker or admin can confirm cash receipt.' });
  }
  if (payment.method !== 'cash') {
    return res.status(400).json({ message: 'This payment is not a cash transaction.' });
  }

  payment.status = 'paid';
  payment.paidAt = new Date();
  payment.cashConfirmedByWorkerAt = new Date();
  payment.receiptEmailSent = true;
  await payment.save();

  const booking = await Booking.findById(payment.booking);
  if (booking) {
    booking.paymentStatus = 'paid';
    booking.timeline.push({
      status: 'paid',
      note: `Cash payment of ₹${payment.totalPaid} confirmed by worker (${payment.invoiceNumber})`,
      updatedBy: req.user._id,
    });
    await booking.save();
  }

  if (payment.promoCode) {
    await PromoCode.findOneAndUpdate(
      { code: payment.promoCode },
      { $inc: { usedCount: 1 } }
    );
  }

  await notifyUser({
    userId: payment.customer,
    type: 'payment',
    title: 'Cash Payment Confirmed & Invoice Issued',
    message: `Worker confirmed cash receipt of ₹${payment.totalPaid}. Invoice ${payment.invoiceNumber} is ready.`,
    link: `/requests/${payment.serviceRequest}`,
    sendEmail: true,
    emailSubject: `SkillLink Cash Receipt — ${payment.invoiceNumber}`,
  });

  return res.json({ payment, booking });
});

exports.getMyPayments = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'worker'
      ? { worker: req.user._id }
      : req.user.role === 'customer'
      ? { customer: req.user._id }
      : {};

  const payments = await Payment.find(filter)
    .populate('booking', 'bookingNumber scheduledDate scheduledTimeSlot serviceAddress status')
    .populate('serviceRequest', 'title requestCode')
    .populate('customer', 'name email phone')
    .populate('worker', 'name email phone')
    .sort({ createdAt: -1 });

  res.json({ payments });
});

exports.getInvoiceById = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate({
      path: 'booking',
      populate: { path: 'category', select: 'name' },
    })
    .populate('serviceRequest', 'title requestCode description location')
    .populate('customer', 'name email phone location')
    .populate('worker', 'name email phone location');

  if (!payment) {
    return res.status(404).json({ message: 'Invoice not found.' });
  }

  const isParty =
    payment.customer._id.equals(req.user._id) ||
    payment.worker._id.equals(req.user._id) ||
    req.user.role === 'admin';
  if (!isParty) {
    return res.status(403).json({ message: 'Not authorized to view this invoice.' });
  }

  return res.json({ invoice: payment });
});
