const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const serviceRequestSchema = new mongoose.Schema(
  {
    requestCode: {
      type: String,
      unique: true,
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetWorker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    assignedWorker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Service request title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      maxlength: 2500,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    location: {
      address: { type: String, required: true },
      area: { type: String, default: '' },
      city: { type: String, required: true, index: true },
      pincode: { type: String, default: '' },
      coordinates: {
        lat: { type: Number, default: 17.385 },
        lng: { type: Number, default: 78.4867 },
      },
    },
    preferredDate: {
      type: Date,
      required: true,
    },
    preferredTimeSlot: {
      type: String,
      default: 'Morning (9 AM - 12 PM)',
    },
    budget: {
      min: { type: Number, default: 0 },
      max: { type: Number, required: true },
      currency: { type: String, default: 'INR' },
    },
    urgency: {
      type: String,
      enum: ['standard', 'urgent', 'flexible'],
      default: 'standard',
    },
    additionalRequirements: {
      type: String,
      default: '',
    },
    verifiedOnly: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: [
        'open',
        'quoted',
        'negotiating',
        'confirmed',
        'scheduled',
        'in_progress',
        'completed',
        'cancelled',
        'disputed',
      ],
      default: 'open',
      index: true,
    },
    statusHistory: [statusHistorySchema],
    selectedQuotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null,
    },
  },
  { timestamps: true }
);

serviceRequestSchema.pre('validate', function preValidate(next) {
  if (!this.requestCode) {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    this.requestCode = `REQ-${new Date().getFullYear()}-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);
