const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const Category = require('../models/Category');
const { signToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { resolveCityCoordinates } = require('../utils/geo');
const { notifyUser } = require('../utils/notify');

async function buildAuthPayload(user) {
  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    avatar: user.avatar,
    location: user.location,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  let workerProfile = null;
  if (user.role === 'worker') {
    workerProfile = await WorkerProfile.findOne({ user: user._id }).populate(
      'categories',
      'name slug icon'
    );
  }

  return {
    token: signToken(user),
    user: safeUser,
    workerProfile,
  };
}

exports.registerCustomer = asyncHandler(async (req, res) => {
  const { name, email, password, phone, location = {} } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }

  const exists = await User.findOne({ email: email.toLowerCase().trim() });
  if (exists) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const coords =
    location.coordinates && typeof location.coordinates.lat === 'number'
      ? location.coordinates
      : resolveCityCoordinates(location.city);

  const user = await User.create({
    name,
    email,
    password,
    role: 'customer',
    phone: phone || '',
    location: {
      address: location.address || '',
      area: location.area || '',
      city: location.city || 'Hyderabad',
      state: location.state || '',
      pincode: location.pincode || '',
      coordinates: coords,
    },
  });

  await notifyUser({
    userId: user._id,
    type: 'auth',
    title: 'Welcome to SkillLink!',
    message: 'Your customer account is active. Browse verified workers or post a service request.',
    link: '/workers',
    sendEmail: true,
    emailSubject: 'Welcome to SkillLink — Customer Account Ready',
  });

  const payload = await buildAuthPayload(user);
  return res.status(201).json(payload);
});

exports.registerWorker = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    specialization,
    bio,
    categories = [],
    skills = [],
    experienceYears = 0,
    hourlyRate = 400,
    visitCharge = 150,
    serviceRadiusKm = 15,
    location = {},
    availability = {},
  } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }
  if (!specialization) {
    return res.status(400).json({ message: 'Professional specialization is required.' });
  }

  const exists = await User.findOne({ email: email.toLowerCase().trim() });
  if (exists) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const city = location.city || 'Hyderabad';
  const coords =
    location.coordinates && typeof location.coordinates.lat === 'number'
      ? location.coordinates
      : resolveCityCoordinates(city);

  const user = await User.create({
    name,
    email,
    password,
    role: 'worker',
    phone: phone || '',
    location: {
      address: location.address || '',
      area: location.area || '',
      city,
      state: location.state || '',
      pincode: location.pincode || '',
      coordinates: coords,
    },
  });

  let categoryIds = Array.isArray(categories) ? categories.filter(Boolean) : [];
  if (categoryIds.length === 0) {
    const defaultCat = await Category.findOne({ isActive: true });
    if (defaultCat) categoryIds = [defaultCat._id];
  }

  const normalizedSkills = Array.isArray(skills)
    ? skills.map((s) => String(s).trim()).filter(Boolean)
    : String(skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  await WorkerProfile.create({
    user: user._id,
    specialization,
    bio: bio || '',
    categories: categoryIds,
    skills: normalizedSkills,
    experienceYears: Number(experienceYears) || 0,
    hourlyRate: Number(hourlyRate) || 400,
    visitCharge: Number(visitCharge) || 150,
    location: {
      address: location.address || '',
      area: location.area || '',
      city,
      state: location.state || '',
      pincode: location.pincode || '',
      coordinates: coords,
    },
    serviceRadiusKm: Number(serviceRadiusKm) || 15,
    contactInfo: {
      phone: phone || '',
      email: user.email,
      whatsapp: phone || '',
    },
    availability: {
      status: availability.status || 'available',
      workingDays: availability.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      startTime: availability.startTime || '08:00',
      endTime: availability.endTime || '20:00',
      emergencyAvailable: Boolean(availability.emergencyAvailable),
    },
    verificationStatus: 'unverified',
    isVerified: false,
  });

  await notifyUser({
    userId: user._id,
    type: 'auth',
    title: 'Welcome to SkillLink Pro!',
    message: 'Complete your profile and upload verification documents to unlock verified worker opportunities.',
    link: '/worker/profile',
    sendEmail: true,
    emailSubject: 'Welcome to SkillLink — Submit Verification Documents',
  });

  const payload = await buildAuthPayload(user);
  return res.status(201).json(payload);
});

exports.register = asyncHandler(async (req, res) => {
  const role = req.body.role || 'customer';
  if (role === 'admin') {
    return res.status(403).json({
      message: 'Public administrator registration is disabled for security.',
    });
  }
  if (role === 'worker') {
    return exports.registerWorker(req, res);
  }
  return exports.registerCustomer(req, res);
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password, expectedRole } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  if (!user.isActive) {
    return res.status(403).json({
      message: 'Account suspended. Please contact an administrator.',
    });
  }
  if (expectedRole && user.role !== expectedRole) {
    return res.status(403).json({
      message: `This account is registered as "${user.role}". Please sign in via the ${user.role} login option.`,
    });
  }

  user.lastLogin = new Date();
  await user.save();

  const payload = await buildAuthPayload(user);
  return res.json(payload);
});

exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const payload = await buildAuthPayload(user);
  return res.json({ user: payload.user, workerProfile: payload.workerProfile });
});

exports.updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  const { name, phone, location, currentPassword, newPassword } = req.body;

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (location) {
    const city = location.city !== undefined ? location.city : user.location?.city;
    const coords =
      location.coordinates && typeof location.coordinates.lat === 'number'
        ? location.coordinates
        : resolveCityCoordinates(city, user.location?.coordinates);
    user.location = {
      address: location.address ?? user.location?.address ?? '',
      area: location.area ?? user.location?.area ?? '',
      city: city || '',
      state: location.state ?? user.location?.state ?? '',
      pincode: location.pincode ?? user.location?.pincode ?? '',
      coordinates: coords,
    };
  }

  if (newPassword) {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    user.password = newPassword;
  }

  await user.save();
  const payload = await buildAuthPayload(user);
  return res.json({ user: payload.user, workerProfile: payload.workerProfile });
});
