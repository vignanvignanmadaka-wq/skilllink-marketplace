const Dispute = require('../models/Dispute');
const Booking = require('../models/Booking');
const ServiceRequest = require('../models/ServiceRequest');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/error');
const { notifyUser } = require('../utils/notify');

exports.createDispute = asyncHandler(async (req, res) => {
  const { bookingId, reason, description, requestedResolution = '' } = req.body;
  if (!bookingId || !reason || !description) {
    return res.status(400).json({ message: 'Booking ID, reason, and description are required.' });
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }

  const isCustomer = booking.customer.equals(req.user._id);
  const isWorker = booking.worker.equals(req.user._id);
  if (!isCustomer && !isWorker) {
    return res.status(403).json({ message: 'Only booking participants can raise a dispute.' });
  }

  const existing = await Dispute.findOne({ booking: booking._id, status: { $in: ['open', 'under_review'] } });
  if (existing) {
    return res.status(409).json({ message: 'An active dispute already exists for this booking.' });
  }

  const againstUser = isCustomer ? booking.worker : booking.customer;
  const dispute = await Dispute.create({
    booking: booking._id,
    serviceRequest: booking.serviceRequest,
    raisedBy: req.user._id,
    againstUser,
    reason,
    description,
    requestedResolution,
    status: 'open',
    messages: [
      {
        sender: req.user._id,
        senderRole: req.user.role,
        content: description,
      },
    ],
  });

  booking.status = 'disputed';
  booking.timeline.push({
    status: 'disputed',
    note: `Dispute ${dispute.disputeCode} raised (${reason.replace('_', ' ')})`,
    updatedBy: req.user._id,
  });
  await booking.save();

  await ServiceRequest.findByIdAndUpdate(booking.serviceRequest, {
    status: 'disputed',
    $push: {
      statusHistory: {
        status: 'disputed',
        note: `Dispute ${dispute.disputeCode} opened`,
        changedBy: req.user._id,
      },
    },
  });

  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all([
    notifyUser({
      userId: againstUser,
      type: 'dispute',
      title: `Dispute Opened: ${dispute.disputeCode}`,
      message: `${req.user.name} raised a dispute regarding booking ${booking.bookingNumber}.`,
      link: `/disputes`,
      sendEmail: true,
    }),
    ...admins.map((admin) =>
      notifyUser({
        userId: admin._id,
        type: 'dispute',
        title: `New Dispute ${dispute.disputeCode}`,
        message: `${req.user.name} raised a ${reason.replace('_', ' ')} dispute for booking ${booking.bookingNumber}.`,
        link: '/admin',
      })
    ),
  ]);

  const populated = await Dispute.findById(dispute._id)
    .populate('booking', 'bookingNumber agreedAmount finalAmount status')
    .populate('raisedBy', 'name email role')
    .populate('againstUser', 'name email role');

  return res.status(201).json({ dispute: populated });
});

exports.getMyDisputes = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ raisedBy: req.user._id }, { againstUser: req.user._id }] };

  const disputes = await Dispute.find(filter)
    .populate('booking', 'bookingNumber agreedAmount finalAmount status serviceAddress')
    .populate('serviceRequest', 'title requestCode')
    .populate('raisedBy', 'name email role')
    .populate('againstUser', 'name email role')
    .populate('messages.sender', 'name role')
    .sort({ createdAt: -1 });

  res.json({ disputes });
});

exports.addDisputeMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ message: 'Message content is required.' });
  }

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) {
    return res.status(404).json({ message: 'Dispute not found.' });
  }

  const isAllowed =
    dispute.raisedBy.equals(req.user._id) ||
    dispute.againstUser.equals(req.user._id) ||
    req.user.role === 'admin';
  if (!isAllowed) {
    return res.status(403).json({ message: 'Not authorized to respond to this dispute.' });
  }

  dispute.messages.push({
    sender: req.user._id,
    senderRole: req.user.role,
    content: content.trim(),
  });
  await dispute.save();

  const otherParties = [dispute.raisedBy, dispute.againstUser].filter(
    (id) => !id.equals(req.user._id)
  );
  await Promise.all(
    otherParties.map((uid) =>
      notifyUser({
        userId: uid,
        type: 'dispute',
        title: `Update on Dispute ${dispute.disputeCode}`,
        message: `${req.user.name} posted an update: "${content.trim().slice(0, 100)}"`,
        link: '/disputes',
      })
    )
  );

  const populated = await Dispute.findById(dispute._id)
    .populate('booking', 'bookingNumber agreedAmount finalAmount status')
    .populate('serviceRequest', 'title requestCode')
    .populate('raisedBy', 'name email role')
    .populate('againstUser', 'name email role')
    .populate('messages.sender', 'name role');

  return res.json({ dispute: populated });
});
