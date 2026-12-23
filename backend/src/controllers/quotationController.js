const Quotation = require('../models/Quotation');
const ServiceRequest = require('../models/ServiceRequest');
const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');
const { asyncHandler } = require('../middleware/error');
const { notifyUser } = require('../utils/notify');

exports.submitQuotation = asyncHandler(async (req, res) => {
  const {
    serviceRequestId,
    amount,
    estimatedDuration,
    proposedDate,
    proposedTimeSlot,
    notes,
    materialsIncluded = false,
  } = req.body;

  if (!serviceRequestId || !amount || Number(amount) <= 0) {
    return res.status(400).json({ message: 'Service request ID and valid quote amount are required.' });
  }

  const request = await ServiceRequest.findById(serviceRequestId);
  if (!request) {
    return res.status(404).json({ message: 'Service request not found.' });
  }
  if (!['open', 'quoted', 'negotiating'].includes(request.status)) {
    return res.status(400).json({ message: 'This service request is no longer accepting quotations.' });
  }

  const workerProfile = await WorkerProfile.findOne({ user: req.user._id });
  if (!workerProfile) {
    return res.status(400).json({ message: 'Please complete your worker profile first.' });
  }
  if (request.verifiedOnly && !workerProfile.isVerified) {
    return res.status(403).json({
      message:
        'Administrator verification is required before quoting on verified opportunities. Please submit your verification documents from your profile.',
    });
  }

  const existing = await Quotation.findOne({
    serviceRequest: request._id,
    worker: req.user._id,
  });
  if (existing) {
    return res.status(409).json({
      message: 'You have already submitted a quotation for this request. Use price negotiation to update it.',
    });
  }

  const quoteAmount = Number(amount);
  const quotation = await Quotation.create({
    serviceRequest: request._id,
    worker: req.user._id,
    workerProfile: workerProfile._id,
    customer: request.customer,
    initialAmount: quoteAmount,
    currentAmount: quoteAmount,
    estimatedDuration: estimatedDuration || '2-3 hours',
    proposedDate: proposedDate ? new Date(proposedDate) : request.preferredDate,
    proposedTimeSlot: proposedTimeSlot || request.preferredTimeSlot,
    notes: notes || '',
    materialsIncluded: Boolean(materialsIncluded),
    status: 'pending',
    lastActionBy: 'worker',
    negotiationHistory: [
      {
        senderRole: 'worker',
        sender: req.user._id,
        amount: quoteAmount,
        message: notes || 'Initial service quotation submitted.',
        action: 'initial_quote',
      },
    ],
  });

  if (request.status === 'open') {
    request.status = 'quoted';
    request.statusHistory.push({
      status: 'quoted',
      note: `Quotation of ₹${quoteAmount} submitted by ${req.user.name}`,
      changedBy: req.user._id,
    });
    await request.save();
  }

  await notifyUser({
    userId: request.customer,
    type: 'quotation',
    title: 'New Price Quotation Received',
    message: `${req.user.name} quoted ₹${quoteAmount} for "${request.title}".`,
    link: `/requests/${request._id}`,
    sendEmail: true,
  });

  const populated = await Quotation.findById(quotation._id)
    .populate('worker', 'name email phone')
    .populate('workerProfile', 'specialization experienceYears ratingAvg ratingCount isVerified location');

  return res.status(201).json({ quotation: populated });
});

exports.getMyQuotations = asyncHandler(async (req, res) => {
  const quotations = await Quotation.find({ worker: req.user._id })
    .populate({
      path: 'serviceRequest',
      populate: [
        { path: 'category', select: 'name icon' },
        { path: 'customer', select: 'name location.city' },
      ],
    })
    .sort({ updatedAt: -1 });

  res.json({ quotations });
});

exports.negotiateQuotation = asyncHandler(async (req, res) => {
  const { amount, message = '' } = req.body;
  const quotation = await Quotation.findById(req.params.id).populate('serviceRequest');
  if (!quotation) {
    return res.status(404).json({ message: 'Quotation not found.' });
  }

  const isCustomer = quotation.customer.equals(req.user._id);
  const isWorker = quotation.worker.equals(req.user._id);
  if (!isCustomer && !isWorker) {
    return res.status(403).json({ message: 'Not authorized to negotiate this quotation.' });
  }
  if (!['pending', 'negotiating'].includes(quotation.status)) {
    return res.status(400).json({ message: 'Quotation can no longer be negotiated.' });
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ message: 'Please enter a valid counter-offer amount.' });
  }

  const senderRole = isCustomer ? 'customer' : 'worker';
  quotation.currentAmount = numericAmount;
  quotation.status = 'negotiating';
  quotation.lastActionBy = senderRole;
  quotation.negotiationHistory.push({
    senderRole,
    sender: req.user._id,
    amount: numericAmount,
    message: message || `Counter-offer of ₹${numericAmount}`,
    action: 'counter_offer',
  });
  await quotation.save();

  const request = quotation.serviceRequest;
  if (request && ['open', 'quoted'].includes(request.status)) {
    request.status = 'negotiating';
    request.statusHistory.push({
      status: 'negotiating',
      note: `${senderRole === 'customer' ? 'Customer' : 'Worker'} proposed ₹${numericAmount}`,
      changedBy: req.user._id,
    });
    await request.save();
  }

  const notifyTarget = isCustomer ? quotation.worker : quotation.customer;
  await notifyUser({
    userId: notifyTarget,
    type: 'negotiation',
    title: 'Price Negotiation Update',
    message: `${req.user.name} proposed ₹${numericAmount} for "${request ? request.title : 'Service Request'}".`,
    link: `/requests/${quotation.serviceRequest._id}`,
  });

  const populated = await Quotation.findById(quotation._id)
    .populate('worker', 'name email phone')
    .populate('workerProfile', 'specialization experienceYears ratingAvg ratingCount isVerified location');

  return res.json({ quotation: populated });
});

exports.acceptQuotation = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id).populate('serviceRequest');
  if (!quotation) {
    return res.status(404).json({ message: 'Quotation not found.' });
  }

  const isCustomer = quotation.customer.equals(req.user._id);
  const isWorker = quotation.worker.equals(req.user._id);
  if (!isCustomer && !isWorker) {
    return res.status(403).json({ message: 'Not authorized to accept this quotation.' });
  }
  if (!['pending', 'negotiating'].includes(quotation.status)) {
    return res.status(400).json({ message: 'This quotation is already finalized or closed.' });
  }

  // Worker can accept customer's counter-offer; Customer can accept any active quote to confirm booking
  if (isWorker && quotation.lastActionBy !== 'customer') {
    return res.status(400).json({
      message: 'Waiting for customer response on your current quotation.',
    });
  }

  const request = await ServiceRequest.findById(quotation.serviceRequest._id);
  if (!request || !['open', 'quoted', 'negotiating'].includes(request.status)) {
    return res.status(400).json({ message: 'Service request has already been assigned.' });
  }

  const agreedAmount = quotation.currentAmount;
  const scheduledDate = req.body.scheduledDate
    ? new Date(req.body.scheduledDate)
    : quotation.proposedDate || request.preferredDate;
  const scheduledTimeSlot =
    req.body.scheduledTimeSlot || quotation.proposedTimeSlot || request.preferredTimeSlot;

  quotation.status = 'accepted';
  quotation.agreedAmount = agreedAmount;
  quotation.negotiationHistory.push({
    senderRole: isCustomer ? 'customer' : 'worker',
    sender: req.user._id,
    amount: agreedAmount,
    message: 'Accepted final service charge and confirmed booking.',
    action: 'accept',
  });
  await quotation.save();

  // Reject competing quotations
  await Quotation.updateMany(
    {
      serviceRequest: request._id,
      _id: { $ne: quotation._id },
      status: { $in: ['pending', 'negotiating'] },
    },
    { status: 'rejected' }
  );

  request.status = 'confirmed';
  request.assignedWorker = quotation.worker;
  request.selectedQuotation = quotation._id;
  request.statusHistory.push({
    status: 'confirmed',
    note: `Booking confirmed at ₹${agreedAmount}`,
    changedBy: req.user._id,
  });
  await request.save();

  const platformFee = Math.round(agreedAmount * 0.025);
  const booking = await Booking.create({
    serviceRequest: request._id,
    quotation: quotation._id,
    customer: request.customer,
    worker: quotation.worker,
    category: request.category,
    scheduledDate,
    scheduledTimeSlot,
    serviceAddress: `${request.location.address}, ${request.location.city}`,
    agreedAmount,
    platformFee,
    finalAmount: agreedAmount + platformFee,
    status: 'confirmed',
    timeline: [
      {
        status: 'confirmed',
        note: `Booking confirmed for ₹${agreedAmount} (+ ₹${platformFee} platform protection fee)`,
        updatedBy: req.user._id,
      },
    ],
  });

  const counterparty = isCustomer ? quotation.worker : quotation.customer;
  await notifyUser({
    userId: counterparty,
    type: 'booking',
    title: 'Booking Confirmed!',
    message: `Booking ${booking.bookingNumber} is confirmed for "${request.title}" at ₹${agreedAmount}.`,
    link: `/requests/${request._id}`,
    sendEmail: true,
    emailSubject: `SkillLink Booking Confirmed — ${booking.bookingNumber}`,
  });

  return res.json({ quotation, booking, request });
});

exports.rejectQuotation = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation) {
    return res.status(404).json({ message: 'Quotation not found.' });
  }
  const isCustomer = quotation.customer.equals(req.user._id);
  const isWorker = quotation.worker.equals(req.user._id);
  if (!isCustomer && !isWorker) {
    return res.status(403).json({ message: 'Not authorized.' });
  }
  if (!['pending', 'negotiating'].includes(quotation.status)) {
    return res.status(400).json({ message: 'Quotation cannot be rejected in its current state.' });
  }

  const nextStatus = isWorker ? 'withdrawn' : 'rejected';
  quotation.status = nextStatus;
  quotation.negotiationHistory.push({
    senderRole: isCustomer ? 'customer' : 'worker',
    sender: req.user._id,
    amount: quotation.currentAmount,
    message: req.body.reason || (isWorker ? 'Quotation withdrawn by worker' : 'Quotation declined by customer'),
    action: isWorker ? 'withdraw' : 'reject',
  });
  await quotation.save();

  const counterparty = isCustomer ? quotation.worker : quotation.customer;
  await notifyUser({
    userId: counterparty,
    type: 'quotation',
    title: isWorker ? 'Quotation Withdrawn' : 'Quotation Declined',
    message: `A quotation of ₹${quotation.currentAmount} was ${nextStatus}.`,
    link: `/requests/${quotation.serviceRequest}`,
  });

  return res.json({ quotation });
});
