const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const ServiceRequest = require('../models/ServiceRequest');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Dispute = require('../models/Dispute');
const PromoCode = require('../models/PromoCode');
const { asyncHandler } = require('../middleware/error');
const { notifyUser } = require('../utils/notify');

exports.getAdminAnalytics = asyncHandler(async (req, res) => {
  const [
    userRolesAgg,
    verificationAgg,
    bookingStatsAgg,
    paymentTotalsAgg,
    topCategoriesAgg,
    disputeStatsAgg,
    topWorkers,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    WorkerProfile.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]),
    Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$finalAmount' },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      {
        $group: {
          _id: '$method',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalPaid' },
          totalDiscounts: { $sum: '$discountAmount' },
        },
      },
    ]),
    ServiceRequest.aggregate([
      {
        $group: {
          _id: '$category',
          requestCount: { $sum: 1 },
          avgMaxBudget: { $avg: '$budget.max' },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ['$category.name', 'Uncategorized'] },
          requestCount: 1,
          avgMaxBudget: { $round: ['$avgMaxBudget', 0] },
        },
      },
      { $sort: { requestCount: -1 } },
      { $limit: 8 },
    ]),
    Dispute.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    WorkerProfile.find({ isVerified: true })
      .populate('user', 'name email')
      .select('specialization ratingAvg ratingCount completedJobs location.city')
      .sort({ ratingAvg: -1, completedJobs: -1 })
      .limit(5),
  ]);

  const userCounts = Object.fromEntries(userRolesAgg.map((r) => [r._id, r.count]));
  const verificationCounts = Object.fromEntries(verificationAgg.map((r) => [r._id, r.count]));
  const disputeCounts = Object.fromEntries(disputeStatsAgg.map((r) => [r._id, r.count]));

  const totalRevenue = paymentTotalsAgg.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
  const totalPaidTransactions = paymentTotalsAgg.reduce((sum, p) => sum + (p.count || 0), 0);
  const totalBookings = bookingStatsAgg.reduce((sum, b) => sum + (b.count || 0), 0);
  const totalRequests = await ServiceRequest.countDocuments();

  res.json({
    summary: {
      totalUsers: Object.values(userCounts).reduce((a, b) => a + b, 0),
      customers: userCounts.customer || 0,
      workers: userCounts.worker || 0,
      admins: userCounts.admin || 0,
      pendingVerifications: verificationCounts.pending || 0,
      approvedWorkers: verificationCounts.approved || 0,
      totalRequests,
      totalBookings,
      totalRevenue,
      totalPaidTransactions,
      openDisputes: (disputeCounts.open || 0) + (disputeCounts.under_review || 0),
    },
    verificationBreakdown: verificationCounts,
    bookingBreakdown: bookingStatsAgg,
    paymentByMethod: paymentTotalsAgg,
    topCategories: topCategoriesAgg,
    disputeBreakdown: disputeCounts,
    topWorkers,
  });
});

exports.getVerifications = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    filter.verificationStatus = status;
  }

  const profiles = await WorkerProfile.find(filter)
    .populate('user', 'name email phone isActive createdAt')
    .populate('categories', 'name')
    .sort({ updatedAt: -1 });

  res.json({ verifications: profiles });
});

exports.reviewWorkerVerification = asyncHandler(async (req, res) => {
  const { decision, notes = '' } = req.body;
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ message: 'Decision must be "approved" or "rejected".' });
  }

  const profile = await WorkerProfile.findById(req.params.id).populate('user', 'name email');
  if (!profile) {
    return res.status(404).json({ message: 'Worker profile not found.' });
  }

  profile.verificationStatus = decision;
  profile.isVerified = decision === 'approved';
  profile.verificationNotes =
    notes || (decision === 'approved' ? 'Verified by administrator.' : 'Verification rejected.');
  profile.verifiedBy = req.user._id;
  profile.verifiedAt = decision === 'approved' ? new Date() : null;
  await profile.save();

  await notifyUser({
    userId: profile.user._id,
    type: 'verification',
    title:
      decision === 'approved'
        ? 'Verification Approved — Verified Badge Unlocked!'
        : 'Verification Update Required',
    message:
      decision === 'approved'
        ? 'Congratulations! Your SkillLink worker profile is now verified. You can submit quotations on all verified job requests.'
        : `Your verification submission was declined: ${profile.verificationNotes}. Please upload valid documents.`,
    link: '/worker/profile',
    sendEmail: true,
    emailSubject: `SkillLink Verification ${decision === 'approved' ? 'Approved' : 'Needs Attention'}`,
  });

  return res.json({ workerProfile: profile });
});

exports.getAllUsers = asyncHandler(async (req, res) => {
  const { role, q, status } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'suspended') filter.isActive = false;
  if (q) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { 'location.city': regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ users });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  if (user._id.equals(req.user._id)) {
    return res.status(400).json({ message: 'You cannot suspend your own administrator account.' });
  }

  user.isActive = Boolean(isActive);
  await user.save();

  await notifyUser({
    userId: user._id,
    type: 'auth',
    title: user.isActive ? 'Account Reactivated' : 'Account Suspended',
    message: user.isActive
      ? 'Your SkillLink account has been reactivated by an administrator.'
      : 'Your SkillLink account was suspended by an administrator. Contact support for assistance.',
    sendEmail: true,
  });

  return res.json({ user });
});

exports.getAllJobsAdmin = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const [requests, bookings] = await Promise.all([
    ServiceRequest.find(filter)
      .populate('customer', 'name email')
      .populate('assignedWorker', 'name email')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(100),
    Booking.find(status && status !== 'all' ? { status } : {})
      .populate('customer', 'name email')
      .populate('worker', 'name email')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(100),
  ]);

  res.json({ requests, bookings });
});

exports.getAllDisputesAdmin = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const disputes = await Dispute.find(filter)
    .populate('booking', 'bookingNumber agreedAmount finalAmount status paymentStatus')
    .populate('serviceRequest', 'title requestCode')
    .populate('raisedBy', 'name email role')
    .populate('againstUser', 'name email role')
    .populate('messages.sender', 'name role')
    .sort({ createdAt: -1 });

  res.json({ disputes });
});

exports.resolveDisputeAdmin = asyncHandler(async (req, res) => {
  const { status = 'resolved', adminRemarks = '', resolutionOutcome = '' } = req.body;
  if (!['under_review', 'resolved', 'closed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid dispute resolution status.' });
  }

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) {
    return res.status(404).json({ message: 'Dispute not found.' });
  }

  dispute.status = status;
  if (adminRemarks) dispute.adminRemarks = adminRemarks;
  if (resolutionOutcome) dispute.resolutionOutcome = resolutionOutcome;

  if (['resolved', 'closed'].includes(status)) {
    dispute.resolvedBy = req.user._id;
    dispute.resolvedAt = new Date();

    await Booking.findByIdAndUpdate(dispute.booking, {
      status: 'completed',
      $push: {
        timeline: {
          status: 'completed',
          note: `Dispute ${dispute.disputeCode} resolved by admin: ${resolutionOutcome || adminRemarks}`,
          updatedBy: req.user._id,
        },
      },
    });
    await ServiceRequest.findByIdAndUpdate(dispute.serviceRequest, { status: 'completed' });
  }

  dispute.messages.push({
    sender: req.user._id,
    senderRole: 'admin',
    content: `[Admin Resolution - ${status.toUpperCase()}] ${resolutionOutcome || adminRemarks}`,
  });
  await dispute.save();

  await Promise.all([
    notifyUser({
      userId: dispute.raisedBy,
      type: 'dispute',
      title: `Dispute ${dispute.disputeCode} — ${status.replace('_', ' ').toUpperCase()}`,
      message: resolutionOutcome || adminRemarks || 'An administrator updated your dispute.',
      link: '/disputes',
      sendEmail: true,
    }),
    notifyUser({
      userId: dispute.againstUser,
      type: 'dispute',
      title: `Dispute ${dispute.disputeCode} — ${status.replace('_', ' ').toUpperCase()}`,
      message: resolutionOutcome || adminRemarks || 'An administrator updated your dispute.',
      link: '/disputes',
      sendEmail: true,
    }),
  ]);

  const populated = await Dispute.findById(dispute._id)
    .populate('booking', 'bookingNumber agreedAmount finalAmount status')
    .populate('serviceRequest', 'title requestCode')
    .populate('raisedBy', 'name email role')
    .populate('againstUser', 'name email role')
    .populate('messages.sender', 'name role');

  return res.json({ dispute: populated });
});

exports.getAllPromosAdmin = asyncHandler(async (req, res) => {
  const promos = await PromoCode.find({}).sort({ createdAt: -1 });
  res.json({ promos });
});

exports.createPromoAdmin = asyncHandler(async (req, res) => {
  const {
    code,
    title,
    description = '',
    discountType,
    discountValue,
    maxDiscount,
    minOrderAmount = 0,
    validUntil,
    usageLimit = 200,
  } = req.body;

  if (!code || !title || !discountType || !discountValue || !validUntil) {
    return res.status(400).json({
      message: 'Code, title, discount type, value, and expiry date are required.',
    });
  }

  const promo = await PromoCode.create({
    code: code.trim().toUpperCase(),
    title,
    description,
    discountType,
    discountValue: Number(discountValue),
    maxDiscount: maxDiscount ? Number(maxDiscount) : null,
    minOrderAmount: Number(minOrderAmount) || 0,
    validUntil: new Date(validUntil),
    usageLimit: Number(usageLimit) || 200,
    createdBy: req.user._id,
  });

  return res.status(201).json({ promo });
});

exports.updatePromoAdmin = asyncHandler(async (req, res) => {
  const promo = await PromoCode.findById(req.params.id);
  if (!promo) {
    return res.status(404).json({ message: 'Promo code not found.' });
  }
  const fields = ['title', 'description', 'discountType', 'discountValue', 'maxDiscount', 'minOrderAmount', 'validUntil', 'usageLimit', 'isActive'];
  for (const key of fields) {
    if (req.body[key] !== undefined) {
      promo[key] = req.body[key];
    }
  }
  await promo.save();
  return res.json({ promo });
});

exports.deletePromoAdmin = asyncHandler(async (req, res) => {
  const promo = await PromoCode.findByIdAndDelete(req.params.id);
  if (!promo) {
    return res.status(404).json({ message: 'Promo code not found.' });
  }
  return res.json({ message: 'Promo code deleted.' });
});
