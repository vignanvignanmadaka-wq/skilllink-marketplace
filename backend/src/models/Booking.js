const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: {
      type: String,
      unique: true,
      required: true,
    },
    serviceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      required: true,
      unique: true,
    },
    quotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    scheduledDate: {
      type: Date,
      required: true,
    },
    scheduledTimeSlot: {
      type: String,
      required: true,
    },
    serviceAddress: {
      type: String,
      required: true,
    },
    agreedAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    promoCode: {
      type: String,
      default: '',
    },
    discountAmount: {
      type: Number,
      default: 0,
    },
    platformFee: {
      type: Number,
      default: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['confirmed', 'scheduled', 'in_progress', 'completed', 'cancelled', 'disputed'],
      default: 'confirmed',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending_cash', 'paid', 'refunded'],
      default: 'unpaid',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['razorpay', 'cash', null],
      default: null,
    },
    completionNotes: {
      type: String,
      default: '',
    },
    timeline: [timelineSchema],
    isReviewed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

bookingSchema.pre('validate', function preValidate(next) {
  if (!this.bookingNumber) {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    this.bookingNumber = `BK-${new Date().getFullYear()}-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
