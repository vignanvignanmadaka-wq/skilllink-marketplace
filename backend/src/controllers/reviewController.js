const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');
const { asyncHandler } = require('../middleware/error');
const { notifyUser } = require('../utils/notify');

async function recomputeWorkerRating(workerId) {
  const stats = await Review.aggregate([
    { $match: { worker: new mongoose.Types.ObjectId(workerId) } },
    {
      $group: {
        _id: '$worker',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const ratingAvg = stats.length ? Number(stats[0].avgRating.toFixed(1)) : 0;
  const ratingCount = stats.length ? stats[0].count : 0;

  await WorkerProfile.findOneAndUpdate(
    { user: workerId },
    { ratingAvg, ratingCount }
  );
}

exports.createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment, tags = [] } = req.body;
  if (!bookingId || !rating || !comment) {
    return res.status(400).json({ message: 'Booking ID, star rating, and comment are required.' });
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }
  if (!booking.customer.equals(req.user._id)) {
    return res.status(403).json({ message: 'Only the customer can review this booking.' });
  }
  if (booking.status !== 'completed') {
    return res.status(400).json({ message: 'Reviews can only be submitted after job completion.' });
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) {
    return res.status(409).json({ message: 'You have already reviewed this booking.' });
  }

  const review = await Review.create({
    booking: booking._id,
    serviceRequest: booking.serviceRequest,
    customer: req.user._id,
    worker: booking.worker,
    rating: Number(rating),
    comment,
    tags: Array.isArray(tags) ? tags : [],
  });

  booking.isReviewed = true;
  await booking.save();

  await recomputeWorkerRating(booking.worker);

  await notifyUser({
    userId: booking.worker,
    type: 'review',
    title: `New ${rating}-Star Review Received`,
    message: `${req.user.name} left a ${rating}★ review on booking ${booking.bookingNumber}.`,
    link: `/requests/${booking.serviceRequest}`,
  });

  const populated = await Review.findById(review._id).populate('customer', 'name avatar');
  return res.status(201).json({ review: populated });
});

exports.replyToReview = asyncHandler(async (req, res) => {
  const { workerReply } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ message: 'Review not found.' });
  }
  if (!review.worker.equals(req.user._id)) {
    return res.status(403).json({ message: 'Only the reviewed worker can reply.' });
  }
  review.workerReply = workerReply || '';
  await review.save();
  return res.json({ review });
});

exports.getWorkerReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ worker: req.params.workerId })
    .populate('customer', 'name avatar')
    .sort({ createdAt: -1 });
  res.json({ reviews });
});
