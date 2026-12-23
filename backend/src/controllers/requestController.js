const mongoose = require('mongoose');
const ServiceRequest = require('../models/ServiceRequest');
const Quotation = require('../models/Quotation');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Dispute = require('../models/Dispute');
const WorkerProfile = require('../models/WorkerProfile');
const { asyncHandler } = require('../middleware/error');
const { haversineDistanceKm, resolveCityCoordinates } = require('../utils/geo');
const { notifyUser } = require('../utils/notify');

exports.createServiceRequest = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    requiredSkills = [],
    location = {},
    preferredDate,
    preferredTimeSlot,
    budget = {},
    urgency = 'standard',
    additionalRequirements = '',
    targetWorker = null,
    verifiedOnly = true,
  } = req.body;

  if (!title || !description || !category || !preferredDate) {
    return res.status(400).json({
      message: 'Title, description, category, and preferred schedule date are required.',
    });
  }
  if (!location.address || !location.city) {
    return res.status(400).json({ message: 'Service address and city are required.' });
  }
  if (!budget.max || Number(budget.max) <= 0) {
    return res.status(400).json({ message: 'Valid maximum budget is required.' });
  }

  const coords =
    location.coordinates && typeof location.coordinates.lat === 'number'
      ? location.coordinates
      : resolveCityCoordinates(location.city);

  const normalizedSkills = Array.isArray(requiredSkills)
    ? requiredSkills.map((s) => String(s).trim()).filter(Boolean)
    : String(requiredSkills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const request = await ServiceRequest.create({
    customer: req.user._id,
    targetWorker: targetWorker && mongoose.Types.ObjectId.isValid(targetWorker) ? targetWorker : null,
    category,
    title,
    description,
    requiredSkills: normalizedSkills,
    location: {
      address: location.address,
      area: location.area || '',
      city: location.city,
      pincode: location.pincode || '',
      coordinates: coords,
    },
    preferredDate: new Date(preferredDate),
    preferredTimeSlot: preferredTimeSlot || 'Morning (9 AM - 12 PM)',
    budget: {
      min: Number(budget.min) || 0,
      max: Number(budget.max),
      currency: 'INR',
    },
    urgency,
    additionalRequirements,
    verifiedOnly: Boolean(verifiedOnly),
    status: 'open',
    statusHistory: [
      {
        status: 'open',
        note: 'Service request submitted by customer',
        changedBy: req.user._id,
      },
    ],
  });

  if (request.targetWorker) {
    await notifyUser({
      userId: request.targetWorker,
      type: 'request',
      title: 'Direct Service Request Received',
      message: `${req.user.name} sent you a direct request: "${title}" (Budget up to ₹${request.budget.max}).`,
      link: `/requests/${request._id}`,
      sendEmail: true,
    });
  } else {
    const matchingWorkers = await WorkerProfile.find({
      categories: request.category,
      isVerified: true,
      'availability.status': { $ne: 'offline' },
    })
      .select('user')
      .limit(10);

    await Promise.all(
      matchingWorkers.map((wp) =>
        notifyUser({
          userId: wp.user,
          type: 'request',
          title: 'New Matching Job Opportunity',
          message: `New ${location.city} service request: "${title}" (Budget up to ₹${request.budget.max}).`,
          link: `/requests/${request._id}`,
        })
      )
    );
  }

  const populated = await ServiceRequest.findById(request._id)
    .populate('category', 'name slug icon')
    .populate('targetWorker', 'name email');

  return res.status(201).json({ request: populated });
});

exports.getMyRequests = asyncHandler(async (req, res) => {
  const requests = await ServiceRequest.aggregate([
    { $match: { customer: req.user._id } },
    {
      $lookup: {
        from: 'categories',
        localField: 'category',
        foreignField: '_id',
        as: 'categoryDoc',
      },
    },
    { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'quotations',
        localField: '_id',
        foreignField: 'serviceRequest',
        as: 'quotations',
      },
    },
    {
      $lookup: {
        from: 'bookings',
        localField: '_id',
        foreignField: 'serviceRequest',
        as: 'bookingDoc',
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: 'assignedWorker',
        foreignField: '_id',
        as: 'assignedWorkerDoc',
      },
    },
    {
      $addFields: {
        quotationCount: { $size: '$quotations' },
        category: {
          _id: '$categoryDoc._id',
          name: '$categoryDoc.name',
          slug: '$categoryDoc.slug',
          icon: '$categoryDoc.icon',
        },
        booking: { $arrayElemAt: ['$bookingDoc', 0] },
        assignedWorker: {
          $let: {
            vars: { w: { $arrayElemAt: ['$assignedWorkerDoc', 0] } },
            in: {
              $cond: [
                { $ifNull: ['$$w', false] },
                { _id: '$$w._id', name: '$$w.name', email: '$$w.email', phone: '$$w.phone' },
                null,
              ],
            },
          },
        },
      },
    },
    { $project: { categoryDoc: 0, quotations: 0, bookingDoc: 0, assignedWorkerDoc: 0 } },
    { $sort: { createdAt: -1 } },
  ]);

  res.json({ requests });
});

exports.getAvailableJobsForWorker = asyncHandler(async (req, res) => {
  const workerProfile = await WorkerProfile.findOne({ user: req.user._id });
  if (!workerProfile) {
    return res.status(404).json({ message: 'Please complete your worker profile first.' });
  }

  const { scope = 'matched', category, city, q } = req.query;
  const query = {
    status: { $in: ['open', 'quoted', 'negotiating'] },
    $or: [{ targetWorker: null }, { targetWorker: req.user._id }],
  };

  if (scope === 'matched' && workerProfile.categories?.length > 0 && !category) {
    query.category = { $in: workerProfile.categories };
  }
  if (category && mongoose.Types.ObjectId.isValid(category)) {
    query.category = category;
  }
  if (city) {
    query['location.city'] = { $regex: new RegExp(city.trim(), 'i') };
  }
  if (q) {
    query.$and = [
      {
        $or: [
          { title: { $regex: new RegExp(q.trim(), 'i') } },
          { description: { $regex: new RegExp(q.trim(), 'i') } },
          { requiredSkills: { $regex: new RegExp(q.trim(), 'i') } },
        ],
      },
    ];
  }

  const rawRequests = await ServiceRequest.find(query)
    .populate('category', 'name slug icon')
    .populate('customer', 'name location.city location.area')
    .sort({ createdAt: -1 });

  const myQuotes = await Quotation.find({ worker: req.user._id }).select(
    'serviceRequest status currentAmount'
  );
  const quoteByReq = new Map(myQuotes.map((qt) => [qt.serviceRequest.toString(), qt]));

  const wLat = workerProfile.location?.coordinates?.lat;
  const wLng = workerProfile.location?.coordinates?.lng;

  const jobs = rawRequests.map((reqDoc) => {
    const r = reqDoc.toObject();
    const rLat = r.location?.coordinates?.lat;
    const rLng = r.location?.coordinates?.lng;
    const distanceKm =
      typeof wLat === 'number' && typeof rLat === 'number'
        ? haversineDistanceKm(wLat, wLng, rLat, rLng)
        : null;
    const myQuotation = quoteByReq.get(r._id.toString()) || null;
    return {
      ...r,
      distanceKm,
      withinRadius: distanceKm === null ? true : distanceKm <= (workerProfile.serviceRadiusKm || 15),
      myQuotation,
      canQuote: !r.verifiedOnly || workerProfile.isVerified,
    };
  });

  res.json({
    workerVerified: workerProfile.isVerified,
    verificationStatus: workerProfile.verificationStatus,
    jobs,
  });
});

exports.getRequestById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid request ID.' });
  }

  const request = await ServiceRequest.findById(id)
    .populate('customer', 'name email phone location')
    .populate('targetWorker', 'name email phone')
    .populate('assignedWorker', 'name email phone')
    .populate('category', 'name slug icon');

  if (!request) {
    return res.status(404).json({ message: 'Service request not found.' });
  }

  const isCustomerOwner = request.customer._id.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  const isWorker = req.user.role === 'worker';

  let quotations = [];
  if (isCustomerOwner || isAdmin) {
    quotations = await Quotation.find({ serviceRequest: request._id })
      .populate('worker', 'name email phone')
      .populate('workerProfile', 'specialization experienceYears ratingAvg ratingCount isVerified location serviceRadiusKm skills')
      .sort({ createdAt: -1 });
  } else if (isWorker) {
    quotations = await Quotation.find({
      serviceRequest: request._id,
      worker: req.user._id,
    })
      .populate('worker', 'name email phone')
      .populate('workerProfile', 'specialization experienceYears ratingAvg ratingCount isVerified');
  }

  const booking = await Booking.findOne({ serviceRequest: request._id })
    .populate('customer', 'name email phone')
    .populate('worker', 'name email phone')
    .populate('category', 'name');

  let payment = null;
  let review = null;
  let dispute = null;
  if (booking) {
    [payment, review, dispute] = await Promise.all([
      Payment.findOne({ booking: booking._id }).sort({ createdAt: -1 }),
      Review.findOne({ booking: booking._id }).populate('customer', 'name'),
      Dispute.findOne({ booking: booking._id }),
    ]);
  }

  return res.json({
    request,
    quotations,
    booking,
    payment,
    review,
    dispute,
  });
});

exports.cancelRequest = asyncHandler(async (req, res) => {
  const request = await ServiceRequest.findById(req.params.id);
  if (!request) {
    return res.status(404).json({ message: 'Service request not found.' });
  }
  if (!request.customer.equals(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to cancel this service request.' });
  }
  if (['confirmed', 'scheduled', 'in_progress', 'completed'].includes(request.status)) {
    return res.status(400).json({
      message: 'Confirmed or completed bookings cannot be cancelled directly from the request.',
    });
  }

  request.status = 'cancelled';
  request.statusHistory.push({
    status: 'cancelled',
    note: req.body.reason || 'Cancelled by customer',
    changedBy: req.user._id,
  });
  await request.save();

  await Quotation.updateMany(
    { serviceRequest: request._id, status: { $in: ['pending', 'negotiating'] } },
    { status: 'rejected' }
  );

  return res.json({ request });
});
