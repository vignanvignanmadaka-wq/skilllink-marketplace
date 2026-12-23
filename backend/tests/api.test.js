process.env.NODE_ENV = 'test';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

const { createApp } = require('../src/app');
const { seedDatabase } = require('../src/utils/seed');
const razorpayCfg = require('../src/config/razorpay');

let mongod;
let app;

let adminToken;
let customerToken;
let newWorkerToken;
let newWorkerProfileId;
let electricianCategoryId;
let serviceRequestId;
let quotationId;
let bookingId;
let paymentId;
let disputeId;

before(async () => {
  mongod = await MongoMemoryServer.create({
    instance: { dbName: 'skilllink_test', launchTimeout: 30000 },
  });
  await mongoose.connect(mongod.getUri('skilllink_test'));
  await seedDatabase({ force: true });
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('SkillLink Full Marketplace E2E API Flow', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('prevents public admin registration and allows separate customer & worker registration', async () => {
    const adminAttempt = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bad Admin', email: 'bad@test.com', password: 'Password123!', role: 'admin' });
    assert.equal(adminAttempt.status, 403);

    const custRes = await request(app)
      .post('/api/auth/register/customer')
      .send({
        name: 'Test Customer',
        email: 'newcust@skilllink.com',
        password: 'Password123!',
        phone: '+91 90000 11111',
        location: { city: 'Hyderabad', area: 'Madhapur', address: 'Plot 55, Madhapur' },
      });
    assert.equal(custRes.status, 201);
    assert.equal(custRes.body.user.role, 'customer');
    customerToken = custRes.body.token;

    const catsRes = await request(app).get('/api/categories');
    assert.equal(catsRes.status, 200);
    assert.ok(catsRes.body.categories.length >= 6);
    electricianCategoryId = catsRes.body.categories.find((c) => c.slug === 'electrical-services')._id;

    const workerRes = await request(app)
      .post('/api/auth/register/worker')
      .send({
        name: 'Kiran Electricals',
        email: 'kiran.worker@skilllink.com',
        password: 'Password123!',
        phone: '+91 90000 22222',
        specialization: 'Certified Industrial & Home Electrician',
        categories: [electricianCategoryId],
        skills: ['House Wiring', 'Solar Inverter', 'Earthing'],
        experienceYears: 6,
        hourlyRate: 420,
        serviceRadiusKm: 20,
        location: { city: 'Hyderabad', area: 'Madhapur', address: 'Hitech City Rd' },
      });
    assert.equal(workerRes.status, 201);
    assert.equal(workerRes.body.user.role, 'worker');
    assert.equal(workerRes.body.workerProfile.isVerified, false);
    newWorkerToken = workerRes.body.token;
    newWorkerProfileId = workerRes.body.workerProfile._id;
  });

  it('logs in seeded admin and enforces role-based access control', async () => {
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@skilllink.com', password: 'Password123!', expectedRole: 'admin' });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    const forbidden = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(forbidden.status, 403);
  });

  it('handles worker verification upload and admin approval', async () => {
    const docRes = await request(app)
      .post('/api/workers/me/verification')
      .set('Authorization', `Bearer ${newWorkerToken}`)
      .field('docType', 'trade_license')
      .field('docTitle', 'Wireman Permit')
      .field('docNumber', 'TS-EL-99812');
    assert.equal(docRes.status, 201);
    assert.equal(docRes.body.workerProfile.verificationStatus, 'pending');

    const approveRes = await request(app)
      .patch(`/api/admin/verifications/${newWorkerProfileId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approved', notes: 'License checked and verified.' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.workerProfile.isVerified, true);
  });

  it('discovers workers by skill, category, city, and rating via MongoDB aggregation', async () => {
    const res = await request(app).get(
      `/api/workers?category=${electricianCategoryId}&city=Hyderabad&verifiedOnly=true&lat=17.4483&lng=78.3915&withinWorkerRadius=true`
    );
    assert.equal(res.status, 200);
    assert.ok(res.body.count >= 2);
    assert.ok(res.body.workers.every((w) => w.isVerified === true));
    assert.ok(res.body.workers.every((w) => typeof w.distanceKm === 'number'));
  });

  it('executes full service request -> quotation -> price negotiation -> booking -> status completion flow', async () => {
    const reqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Install Solar Hybrid Inverter & Earthing Pit',
        description: 'Need full 3kVA inverter wiring with dedicated earthing test.',
        category: electricianCategoryId,
        requiredSkills: ['Solar Inverter', 'Earthing'],
        location: {
          address: 'Plot 55, Madhapur',
          area: 'Madhapur',
          city: 'Hyderabad',
          pincode: '500081',
        },
        preferredDate: new Date(Date.now() + 86400000).toISOString(),
        preferredTimeSlot: 'Morning (9 AM - 12 PM)',
        budget: { min: 1200, max: 2200 },
        verifiedOnly: true,
      });
    assert.equal(reqRes.status, 201);
    serviceRequestId = reqRes.body.request._id;

    // Worker discovers available jobs
    const availRes = await request(app)
      .get('/api/requests/available')
      .set('Authorization', `Bearer ${newWorkerToken}`);
    assert.equal(availRes.status, 200);
    assert.ok(availRes.body.jobs.some((j) => j._id === serviceRequestId));

    // Worker submits initial quotation
    const quoteRes = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${newWorkerToken}`)
      .send({
        serviceRequestId,
        amount: 2000,
        estimatedDuration: '3 hours',
        notes: 'Includes earthing continuity check.',
      });
    assert.equal(quoteRes.status, 201);
    quotationId = quoteRes.body.quotation._id;

    // Customer sends counter-offer
    const counterRes = await request(app)
      .post(`/api/quotations/${quotationId}/negotiate`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ amount: 1700, message: 'Can you do ₹1,700 since cables are ready?' });
    assert.equal(counterRes.status, 200);
    assert.equal(counterRes.body.quotation.currentAmount, 1700);
    assert.equal(counterRes.body.quotation.negotiationHistory.length, 2);

    // Worker counters ₹1,800
    const workerCounter = await request(app)
      .post(`/api/quotations/${quotationId}/negotiate`)
      .set('Authorization', `Bearer ${newWorkerToken}`)
      .send({ amount: 1800, message: 'Final offer ₹1,800 with testing.' });
    assert.equal(workerCounter.status, 200);

    // Customer accepts & confirms booking
    const acceptRes = await request(app)
      .post(`/api/quotations/${quotationId}/accept`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({});
    assert.equal(acceptRes.status, 200);
    bookingId = acceptRes.body.booking._id;
    assert.equal(acceptRes.body.booking.agreedAmount, 1800);

    // Worker progresses booking: in_progress -> completed
    const progRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${newWorkerToken}`)
      .send({ status: 'in_progress', note: 'Arrived on site.' });
    assert.equal(progRes.status, 200);

    const compRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${newWorkerToken}`)
      .send({ status: 'completed', note: 'Earthing resistance verified under 2 Ohms.' });
    assert.equal(compRes.status, 200);
    assert.equal(compRes.body.booking.status, 'completed');
  });

  it('applies promo discount, creates Razorpay order, verifies HMAC signature, generates invoice, and handles reviews', async () => {
    const promoRes = await request(app)
      .post('/api/payments/apply-promo')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, code: 'WELCOME20' });
    assert.equal(promoRes.status, 200);
    assert.equal(promoRes.body.discountAmount, 300); // 20% of 1800 capped at 300

    const orderRes = await request(app)
      .post('/api/payments/razorpay/order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, promoCode: 'WELCOME20' });
    assert.equal(orderRes.status, 201);
    paymentId = orderRes.body.payment._id;
    const orderId = orderRes.body.order.id;

    // Invalid signature rejected
    const badVerify = await request(app)
      .post('/api/payments/razorpay/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        paymentId,
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_test_12345',
        razorpay_signature: 'invalid_signature',
      });
    assert.equal(badVerify.status, 400);

    // Valid HMAC signature accepted
    const validSig = razorpayCfg.generateSignature(orderId, 'pay_test_12345');
    const goodVerify = await request(app)
      .post('/api/payments/razorpay/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        paymentId,
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_test_12345',
        razorpay_signature: validSig,
      });
    assert.equal(goodVerify.status, 200);
    assert.equal(goodVerify.body.payment.status, 'paid');

    const invoiceRes = await request(app)
      .get(`/api/payments/${paymentId}/invoice`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(invoiceRes.status, 200);
    assert.ok(invoiceRes.body.invoice.invoiceNumber.startsWith('INV-SL-'));

    // Customer submits review
    const revRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        rating: 5,
        comment: 'Outstanding earthing & inverter installation.',
        tags: ['Punctual', 'Clean Work'],
      });
    assert.equal(revRes.status, 201);
  });

  it('handles messaging, disputes, admin resolution, and aggregation analytics', async () => {
    const msgRes = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceRequestId,
        recipientId: (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${newWorkerToken}`)).body.user._id,
        content: 'Thanks for sharing the test reading!',
      });
    assert.equal(msgRes.status, 201);

    const disputeRes = await request(app)
      .post('/api/disputes')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        reason: 'pricing_discrepancy',
        description: 'Need clarification on minor cable accessory billing.',
        requestedResolution: 'Breakdown of extra lug clip charge.',
      });
    assert.equal(disputeRes.status, 201);
    disputeId = disputeRes.body.dispute._id;

    const resolveRes = await request(app)
      .patch(`/api/admin/disputes/${disputeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'resolved',
        adminRemarks: 'Reviewed quotation notes; breakdown confirmed.',
        resolutionOutcome: 'Resolved amicably with receipt clarification.',
      });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.dispute.status, 'resolved');

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analyticsRes.status, 200);
    assert.ok(analyticsRes.body.summary.totalRevenue > 0);
    assert.ok(analyticsRes.body.topCategories.length > 0);
  });

  it('verifies seeded worker matched jobs, cash payment confirmation, and admin category editing', async () => {
    const workerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'worker@skilllink.com', password: 'Password123!', expectedRole: 'worker' });
    assert.equal(workerLogin.status, 200);
    const rajeshToken = workerLogin.body.token;

    const matchedJobs = await request(app)
      .get('/api/requests/available?scope=matched')
      .set('Authorization', `Bearer ${rajeshToken}`);
    assert.equal(matchedJobs.status, 200);
    assert.ok(matchedJobs.body.jobs.some((j) => j.requestCode === 'REQ-2026-100105'));

    const custLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@skilllink.com', password: 'Password123!', expectedRole: 'customer' });
    const snehaToken = custLogin.body.token;

    const bookingsRes = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${snehaToken}`);
    const unpaidBk = bookingsRes.body.bookings.find((b) => b.bookingNumber === 'BK-2026-100106');
    assert.ok(unpaidBk);

    const cashReq = await request(app)
      .post('/api/payments/cash')
      .set('Authorization', `Bearer ${snehaToken}`)
      .send({ bookingId: unpaidBk._id, promoCode: 'SKILL150' });
    assert.equal(cashReq.status, 201);
    assert.equal(cashReq.body.payment.status, 'pending_cash');

    const cashConfirm = await request(app)
      .patch(`/api/payments/${cashReq.body.payment._id}/confirm-cash`)
      .set('Authorization', `Bearer ${rajeshToken}`)
      .send({});
    assert.equal(cashConfirm.status, 200);
    assert.equal(cashConfirm.body.payment.status, 'paid');

    const catUpdate = await request(app)
      .put(`/api/categories/${electricianCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ suggestedMaxRate: 1650 });
    assert.equal(catUpdate.status, 200);
    assert.equal(catUpdate.body.category.suggestedMaxRate, 1650);
  });
});
