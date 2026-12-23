const User = require('../models/User');
const Category = require('../models/Category');
const WorkerProfile = require('../models/WorkerProfile');
const ServiceRequest = require('../models/ServiceRequest');
const Quotation = require('../models/Quotation');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Dispute = require('../models/Dispute');
const PromoCode = require('../models/PromoCode');

async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false, message: 'Database already initialized' };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      WorkerProfile.deleteMany({}),
      ServiceRequest.deleteMany({}),
      Quotation.deleteMany({}),
      Booking.deleteMany({}),
      Payment.deleteMany({}),
      Review.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
      Dispute.deleteMany({}),
      PromoCode.deleteMany({}),
    ]);
  }

  // 1. Service Categories
  const categories = await Category.insertMany([
    {
      name: 'Electrical Services',
      slug: 'electrical-services',
      description: 'Wiring, MCB & breaker panels, inverter setup, ceiling fans, smart switches, and fault diagnosis.',
      icon: 'Zap',
      suggestedMinRate: 350,
      suggestedMaxRate: 1500,
    },
    {
      name: 'Plumbing & Sanitary',
      slug: 'plumbing-sanitary',
      description: 'Leak repairs, pipe fitting, water heater installation, bathroom fixtures, and tank cleaning.',
      icon: 'Droplets',
      suggestedMinRate: 300,
      suggestedMaxRate: 1400,
    },
    {
      name: 'Carpentry & Woodwork',
      slug: 'carpentry-woodwork',
      description: 'Custom cabinetry, door/lock repairs, modular furniture assembly, and wood polishing.',
      icon: 'Hammer',
      suggestedMinRate: 400,
      suggestedMaxRate: 1800,
    },
    {
      name: 'AC & Appliance Repair',
      slug: 'ac-appliance-repair',
      description: 'Split/window AC servicing, gas refill, refrigerator, washing machine, and microwave repair.',
      icon: 'Wind',
      suggestedMinRate: 450,
      suggestedMaxRate: 2000,
    },
    {
      name: 'Painting & Waterproofing',
      slug: 'painting-waterproofing',
      description: 'Interior & exterior wall painting, texture finishes, damp proofing, and putty work.',
      icon: 'Paintbrush',
      suggestedMinRate: 500,
      suggestedMaxRate: 2500,
    },
    {
      name: 'Deep Cleaning & Pest Control',
      slug: 'deep-cleaning-pest-control',
      description: 'Full home sanitization, kitchen degreasing, sofa shampooing, and safe pest treatments.',
      icon: 'Sparkles',
      suggestedMinRate: 600,
      suggestedMaxRate: 3000,
    },
    {
      name: 'Smart Home & IT Networking',
      slug: 'smart-home-it',
      description: 'CCTV installation, Wi-Fi mesh setup, smart locks, video doorbells, and home automation.',
      icon: 'Cpu',
      suggestedMinRate: 500,
      suggestedMaxRate: 2500,
    },
    {
      name: 'Masonry & Tile Work',
      slug: 'masonry-tile-work',
      description: 'Tile replacement, grouting, wall plastering, granite fitting, and balcony waterproofing.',
      icon: 'Layers',
      suggestedMinRate: 500,
      suggestedMaxRate: 2200,
    },
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c]));

  // 2. Users (Admin, Customers, Workers)
  const admin = await User.create({
    name: 'Aarav Kulkarni',
    email: 'admin@skilllink.com',
    password: 'Password123!',
    role: 'admin',
    phone: '+91 98765 00001',
    location: { city: 'Hyderabad', area: 'Banjara Hills', state: 'Telangana', coordinates: { lat: 17.4156, lng: 78.4347 } },
  });

  const customer1 = await User.create({
    name: 'Sneha Sharma',
    email: 'customer@skilllink.com',
    password: 'Password123!',
    role: 'customer',
    phone: '+91 98765 11101',
    location: {
      address: 'Flat 402, Emerald Towers, Madhapur',
      area: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      coordinates: { lat: 17.4483, lng: 78.3915 },
    },
  });

  const customer2 = await User.create({
    name: 'Rohan Mehta',
    email: 'rohan@skilllink.com',
    password: 'Password123!',
    role: 'customer',
    phone: '+91 98765 11102',
    location: {
      address: '24, Indiranagar 100ft Road',
      area: 'Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      coordinates: { lat: 12.9784, lng: 77.6408 },
    },
  });

  const workerUsersData = [
    {
      user: {
        name: 'Rajesh Verma',
        email: 'worker@skilllink.com',
        password: 'Password123!',
        role: 'worker',
        phone: '+91 98490 22001',
        location: { city: 'Hyderabad', area: 'Gachibowli', state: 'Telangana', pincode: '500032', coordinates: { lat: 17.4401, lng: 78.3489 } },
      },
      profile: {
        specialization: 'Licensed Master Electrician & Smart Panel Specialist',
        bio: '10+ years handling residential & commercial wiring, 3-phase load balancing, inverter/UPS backups, and smart switches.',
        categories: [catMap['electrical-services']._id, catMap['smart-home-it']._id],
        skills: ['House Wiring', 'MCB Panel Upgrade', 'Inverter Installation', 'Smart Switches', 'Fault Diagnostics'],
        experienceYears: 10,
        hourlyRate: 450,
        visitCharge: 199,
        location: { address: 'Plot 14, Telecom Nagar, Gachibowli', area: 'Gachibowli', city: 'Hyderabad', state: 'Telangana', pincode: '500032', coordinates: { lat: 17.4401, lng: 78.3489 } },
        serviceRadiusKm: 20,
        contactInfo: { phone: '+91 98490 22001', whatsapp: '+91 98490 22001', email: 'worker@skilllink.com' },
        availability: { status: 'available', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], startTime: '08:00', endTime: '20:30', emergencyAvailable: true },
        verificationStatus: 'approved',
        isVerified: true,
        verificationDocs: [{ docType: 'trade_license', docTitle: 'State Electrical Wireman Permit', docNumber: 'EL-TS-88412', originalName: 'wireman-license.pdf' }],
        verificationNotes: 'Verified valid state electrical contractor permit & Aadhaar ID.',
        verifiedAt: new Date(Date.now() - 25 * 86400000),
        verifiedBy: admin._id,
        certifications: ['Govt Certified Wireman Grade-A', 'Schneider Smart Home Installer'],
        languages: ['English', 'Hindi', 'Telugu'],
        ratingAvg: 4.9,
        ratingCount: 2,
        completedJobs: 48,
      },
    },
    {
      user: {
        name: 'Suresh Nair',
        email: 'suresh.plumbing@skilllink.com',
        password: 'Password123!',
        role: 'worker',
        phone: '+91 98490 22002',
        location: { city: 'Hyderabad', area: 'Kondapur', state: 'Telangana', pincode: '500084', coordinates: { lat: 17.4603, lng: 78.3665 } },
      },
      profile: {
        specialization: 'Senior Plumbing & Pressure Pump Technician',
        bio: 'Expert in concealed pipe leak detection, CPVC/UPVC fittings, geyser setup, and municipal pressure booster systems.',
        categories: [catMap['plumbing-sanitary']._id],
        skills: ['Leak Detection', 'Pipe Fitting', 'Water Heater Setup', 'Bathroom Fixtures', 'Booster Pumps'],
        experienceYears: 8,
        hourlyRate: 400,
        visitCharge: 149,
        location: { address: 'Sri Ram Nagar, Kondapur', area: 'Kondapur', city: 'Hyderabad', state: 'Telangana', pincode: '500084', coordinates: { lat: 17.4603, lng: 78.3665 } },
        serviceRadiusKm: 18,
        contactInfo: { phone: '+91 98490 22002', whatsapp: '+91 98490 22002', email: 'suresh.plumbing@skilllink.com' },
        availability: { status: 'available', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], startTime: '07:30', endTime: '21:00', emergencyAvailable: true },
        verificationStatus: 'approved',
        isVerified: true,
        verificationDocs: [{ docType: 'national_id', docTitle: 'Government Photo ID', docNumber: 'ID-HYD-44921', originalName: 'govt-id.jpg' }],
        verificationNotes: 'Identity and background verification cleared.',
        verifiedAt: new Date(Date.now() - 18 * 86400000),
        verifiedBy: admin._id,
        certifications: ['NSDC Certified Plumbing Technician'],
        languages: ['English', 'Hindi', 'Malayalam', 'Telugu'],
        ratingAvg: 4.7,
        ratingCount: 1,
        completedJobs: 31,
      },
    },
    {
      user: {
        name: 'Vikram Patel',
        email: 'vikram.ac@skilllink.com',
        password: 'Password123!',
        role: 'worker',
        phone: '+91 98490 22003',
        location: { city: 'Hyderabad', area: 'Jubilee Hills', state: 'Telangana', pincode: '500033', coordinates: { lat: 17.4326, lng: 78.4071 } },
      },
      profile: {
        specialization: 'HVAC, Split AC & Home Appliance Specialist',
        bio: 'Certified technician for Inverter Split ACs, VRV units, refrigerator PCB repair, and front-load washing machines.',
        categories: [catMap['ac-appliance-repair']._id],
        skills: ['Split AC Service', 'Gas Refilling', 'Refrigerator PCB', 'Washing Machine Repair', 'Copper Piping'],
        experienceYears: 9,
        hourlyRate: 550,
        visitCharge: 249,
        location: { address: 'Road No 36, Jubilee Hills', area: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana', pincode: '500033', coordinates: { lat: 17.4326, lng: 78.4071 } },
        serviceRadiusKm: 25,
        contactInfo: { phone: '+91 98490 22003', whatsapp: '+91 98490 22003', email: 'vikram.ac@skilllink.com' },
        availability: { status: 'available', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], startTime: '09:00', endTime: '20:00', emergencyAvailable: false },
        verificationStatus: 'approved',
        isVerified: true,
        verificationDocs: [{ docType: 'skill_certificate', docTitle: 'Daikin & LG HVAC Diploma', docNumber: 'HVAC-90321', originalName: 'hvac-cert.pdf' }],
        verificationNotes: 'OEM certifications verified.',
        verifiedAt: new Date(Date.now() - 40 * 86400000),
        verifiedBy: admin._id,
        certifications: ['Authorized Inverter AC Specialist'],
        languages: ['English', 'Hindi', 'Gujarati'],
        ratingAvg: 4.8,
        ratingCount: 1,
        completedJobs: 64,
      },
    },
    {
      user: {
        name: 'Karthik Reddy',
        email: 'karthik.wood@skilllink.com',
        password: 'Password123!',
        role: 'worker',
        phone: '+91 98490 22004',
        location: { city: 'Hyderabad', area: 'Kukatpally', state: 'Telangana', pincode: '500072', coordinates: { lat: 17.4948, lng: 78.3996 } },
      },
      profile: {
        specialization: 'Modular Carpentry & Furniture Restoration',
        bio: 'Precision woodwork for modular kitchens, sliding wardrobes, biometric door locks, and antique furniture polishing.',
        categories: [catMap['carpentry-woodwork']._id],
        skills: ['Modular Kitchens', 'Door & Lock Fitting', 'Wardrobe Hinges', 'Furniture Assembly', 'Wood Polishing'],
        experienceYears: 12,
        hourlyRate: 480,
        visitCharge: 199,
        location: { address: 'KPHB Phase 3, Kukatpally', area: 'Kukatpally', city: 'Hyderabad', state: 'Telangana', pincode: '500072', coordinates: { lat: 17.4948, lng: 78.3996 } },
        serviceRadiusKm: 20,
        contactInfo: { phone: '+91 98490 22004', whatsapp: '+91 98490 22004', email: 'karthik.wood@skilllink.com' },
        availability: { status: 'available', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], startTime: '08:30', endTime: '19:30', emergencyAvailable: false },
        verificationStatus: 'approved',
        isVerified: true,
        verificationDocs: [{ docType: 'national_id', docTitle: 'Aadhaar & Workshop Reg', docNumber: 'ID-KPHB-7712', originalName: 'workshop-id.pdf' }],
        verificationNotes: 'Verified identity and workshop registration.',
        verifiedAt: new Date(Date.now() - 12 * 86400000),
        verifiedBy: admin._id,
        certifications: ['Hettich Modular Hardware Certified'],
        languages: ['English', 'Telugu', 'Hindi'],
        ratingAvg: 4.6,
        ratingCount: 0,
        completedJobs: 27,
      },
    },
    {
      user: {
        name: 'Meera Joshi',
        email: 'meera.paint@skilllink.com',
        password: 'Password123!',
        role: 'worker',
        phone: '+91 98450 33001',
        location: { city: 'Bengaluru', area: 'Koramangala', state: 'Karnataka', pincode: '560034', coordinates: { lat: 12.9352, lng: 77.6245 } },
      },
      profile: {
        specialization: 'Interior Painting, Textures & Waterproofing Lead',
        bio: 'Dust-free mechanized wall painting, damp treatment, waterproof terrace coatings, and designer accent textures.',
        categories: [catMap['painting-waterproofing']._id, catMap['deep-cleaning-pest-control']._id],
        skills: ['Interior Painting', 'Texture Walls', 'Waterproofing', 'Putty & Primer', 'Exterior Coating'],
        experienceYears: 7,
        hourlyRate: 520,
        visitCharge: 199,
        location: { address: '4th Block, Koramangala', area: 'Koramangala', city: 'Bengaluru', state: 'Karnataka', pincode: '560034', coordinates: { lat: 12.9352, lng: 77.6245 } },
        serviceRadiusKm: 22,
        contactInfo: { phone: '+91 98450 33001', whatsapp: '+91 98450 33001', email: 'meera.paint@skilllink.com' },
        availability: { status: 'available', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], startTime: '09:00', endTime: '19:00', emergencyAvailable: false },
        verificationStatus: 'approved',
        isVerified: true,
        verificationDocs: [{ docType: 'skill_certificate', docTitle: 'Asian Paints Certified Pro', docNumber: 'AP-BLR-5530', originalName: 'ap-pro.pdf' }],
        verificationNotes: 'Verified Asian Paints Certified Contractor.',
        verifiedAt: new Date(Date.now() - 30 * 86400000),
        verifiedBy: admin._id,
        certifications: ['Asian Paints Safe Painting Certified'],
        languages: ['English', 'Kannada', 'Hindi', 'Marathi'],
        ratingAvg: 4.9,
        ratingCount: 0,
        completedJobs: 39,
      },
    },
    {
      user: {
        name: 'Priya Menon',
        email: 'priya.smart@skilllink.com',
        password: 'Password123!',
        role: 'worker',
        phone: '+91 98450 33002',
        location: { city: 'Bengaluru', area: 'HSR Layout', state: 'Karnataka', pincode: '560102', coordinates: { lat: 12.9121, lng: 77.6446 } },
      },
      profile: {
        specialization: 'Smart Home, CCTV & Enterprise Wi-Fi Engineer',
        bio: 'Complete home automation, IP CCTV camera cabling & NVR setup, smart locks, and Gigabit mesh networking.',
        categories: [catMap['smart-home-it']._id, catMap['electrical-services']._id],
        skills: ['CCTV Installation', 'Wi-Fi Mesh Setup', 'Smart Locks', 'Video Doorbell', 'Cat6 Cabling'],
        experienceYears: 6,
        hourlyRate: 650,
        visitCharge: 299,
        location: { address: 'Sector 2, HSR Layout', area: 'HSR Layout', city: 'Bengaluru', state: 'Karnataka', pincode: '560102', coordinates: { lat: 12.9121, lng: 77.6446 } },
        serviceRadiusKm: 25,
        contactInfo: { phone: '+91 98450 33002', whatsapp: '+91 98450 33002', email: 'priya.smart@skilllink.com' },
        availability: { status: 'busy', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], startTime: '09:30', endTime: '19:30', emergencyAvailable: false },
        verificationStatus: 'approved',
        isVerified: true,
        verificationDocs: [{ docType: 'trade_license', docTitle: 'Low Voltage Integrator License', docNumber: 'LV-KA-2019', originalName: 'lv-license.pdf' }],
        verificationNotes: 'Verified credentials and identity.',
        verifiedAt: new Date(Date.now() - 10 * 86400000),
        verifiedBy: admin._id,
        certifications: ['Hikvision Certified Security Engineer', 'Ubiquiti Network Specialist'],
        languages: ['English', 'Malayalam', 'Kannada', 'Hindi'],
        ratingAvg: 4.8,
        ratingCount: 0,
        completedJobs: 22,
      },
    },
    {
      user: {
        name: 'Arjun Das',
        email: 'arjun.pending@skilllink.com',
        password: 'Password123!',
        role: 'worker',
        phone: '+91 98490 22009',
        location: { city: 'Hyderabad', area: 'Madhapur', state: 'Telangana', pincode: '500081', coordinates: { lat: 17.4486, lng: 78.3908 } },
      },
      profile: {
        specialization: 'Tile Masonry & Kitchen Granite Craftsman',
        bio: 'Experienced in ceramic & vitrified floor tiling, bathroom epoxy grouting, and modular granite countertop cutting.',
        categories: [catMap['masonry-tile-work']._id],
        skills: ['Tile Laying', 'Epoxy Grouting', 'Granite Fitting', 'Waterproof Plastering'],
        experienceYears: 5,
        hourlyRate: 420,
        visitCharge: 150,
        location: { address: 'Ayyappa Society, Madhapur', area: 'Madhapur', city: 'Hyderabad', state: 'Telangana', pincode: '500081', coordinates: { lat: 17.4486, lng: 78.3908 } },
        serviceRadiusKm: 15,
        contactInfo: { phone: '+91 98490 22009', email: 'arjun.pending@skilllink.com' },
        availability: { status: 'available', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], startTime: '08:00', endTime: '18:00', emergencyAvailable: false },
        verificationStatus: 'pending',
        isVerified: false,
        verificationDocs: [
          {
            docType: 'national_id',
            docTitle: 'Aadhaar Identity Card',
            docNumber: 'XXXX-XXXX-8821',
            originalName: 'arjun-aadhaar.pdf',
          },
          {
            docType: 'skill_certificate',
            docTitle: 'Construction Skill Guild Card',
            docNumber: 'CSG-TS-4412',
            originalName: 'guild-card.jpg',
          },
        ],
        verificationNotes: 'Submitted for administrator review.',
        languages: ['Hindi', 'Telugu', 'Odia'],
        ratingAvg: 0,
        ratingCount: 0,
        completedJobs: 0,
      },
    },
  ];

  const createdWorkers = [];
  for (const entry of workerUsersData) {
    const u = await User.create(entry.user);
    const wp = await WorkerProfile.create({ ...entry.profile, user: u._id });
    createdWorkers.push({ user: u, profile: wp });
  }

  const [rajesh, suresh, vikram, , , priya] = createdWorkers;

  // 3. Promotional Offers
  await PromoCode.insertMany([
    {
      code: 'WELCOME20',
      title: '20% Off First Verified Booking',
      description: 'Save 20% up to ₹300 on any verified service booking over ₹500.',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscount: 300,
      minOrderAmount: 500,
      validUntil: new Date(Date.now() + 90 * 86400000),
      usageLimit: 500,
      usedCount: 12,
      isActive: true,
      createdBy: admin._id,
    },
    {
      code: 'SKILL150',
      title: 'Flat ₹150 Instant Discount',
      description: 'Flat ₹150 off on repair & maintenance jobs above ₹800.',
      discountType: 'fixed',
      discountValue: 150,
      maxDiscount: 150,
      minOrderAmount: 800,
      validUntil: new Date(Date.now() + 60 * 86400000),
      usageLimit: 250,
      usedCount: 5,
      isActive: true,
      createdBy: admin._id,
    },
  ]);

  // 4. Sample Service Requests, Quotations, Bookings, Payments, Reviews, Messages, Disputes
  // Scenario A: Completed + Paid + Reviewed Booking (Sneha -> Rajesh)
  const req1 = await ServiceRequest.create({
    requestCode: 'REQ-2026-100101',
    customer: customer1._id,
    targetWorker: rajesh.user._id,
    assignedWorker: rajesh.user._id,
    category: catMap['electrical-services']._id,
    title: 'Replace Main 8-Way MCB Distribution Board & Install Inverter Line',
    description: 'Frequent tripping in living room AC circuit. Need full MCB box replacement with RCCB protection and dedicated inverter line.',
    requiredSkills: ['MCB Panel Upgrade', 'Inverter Installation', 'House Wiring'],
    location: {
      address: 'Flat 402, Emerald Towers, Madhapur',
      area: 'Madhapur',
      city: 'Hyderabad',
      pincode: '500081',
      coordinates: { lat: 17.4483, lng: 78.3915 },
    },
    preferredDate: new Date(Date.now() - 4 * 86400000),
    preferredTimeSlot: 'Morning (9 AM - 12 PM)',
    budget: { min: 1500, max: 2500, currency: 'INR' },
    urgency: 'urgent',
    additionalRequirements: 'Please bring Havells/Schneider 40A RCCB and 6-way copper busbar.',
    verifiedOnly: true,
    status: 'completed',
    statusHistory: [
      { status: 'open', note: 'Service request submitted by customer', changedBy: customer1._id, changedAt: new Date(Date.now() - 6 * 86400000) },
      { status: 'quoted', note: 'Quotation received from Rajesh Verma', changedBy: rajesh.user._id, changedAt: new Date(Date.now() - 5.5 * 86400000) },
      { status: 'confirmed', note: 'Customer accepted agreed quote ₹1,850', changedBy: customer1._id, changedAt: new Date(Date.now() - 5 * 86400000) },
      { status: 'in_progress', note: 'Worker arrived and began panel rewiring', changedBy: rajesh.user._id, changedAt: new Date(Date.now() - 4 * 86400000) },
      { status: 'completed', note: 'All MCB circuits tested under load and inverter changeover verified.', changedBy: rajesh.user._id, changedAt: new Date(Date.now() - 3.8 * 86400000) },
    ],
  });

  const quote1 = await Quotation.create({
    serviceRequest: req1._id,
    worker: rajesh.user._id,
    workerProfile: rajesh.profile._id,
    customer: customer1._id,
    initialAmount: 2100,
    currentAmount: 1850,
    agreedAmount: 1850,
    estimatedDuration: '3 hours',
    proposedDate: req1.preferredDate,
    proposedTimeSlot: 'Morning (9 AM - 12 PM)',
    notes: 'Labor + testing + minor lugs/sleeves included. Branded MCB units billed as actuals or customer-supplied.',
    materialsIncluded: false,
    status: 'accepted',
    lastActionBy: 'customer',
    negotiationHistory: [
      { senderRole: 'worker', sender: rajesh.user._id, amount: 2100, message: 'Full 8-way DB dressing, RCCB installation & inverter wiring.', action: 'initial_quote', createdAt: new Date(Date.now() - 5.5 * 86400000) },
      { senderRole: 'customer', sender: customer1._id, amount: 1850, message: 'Can we finalize at ₹1,850 since I already purchased the RCCB?', action: 'counter_offer', createdAt: new Date(Date.now() - 5.2 * 86400000) },
      { senderRole: 'worker', sender: rajesh.user._id, amount: 1850, message: 'Agreed at ₹1,850 since RCCB is ready on site.', action: 'counter_offer', createdAt: new Date(Date.now() - 5.1 * 86400000) },
      { senderRole: 'customer', sender: customer1._id, amount: 1850, message: 'Accepted and confirmed booking!', action: 'accept', createdAt: new Date(Date.now() - 5 * 86400000) },
    ],
  });
  req1.selectedQuotation = quote1._id;
  await req1.save();

  const booking1 = await Booking.create({
    bookingNumber: 'BK-2026-100101',
    serviceRequest: req1._id,
    quotation: quote1._id,
    customer: customer1._id,
    worker: rajesh.user._id,
    category: catMap['electrical-services']._id,
    scheduledDate: req1.preferredDate,
    scheduledTimeSlot: 'Morning (9 AM - 12 PM)',
    serviceAddress: req1.location.address,
    agreedAmount: 1850,
    promoCode: 'SKILL150',
    discountAmount: 150,
    platformFee: 45,
    finalAmount: 1745,
    status: 'completed',
    paymentStatus: 'paid',
    paymentMethod: 'razorpay',
    completionNotes: 'Replaced 8-way DB, labeled all room circuits, tested 30mA RCCB trip timing.',
    isReviewed: true,
    timeline: [
      { status: 'confirmed', note: 'Booking confirmed at ₹1,850', updatedBy: customer1._id, timestamp: new Date(Date.now() - 5 * 86400000) },
      { status: 'in_progress', note: 'Work started on site', updatedBy: rajesh.user._id, timestamp: new Date(Date.now() - 4 * 86400000) },
      { status: 'completed', note: 'Work completed and tested cleanly', updatedBy: rajesh.user._id, timestamp: new Date(Date.now() - 3.8 * 86400000) },
    ],
  });

  await Payment.create({
    invoiceNumber: 'INV-SL-2026-100101',
    booking: booking1._id,
    serviceRequest: req1._id,
    customer: customer1._id,
    worker: rajesh.user._id,
    method: 'razorpay',
    baseAmount: 1850,
    promoCode: 'SKILL150',
    discountAmount: 150,
    platformFee: 45,
    taxAmount: 0,
    totalPaid: 1745,
    status: 'paid',
    razorpayOrderId: 'order_seed_100101',
    razorpayPaymentId: 'pay_seed_100101',
    razorpaySignature: 'verified_seed_sig',
    isSimulated: true,
    paidAt: new Date(Date.now() - 3.7 * 86400000),
    receiptEmailSent: true,
  });

  await Review.create({
    booking: booking1._id,
    serviceRequest: req1._id,
    customer: customer1._id,
    worker: rajesh.user._id,
    rating: 5,
    comment: 'Rajesh arrived right on time, labeled every circuit neatly inside the MCB box, and verified the inverter backup cleanly. Highly recommended!',
    tags: ['Punctual', 'Clean Work', 'Safety Conscious'],
    workerReply: 'Thank you Sneha! Glad the wiring and inverter backup are running smoothly.',
  });

  // Scenario B: Active Negotiating / Open Request (Sneha open request with 2 worker quotes!)
  const req2 = await ServiceRequest.create({
    requestCode: 'REQ-2026-100102',
    customer: customer1._id,
    category: catMap['ac-appliance-repair']._id,
    title: '2 Split AC Foam Jet Deep Servicing & Cooling Check',
    description: 'Both bedroom 1.5-ton split ACs need indoor coil foam jet cleaning, outdoor condenser wash, and refrigerant pressure check before summer.',
    requiredSkills: ['Split AC Service', 'Gas Refilling'],
    location: {
      address: 'Flat 402, Emerald Towers, Madhapur',
      area: 'Madhapur',
      city: 'Hyderabad',
      pincode: '500081',
      coordinates: { lat: 17.4483, lng: 78.3915 },
    },
    preferredDate: new Date(Date.now() + 2 * 86400000),
    preferredTimeSlot: 'Afternoon (12 PM - 4 PM)',
    budget: { min: 900, max: 1600, currency: 'INR' },
    urgency: 'standard',
    additionalRequirements: 'Please bring waterproof service jacket/bag to avoid wall splashes.',
    verifiedOnly: true,
    status: 'negotiating',
    statusHistory: [
      { status: 'open', note: 'Open service request published', changedBy: customer1._id, changedAt: new Date(Date.now() - 86400000) },
      { status: 'quoted', note: 'Quotation submitted by Vikram Patel', changedBy: vikram.user._id, changedAt: new Date(Date.now() - 72000000) },
      { status: 'negotiating', note: 'Customer sent counter-offer ₹1,200', changedBy: customer1._id, changedAt: new Date(Date.now() - 36000000) },
    ],
  });

  await Quotation.create({
    serviceRequest: req2._id,
    worker: vikram.user._id,
    workerProfile: vikram.profile._id,
    customer: customer1._id,
    initialAmount: 1450,
    currentAmount: 1200,
    estimatedDuration: '2 hours',
    proposedDate: req2.preferredDate,
    proposedTimeSlot: 'Afternoon (12 PM - 4 PM)',
    notes: 'Includes foam-jet cleaning of both indoor/outdoor coils, drain pipe flushing, and pressure gauge check.',
    materialsIncluded: true,
    status: 'negotiating',
    lastActionBy: 'customer',
    negotiationHistory: [
      { senderRole: 'worker', sender: vikram.user._id, amount: 1450, message: 'Complete foam-jet servicing for 2 Split ACs with pressure check.', action: 'initial_quote', createdAt: new Date(Date.now() - 72000000) },
      { senderRole: 'customer', sender: customer1._id, amount: 1200, message: 'Would ₹1,200 work for both units together?', action: 'counter_offer', createdAt: new Date(Date.now() - 36000000) },
    ],
  });

  // Scenario C: Open Marketplace Request (available for any verified worker to quote)
  await ServiceRequest.create({
    requestCode: 'REQ-2026-100103',
    customer: customer1._id,
    category: catMap['plumbing-sanitary']._id,
    title: 'Kitchen Sink Trap Replacement & Bathroom Mixer Leak Fix',
    description: 'Slow drainage under modular kitchen sink and mild dripping from master bathroom wall mixer tap.',
    requiredSkills: ['Leak Detection', 'Pipe Fitting', 'Bathroom Fixtures'],
    location: {
      address: 'Flat 402, Emerald Towers, Madhapur',
      area: 'Madhapur',
      city: 'Hyderabad',
      pincode: '500081',
      coordinates: { lat: 17.4483, lng: 78.3915 },
    },
    preferredDate: new Date(Date.now() + 3 * 86400000),
    preferredTimeSlot: 'Morning (9 AM - 12 PM)',
    budget: { min: 500, max: 1100, currency: 'INR' },
    urgency: 'standard',
    verifiedOnly: true,
    status: 'open',
    statusHistory: [
      { status: 'open', note: 'Posted to verified plumbing specialists', changedBy: customer1._id, changedAt: new Date(Date.now() - 18000000) },
    ],
  });

  // Scenario C2: Open Electrical & Smart Home Request (matched to worker@skilllink.com)
  const req5 = await ServiceRequest.create({
    requestCode: 'REQ-2026-100105',
    customer: customer1._id,
    category: catMap['electrical-services']._id,
    title: 'Install 2 BLDC Smart Ceiling Fans & Surge Protector',
    description: 'Need mounting and smart switch pairing for 2 bedroom BLDC ceiling fans plus main line surge protection check.',
    requiredSkills: ['House Wiring', 'Smart Switches'],
    location: {
      address: 'Flat 402, Emerald Towers, Madhapur',
      area: 'Madhapur',
      city: 'Hyderabad',
      pincode: '500081',
      coordinates: { lat: 17.4483, lng: 78.3915 },
    },
    preferredDate: new Date(Date.now() + 2 * 86400000),
    preferredTimeSlot: 'Afternoon (12 PM - 4 PM)',
    budget: { min: 700, max: 1400, currency: 'INR' },
    urgency: 'standard',
    additionalRequirements: 'Fans and smart wall switches are already delivered at home.',
    verifiedOnly: true,
    status: 'quoted',
    statusHistory: [
      { status: 'open', note: 'Open electrical request published for verified workers', changedBy: customer1._id, changedAt: new Date(Date.now() - 7200000) },
      { status: 'quoted', note: 'Quotation of ₹1,250 submitted by Priya Menon', changedBy: priya.user._id, changedAt: new Date(Date.now() - 3600000) },
    ],
  });

  await Quotation.create({
    serviceRequest: req5._id,
    worker: priya.user._id,
    workerProfile: priya.profile._id,
    customer: customer1._id,
    initialAmount: 1250,
    currentAmount: 1250,
    estimatedDuration: '2 hours',
    proposedDate: req5.preferredDate,
    proposedTimeSlot: 'Afternoon (12 PM - 4 PM)',
    notes: 'Includes smart fan controller pairing and surge check.',
    materialsIncluded: true,
    status: 'pending',
    lastActionBy: 'worker',
    negotiationHistory: [
      { senderRole: 'worker', sender: priya.user._id, amount: 1250, message: 'Smart switch pairing + fan mounting.', action: 'initial_quote' },
    ],
  });

  // Scenario C3: Active Confirmed Booking assigned to Rajesh (ready for progress tracking & payment)
  const req6 = await ServiceRequest.create({
    requestCode: 'REQ-2026-100106',
    customer: customer1._id,
    targetWorker: rajesh.user._id,
    assignedWorker: rajesh.user._id,
    category: catMap['smart-home-it']._id,
    title: 'Smart Video Doorbell & Wi-Fi Chime Installation',
    description: 'Mount wired video doorbell at main entrance and pair indoor chime with home 2.4GHz Wi-Fi.',
    requiredSkills: ['Smart Switches', 'Video Doorbell'],
    location: {
      address: 'Flat 402, Emerald Towers, Madhapur',
      area: 'Madhapur',
      city: 'Hyderabad',
      pincode: '500081',
      coordinates: { lat: 17.4483, lng: 78.3915 },
    },
    preferredDate: new Date(Date.now() + 1 * 86400000),
    preferredTimeSlot: 'Morning (9 AM - 12 PM)',
    budget: { min: 600, max: 1200, currency: 'INR' },
    urgency: 'standard',
    verifiedOnly: true,
    status: 'confirmed',
    statusHistory: [
      { status: 'open', note: 'Direct request sent to Rajesh Verma', changedBy: customer1._id, changedAt: new Date(Date.now() - 36000000) },
      { status: 'quoted', note: 'Quotation of ₹950 submitted', changedBy: rajesh.user._id, changedAt: new Date(Date.now() - 24000000) },
      { status: 'confirmed', note: 'Booking confirmed at ₹950', changedBy: customer1._id, changedAt: new Date(Date.now() - 12000000) },
    ],
  });

  const quote6 = await Quotation.create({
    serviceRequest: req6._id,
    worker: rajesh.user._id,
    workerProfile: rajesh.profile._id,
    customer: customer1._id,
    initialAmount: 950,
    currentAmount: 950,
    agreedAmount: 950,
    estimatedDuration: '1.5 hours',
    proposedDate: req6.preferredDate,
    proposedTimeSlot: 'Morning (9 AM - 12 PM)',
    notes: 'Drilling, transformer wiring, and app pairing included.',
    status: 'accepted',
    lastActionBy: 'customer',
    negotiationHistory: [
      { senderRole: 'worker', sender: rajesh.user._id, amount: 950, message: 'Full installation & app pairing.', action: 'initial_quote' },
      { senderRole: 'customer', sender: customer1._id, amount: 950, message: 'Confirmed for tomorrow morning.', action: 'accept' },
    ],
  });
  req6.selectedQuotation = quote6._id;
  await req6.save();

  await Booking.create({
    bookingNumber: 'BK-2026-100106',
    serviceRequest: req6._id,
    quotation: quote6._id,
    customer: customer1._id,
    worker: rajesh.user._id,
    category: catMap['smart-home-it']._id,
    scheduledDate: req6.preferredDate,
    scheduledTimeSlot: 'Morning (9 AM - 12 PM)',
    serviceAddress: `${req6.location.address}, ${req6.location.city}`,
    agreedAmount: 950,
    platformFee: 24,
    finalAmount: 974,
    status: 'confirmed',
    paymentStatus: 'unpaid',
    timeline: [
      { status: 'confirmed', note: 'Booking confirmed at ₹950', updatedBy: customer1._id, timestamp: new Date(Date.now() - 12000000) },
    ],
  });

  // Scenario D: Completed Booking with Open Dispute (for Admin & Customer/Worker dispute testing)
  const req4 = await ServiceRequest.create({
    requestCode: 'REQ-2026-100104',
    customer: customer2._id,
    targetWorker: suresh.user._id,
    assignedWorker: suresh.user._id,
    category: catMap['plumbing-sanitary']._id,
    title: 'Overhead Water Tank Float Valve & Booster Pump Check',
    description: 'Tank overflowing intermittently and pressure pump cycling frequently.',
    requiredSkills: ['Booster Pumps', 'Pipe Fitting'],
    location: {
      address: '24, Indiranagar 100ft Road',
      area: 'Indiranagar',
      city: 'Bengaluru',
      pincode: '560038',
      coordinates: { lat: 12.9784, lng: 77.6408 },
    },
    preferredDate: new Date(Date.now() - 2 * 86400000),
    preferredTimeSlot: 'Evening (4 PM - 7 PM)',
    budget: { min: 700, max: 1300, currency: 'INR' },
    urgency: 'standard',
    verifiedOnly: true,
    status: 'disputed',
    statusHistory: [
      { status: 'open', note: 'Request created', changedBy: customer2._id, changedAt: new Date(Date.now() - 3 * 86400000) },
      { status: 'completed', note: 'Marked completed by worker', changedBy: suresh.user._id, changedAt: new Date(Date.now() - 2 * 86400000) },
      { status: 'disputed', note: 'Customer reported pump still cycling after valve change', changedBy: customer2._id, changedAt: new Date(Date.now() - 1 * 86400000) },
    ],
  });

  const quote4 = await Quotation.create({
    serviceRequest: req4._id,
    worker: suresh.user._id,
    workerProfile: suresh.profile._id,
    customer: customer2._id,
    initialAmount: 950,
    currentAmount: 950,
    agreedAmount: 950,
    estimatedDuration: '1.5 hours',
    notes: 'Float valve inspection and pressure switch adjustment.',
    status: 'accepted',
    lastActionBy: 'customer',
    negotiationHistory: [
      { senderRole: 'worker', sender: suresh.user._id, amount: 950, message: 'Valve & pump check.', action: 'initial_quote' },
      { senderRole: 'customer', sender: customer2._id, amount: 950, message: 'Confirmed.', action: 'accept' },
    ],
  });
  req4.selectedQuotation = quote4._id;
  await req4.save();

  const booking4 = await Booking.create({
    bookingNumber: 'BK-2026-100104',
    serviceRequest: req4._id,
    quotation: quote4._id,
    customer: customer2._id,
    worker: suresh.user._id,
    category: catMap['plumbing-sanitary']._id,
    scheduledDate: req4.preferredDate,
    scheduledTimeSlot: 'Evening (4 PM - 7 PM)',
    serviceAddress: req4.location.address,
    agreedAmount: 950,
    platformFee: 25,
    finalAmount: 975,
    status: 'disputed',
    paymentStatus: 'pending_cash',
    paymentMethod: 'cash',
    completionNotes: 'Replaced brass float valve and adjusted pump cut-off.',
    timeline: [
      { status: 'confirmed', note: 'Confirmed booking', updatedBy: customer2._id, timestamp: new Date(Date.now() - 3 * 86400000) },
      { status: 'completed', note: 'Completed valve replacement', updatedBy: suresh.user._id, timestamp: new Date(Date.now() - 2 * 86400000) },
      { status: 'disputed', note: 'Dispute opened by customer for re-inspection', updatedBy: customer2._id, timestamp: new Date(Date.now() - 1 * 86400000) },
    ],
  });

  await Dispute.create({
    disputeCode: 'DSP-2026-10101',
    booking: booking4._id,
    serviceRequest: req4._id,
    raisedBy: customer2._id,
    againstUser: suresh.user._id,
    reason: 'work_quality',
    description: 'The booster pump pressure switch still cycles every 3 minutes even after float valve replacement.',
    requestedResolution: 'Free revisit inspection to calibrate pressure tank bladder or partial fee adjustment.',
    status: 'open',
    messages: [
      { sender: customer2._id, senderRole: 'customer', content: 'The pump is still short-cycling every few minutes. Please schedule a follow-up visit.' },
      { sender: suresh.user._id, senderRole: 'worker', content: 'Likely the non-return valve near the pump needs cleaning. Happy to inspect again.' },
    ],
  });

  await Message.insertMany([
    {
      serviceRequest: req2._id,
      sender: customer1._id,
      recipient: vikram.user._id,
      content: 'Hi Vikram, please let me know if ₹1,200 works for both 1.5T split ACs.',
      isRead: false,
    },
    {
      serviceRequest: req1._id,
      sender: rajesh.user._id,
      recipient: customer1._id,
      content: 'Completed the 8-way DB installation and labeled all circuit breakers. Let me know if you need any help!',
      isRead: true,
    },
  ]);

  await Notification.insertMany([
    {
      user: customer1._id,
      type: 'quotation',
      title: 'Quotation & Negotiation Active',
      message: 'Your counter-offer of ₹1,200 was sent to Vikram Patel for 2 Split AC Foam Jet Deep Servicing.',
      link: `/requests/${req2._id}`,
    },
    {
      user: rajesh.user._id,
      type: 'review',
      title: 'New 5-Star Customer Review!',
      message: 'Sneha Sharma rated you 5/5 stars for MCB Distribution Board installation.',
      link: `/requests/${req1._id}`,
    },
    {
      user: vikram.user._id,
      type: 'negotiation',
      title: 'Counter-Offer Received',
      message: 'Sneha Sharma proposed ₹1,200 for "2 Split AC Foam Jet Deep Servicing". Review and respond.',
      link: `/requests/${req2._id}`,
    },
    {
      user: admin._id,
      type: 'verification',
      title: 'Pending Worker Verification',
      message: 'Arjun Das submitted 2 verification documents awaiting administrator review.',
      link: '/admin',
    },
  ]);

  return { seeded: true, message: 'SkillLink sample data seeded successfully' };
}

module.exports = { seedDatabase };
