const mongoose = require('mongoose');

const negotiationEntrySchema = new mongoose.Schema(
  {
    senderRole: {
      type: String,
      enum: ['worker', 'customer'],
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    message: {
      type: String,
      default: '',
    },
    action: {
      type: String,
      enum: ['initial_quote', 'counter_offer', 'accept', 'reject', 'withdraw'],
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const quotationSchema = new mongoose.Schema(
  {
    serviceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      required: true,
      index: true,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkerProfile',
      default: null,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    initialAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    currentAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    agreedAmount: {
      type: Number,
      default: null,
    },
    estimatedDuration: {
      type: String,
      default: '2-3 hours',
    },
    proposedDate: {
      type: Date,
      default: null,
    },
    proposedTimeSlot: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      default: '',
    },
    materialsIncluded: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['pending', 'negotiating', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending',
      index: true,
    },
    lastActionBy: {
      type: String,
      enum: ['worker', 'customer'],
      default: 'worker',
    },
    negotiationHistory: [negotiationEntrySchema],
  },
  { timestamps: true }
);

quotationSchema.index({ serviceRequest: 1, worker: 1 }, { unique: true });

module.exports = mongoose.model('Quotation', quotationSchema);
