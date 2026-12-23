const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    serviceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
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
    method: {
      type: String,
      enum: ['razorpay', 'cash'],
      required: true,
    },
    baseAmount: {
      type: Number,
      required: true,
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
    taxAmount: {
      type: Number,
      default: 0,
    },
    totalPaid: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type: String,
      enum: ['created', 'pending_cash', 'paid', 'failed', 'refunded'],
      default: 'created',
      index: true,
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
    razorpaySignature: {
      type: String,
      default: '',
    },
    isSimulated: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    cashConfirmedByWorkerAt: {
      type: Date,
      default: null,
    },
    receiptEmailSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

paymentSchema.pre('validate', function preValidate(next) {
  if (!this.invoiceNumber) {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    this.invoiceNumber = `INV-SL-${new Date().getFullYear()}-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);
