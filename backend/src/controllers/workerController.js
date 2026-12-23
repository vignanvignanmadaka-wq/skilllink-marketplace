const mongoose = require('mongoose');
const WorkerProfile = require('../models/WorkerProfile');
const Review = require('../models/Review');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/error');
const { haversineDistanceKm, resolveCityCoordinates } = require('../utils/geo');
const { notifyUser } = require('../utils/notify');

exports.discoverWorkers = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    skill,
    city,
    lat,
    lng,
    radiusKm,
    withinWorkerRadius,
    minExp,
    minRating,
    availability,
    verifiedOnly,
    maxRate,
    sort = 'rating',
  } = req.query;

  const matchStage = {};

  if (category && mongoose.Types.ObjectId.isValid(category)) {
    matchStage.categories = new mongoose.Types.ObjectId(category);
  }
  if (skill) {
    matchStage.skills = { $regex: new RegExp(skill.trim(), 'i') };
  }
  if (city) {
    matchStage.$or = [
      { 'location.city': { $regex: new RegExp(city.trim(), 'i') } },
      { 'location.area': { $regex: new RegExp(city.trim(), 'i') } },
    ];
  }
  if (minExp !== undefined && minExp !== '') {
    matchStage.experienceYears = { $gte: Number(minExp) || 0 };
  }
  if (minRating !== undefined && minRating !== '') {
    matchStage.ratingAvg = { $gte: Number(minRating) || 0 };
  }
  if (maxRate !== undefined && maxRate !== '') {
    matchStage.hourlyRate = { $lte: Number(maxRate) || 99999 };
  }
  if (availability && availability !== 'all') {
    matchStage['availability.status'] = availability;
  }
  if (verifiedOnly === 'true') {
    matchStage.isVerified = true;
  }

  const pipeline = [
    { $match: matchStage },
    {
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        as: 'userDoc',
      },
    },
    { $unwind: '$userDoc' },
    { $match: { 'userDoc.isActive': true, 'userDoc.role': 'worker' } },
    {
      $lookup: {
        from: 'categories',
        localField: 'categories',
        foreignField: '_id',
        as: 'categoryDocs',
      },
    },
  ];

  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    pipeline.push({
      $match: {
        $or: [
          { specialization: { $regex: regex } },
          { bio: { $regex: regex } },
          { skills: { $regex: regex } },
          { 'userDoc.name': { $regex: regex } },
          { 'location.city': { $regex: regex } },
          { 'location.area': { $regex: regex } },
          { 'categoryDocs.name': { $regex: regex } },
        ],
      },
    });
  }

  pipeline.push({
    $project: {
      specialization: 1,
      bio: 1,
      skills: 1,
      experienceYears: 1,
      hourlyRate: 1,
      visitCharge: 1,
      location: 1,
      serviceRadiusKm: 1,
      contactInfo: 1,
      availability: 1,
      verificationStatus: 1,
      isVerified: 1,
      certifications: 1,
      languages: 1,
      ratingAvg: 1,
      ratingCount: 1,
      completedJobs: 1,
      createdAt: 1,
      user: {
        _id: '$userDoc._id',
        name: '$userDoc.name',
        email: '$userDoc.email',
        phone: '$userDoc.phone',
        avatar: '$userDoc.avatar',
      },
      categories: {
        $map: {
          input: '$categoryDocs',
          as: 'cat',
          in: { _id: '$$cat._id', name: '$$cat.name', slug: '$$cat.slug', icon: '$$cat.icon' },
        },
      },
    },
  });

  const rawWorkers = await WorkerProfile.aggregate(pipeline);

  const searchLat = lat ? Number(lat) : null;
  const searchLng = lng ? Number(lng) : null;
  const hasCoords = Number.isFinite(searchLat) && Number.isFinite(searchLng);

  let workers = rawWorkers.map((w) => {
    const wLat = w.location?.coordinates?.lat;
    const wLng = w.location?.coordinates?.lng;
    const distanceKm =
      hasCoords && typeof wLat === 'number' && typeof wLng === 'number'
        ? haversineDistanceKm(searchLat, searchLng, wLat, wLng)
        : null;

    const withinServiceRadius =
      distanceKm === null ? true : distanceKm <= (w.serviceRadiusKm || 15);

    return {
      ...w,
      distanceKm,
      withinServiceRadius,
    };
  });

  if (hasCoords && radiusKm) {
    const maxDist = Number(radiusKm);
    if (Number.isFinite(maxDist) && maxDist > 0) {
      workers = workers.filter((w) => w.distanceKm !== null && w.distanceKm <= maxDist);
    }
  }
  if (hasCoords && withinWorkerRadius === 'true') {
    workers = workers.filter((w) => w.withinServiceRadius);
  }

  workers.sort((a, b) => {
    switch (sort) {
      case 'experience':
        return (b.experienceYears || 0) - (a.experienceYears || 0);
      case 'rate_asc':
        return (a.hourlyRate || 0) - (b.hourlyRate || 0);
      case 'rate_desc':
        return (b.hourlyRate || 0) - (a.hourlyRate || 0);
      case 'completed':
        return (b.completedJobs || 0) - (a.completedJobs || 0);
      case 'distance':
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      case 'rating':
      default:
        if ((b.isVerified ? 1 : 0) !== (a.isVerified ? 1 : 0)) {
          return (b.isVerified ? 1 : 0) - (a.isVerified ? 1 : 0);
        }
        return (b.ratingAvg || 0) - (a.ratingAvg || 0);
    }
  });

  res.json({ count: workers.length, workers });
});

exports.getWorkerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid worker ID.' });
  }

  const profile = await WorkerProfile.findOne({
    $or: [{ _id: id }, { user: id }],
  })
    .populate('user', 'name email phone avatar isActive createdAt')
    .populate('categories', 'name slug icon description');

  if (!profile || !profile.user || !profile.user.isActive) {
    return res.status(404).json({ message: 'Worker profile not found.' });
  }

  const workerUserId = profile.user._id;
  const [reviews, ratingBreakdownAgg] = await Promise.all([
    Review.find({ worker: workerUserId })
      .populate('customer', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(25),
    Review.aggregate([
      { $match: { worker: workerUserId } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
    ]),
  ]);

  const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const row of ratingBreakdownAgg) {
    ratingBreakdown[row._id] = row.count;
  }

  return res.json({
    worker: profile,
    reviews,
    ratingBreakdown,
  });
});

exports.getMyWorkerProfile = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id })
    .populate('user', 'name email phone avatar')
    .populate('categories', 'name slug icon');

  if (!profile) {
    return res.status(404).json({ message: 'Worker profile not found.' });
  }

  return res.json({ workerProfile: profile });
});

exports.updateMyWorkerProfile = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) {
    return res.status(404).json({ message: 'Worker profile not found.' });
  }

  const {
    specialization,
    bio,
    categories,
    skills,
    experienceYears,
    hourlyRate,
    visitCharge,
    location,
    serviceRadiusKm,
    contactInfo,
    availability,
    certifications,
    languages,
  } = req.body;

  if (specialization !== undefined) profile.specialization = specialization;
  if (bio !== undefined) profile.bio = bio;
  if (Array.isArray(categories)) profile.categories = categories;
  if (skills !== undefined) {
    profile.skills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : String(skills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }
  if (experienceYears !== undefined) profile.experienceYears = Number(experienceYears) || 0;
  if (hourlyRate !== undefined) profile.hourlyRate = Number(hourlyRate) || 0;
  if (visitCharge !== undefined) profile.visitCharge = Number(visitCharge) || 0;
  if (serviceRadiusKm !== undefined) profile.serviceRadiusKm = Number(serviceRadiusKm) || 15;

  if (location) {
    const city = location.city ?? profile.location.city;
    const coords =
      location.coordinates && typeof location.coordinates.lat === 'number'
        ? location.coordinates
        : resolveCityCoordinates(city, profile.location.coordinates);
    profile.location = {
      address: location.address ?? profile.location.address,
      area: location.area ?? profile.location.area,
      city,
      state: location.state ?? profile.location.state,
      pincode: location.pincode ?? profile.location.pincode,
      coordinates: coords,
    };
  }

  if (contactInfo) {
    profile.contactInfo = {
      phone: contactInfo.phone ?? profile.contactInfo.phone,
      alternatePhone: contactInfo.alternatePhone ?? profile.contactInfo.alternatePhone,
      whatsapp: contactInfo.whatsapp ?? profile.contactInfo.whatsapp,
      email: contactInfo.email ?? profile.contactInfo.email,
    };
  }

  if (availability) {
    profile.availability = {
      status: availability.status ?? profile.availability.status,
      workingDays: availability.workingDays ?? profile.availability.workingDays,
      startTime: availability.startTime ?? profile.availability.startTime,
      endTime: availability.endTime ?? profile.availability.endTime,
      emergencyAvailable:
        availability.emergencyAvailable !== undefined
          ? Boolean(availability.emergencyAvailable)
          : profile.availability.emergencyAvailable,
    };
  }

  if (certifications !== undefined) {
    profile.certifications = Array.isArray(certifications)
      ? certifications.filter(Boolean)
      : String(certifications)
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
  }
  if (languages !== undefined) {
    profile.languages = Array.isArray(languages)
      ? languages.filter(Boolean)
      : String(languages)
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean);
  }

  await profile.save();
  const updated = await WorkerProfile.findById(profile._id)
    .populate('user', 'name email phone avatar')
    .populate('categories', 'name slug icon');

  return res.json({ workerProfile: updated });
});

exports.submitVerificationDocument = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) {
    return res.status(404).json({ message: 'Worker profile not found.' });
  }

  const { docType, docTitle, docNumber } = req.body;
  if (!docType || !docNumber) {
    return res.status(400).json({ message: 'Document type and document number are required.' });
  }

  const docEntry = {
    docType,
    docTitle: docTitle || docType.replace('_', ' '),
    docNumber,
    fileUrl: req.file ? `/uploads/${req.file.filename}` : '',
    originalName: req.file ? req.file.originalname : 'digital-declaration',
    uploadedAt: new Date(),
  };

  profile.verificationDocs.push(docEntry);
  profile.verificationStatus = 'pending';
  profile.isVerified = false;
  profile.verificationNotes = 'Verification submitted and awaiting administrator review.';
  await profile.save();

  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      notifyUser({
        userId: admin._id,
        type: 'verification',
        title: 'New Worker Verification Request',
        message: `${req.user.name} submitted verification document (${docEntry.docTitle}) for review.`,
        link: '/admin',
      })
    )
  );

  return res.status(201).json({
    message: 'Verification document submitted for administrator review.',
    workerProfile: profile,
  });
});
