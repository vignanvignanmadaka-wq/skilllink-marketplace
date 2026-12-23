const mongoose = require('mongoose');

const verificationDocSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      required: true,
      enum: ['national_id', 'trade_license', 'skill_certificate', 'address_proof', 'other'],
    },
    docTitle: { type: String, default: '' },
    docNumber: { type: String, required: true, trim: true },
    fileUrl: { type: String, default: '' },
    originalName: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const workerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
      maxlength: 140,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 1200,
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    skills: {
      type: [String],
      default: [],
      index: true,
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
      max: 60,
    },
    hourlyRate: {
      type: Number,
      default: 400,
      min: 0,
    },
    visitCharge: {
      type: Number,
      default: 150,
      min: 0,
    },
    location: {
      address: { type: String, default: '' },
      area: { type: String, default: '' },
      city: { type: String, required: true, trim: true, index: true },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
      coordinates: {
        lat: { type: Number, default: 17.385 },
        lng: { type: Number, default: 78.4867 },
      },
      geoPoint: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [78.4867, 17.385] },
      },
    },
    serviceRadiusKm: {
      type: Number,
      default: 15,
      min: 1,
      max: 150,
    },
    contactInfo: {
      phone: { type: String, default: '' },
      alternatePhone: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    availability: {
      status: {
        type: String,
        enum: ['available', 'busy', 'offline'],
        default: 'available',
        index: true,
      },
      workingDays: {
        type: [String],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },
      startTime: { type: String, default: '08:00' },
      endTime: { type: String, default: '20:00' },
      emergencyAvailable: { type: Boolean, default: false },
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'approved', 'rejected'],
      default: 'unverified',
      index: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    verificationDocs: [verificationDocSchema],
    verificationNotes: {
      type: String,
      default: '',
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    certifications: {
      type: [String],
      default: [],
    },
    languages: {
      type: [String],
      default: ['English', 'Hindi'],
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    completedJobs: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

workerProfileSchema.index({ 'location.geoPoint': '2dsphere' });
workerProfileSchema.index({
  specialization: 'text',
  bio: 'text',
  skills: 'text',
  'location.city': 'text',
  'location.area': 'text',
});

workerProfileSchema.pre('save', function preSave(next) {
  if (
    this.location &&
    this.location.coordinates &&
    typeof this.location.coordinates.lat === 'number' &&
    typeof this.location.coordinates.lng === 'number'
  ) {
    this.location.geoPoint = {
      type: 'Point',
      coordinates: [this.location.coordinates.lng, this.location.coordinates.lat],
    };
  }
  this.isVerified = this.verificationStatus === 'approved';
  next();
});

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);
