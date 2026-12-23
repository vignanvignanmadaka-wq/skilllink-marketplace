const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const ServiceRequest = require('../models/ServiceRequest');
const WorkerProfile = require('../models/WorkerProfile');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Dispute = require('../models/Dispute');
const { asyncHandler } = require('../middleware/error');
const { notifyUser } = require('../utils/notify');

const ALLOWED_TRANSITIONS = {
  confirmed: ['scheduled', 'in_progress', 'cancelled'],
  scheduled: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'disputed'],
  completed: ['disputed'],
  disputed: ['completed'],
  cancelled: [],
};

exports.getMyBookings = asyncHandler(async (req, res) => {
  const { status, paymentStatus } = req.query;
  const roleFilter =
    req.user.role === 'worker'
      ? { worker: req.user._id }
      : req.user.role === 'customer'
      ? { customer: req.user._id }
      : {};

  const match = { ...roleFilter };
  if (status && status !== 'all') match.status = status;
  if (paymentStatus && paymentStatus !== 'all') match.paymentStatus = paymentStatus;

  const bookings = await Booking.find(match)
    .populate('customer', 'name email phone')
    .populate('worker', 'name email phone')
    .populate('category', 'name icon')
    .populate('serviceRequest', 'title requestCode location')
    .sort({ createdAt: -1 });

  const bookingIds = bookings.map((b) => b._id);
  const [payments, reviews, disputes] = await Promise.all([
    Payment.find({ booking: { $in: bookingIds } }),
    Review.find({ booking: { $in: bookingIds } }),
    Dispute.find({ booking: { $in: bookingIds } }),
  ]);

  const payMap = new Map(payments.map((p) => [p.booking.toString(), p]));
  const revMap = new Map(reviews.map((r) => [r.booking.toString(), r]));
  const dispMap = new Map(disputes.map((d) => [d.booking.toString(), d]));

  const enriched = bookings.map((b) => ({
    ...b.toObject(),
    payment: payMap.get(b._id.toString()) || null,
    review: revMap.get(b._id.toString()) || null,
    dispute: dispMap.get(b._id.toString()) || null,
  }));

  res.json({ bookings: enriched });
});

exports.getBookingById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid booking ID.' });
  }
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'name email phone location')
    .populate('worker', 'name email phone location')
    .populate('category', 'name icon')
    .populate('serviceRequest');

  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }

  const isParty =
    booking.customer._id.equals(req.user._id) ||
    booking.worker._id.equals(req.user._id) ||
    req.user.role === 'admin';
  if (!isParty) {
    return res.status(403).json({ message: 'Access denied.' });
  }

  const [payment, review, dispute] = await Promise.all([
    Payment.findOne({ booking: booking._id }).sort({ createdAt: -1 }),
    Review.findOne({ booking: booking._id }),
    Dispute.findOne({ booking: booking._id }),
  ]);

  return res.json({ booking, payment, review, dispute });
});

exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, note = '', scheduledDate, scheduledTimeSlot } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }

  const isCustomer = booking.customer.equals(req.user._id);
  const isWorker = booking.worker.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isCustomer && !isWorker && !isAdmin) {
    return res.status(403).json({ message: 'Not authorized to update booking status.' });
  }

  const allowed = ALLOWED_TRANSITIONS[booking.status] || [];
  if (!allowed.includes(status) && !isAdmin) {
    return res.status(400).json({
      message: `Cannot transition booking from "${booking.status}" to "${status}".`,
    });
  }

  // Only worker or admin can mark scheduled, in_progress, or completed
  if (['scheduled', 'in_progress', 'completed'].includes(status) && !isWorker && !isAdmin) {
    return res.status(403).json({
      message: 'Only the assigned worker or an administrator can advance work progress.',
    });
  }

  booking.status = status;
  if (scheduledDate) booking.scheduledDate = new Date(scheduledDate);
  if (scheduledTimeSlot) booking.scheduledTimeSlot = scheduledTimeSlot;
  if (status === 'completed' && note) booking.completionNotes = note;

  booking.timeline.push({
    status,
    note: note || `Status updated to ${status.replace('_', ' ')}`,
    updatedBy: req.user._id,
  });
  await booking.save();

  const request = await ServiceRequest.findById(booking.serviceRequest);
  if (request) {
    request.status = status;
    request.statusHistory.push({
      status,
      note: note || `Booking updated to ${status.replace('_', ' ')}`,
      changedBy: req.user._id,
    });
    await request.save();
  }

  if (status === 'completed') {
    await WorkerProfile.findOneAndUpdate(
      { user: booking.worker },
      { $inc: { completedJobs: 1 } }
    );
  }

  const counterparty = isCustomer ? booking.worker : booking.customer;
  await notifyUser({
    userId: counterparty,
    type: 'booking',
    title: `Job Status: ${status.replace('_', ' ').toUpperCase()}`,
    message: `Booking ${booking.bookingNumber} is now "${status.replace('_', ' ')}". ${note}`,
    link: `/requests/${booking.serviceRequest}`,
    sendEmail: ['in_progress', 'completed', 'cancelled'].includes(status),
  });

  return res.json({ booking });
});
