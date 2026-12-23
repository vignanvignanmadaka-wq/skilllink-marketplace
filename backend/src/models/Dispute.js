const mongoose = require('mongoose');

const disputeMessageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderRole: { type: String, required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const disputeSchema = new mongoose.Schema(
  {
    disputeCode: {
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
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reason: {
      type: String,
      enum: [
        'work_quality',
        'pricing_discrepancy',
        'no_show',
        'delay',
        'behavior',
        'payment_issue',
        'other',
      ],
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Please describe the dispute clearly'],
      maxlength: 2000,
    },
    requestedResolution: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['open', 'under_review', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    adminRemarks: {
      type: String,
      default: '',
    },
    resolutionOutcome: {
      type: String,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    messages: [disputeMessageSchema],
  },
  { timestamps: true }
);

disputeSchema.pre('validate', function preValidate(next) {
  if (!this.disputeCode) {
    const suffix = Math.floor(10000 + Math.random() * 90000);
    this.disputeCode = `DSP-${new Date().getFullYear()}-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Dispute', disputeSchema);
