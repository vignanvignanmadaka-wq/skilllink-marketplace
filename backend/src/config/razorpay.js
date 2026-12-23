const crypto = require('crypto');
const Razorpay = require('razorpay');

const DEV_KEY_ID = 'rzp_test_skilllink_demo';
const DEV_KEY_SECRET = 'skilllink_demo_razorpay_secret_2026';

function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const isLiveConfigured = Boolean(keyId && keySecret);
  return {
    isLiveConfigured,
    keyId: isLiveConfigured ? keyId : DEV_KEY_ID,
    keySecret: isLiveConfigured ? keySecret : DEV_KEY_SECRET,
  };
}

async function createOrder({ amountInPaise, currency = 'INR', receipt, notes = {} }) {
  const { isLiveConfigured, keyId, keySecret } = getRazorpayConfig();

  if (isLiveConfigured) {
    const client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const order = await client.orders.create({
      amount: amountInPaise,
      currency,
      receipt,
      notes,
    });
    return { order, keyId, isSimulated: false };
  }

  const order = {
    id: `order_sim_${crypto.randomBytes(8).toString('hex')}`,
    entity: 'order',
    amount: amountInPaise,
    amount_paid: 0,
    amount_due: amountInPaise,
    currency,
    receipt,
    status: 'created',
    notes,
    created_at: Math.floor(Date.now() / 1000),
  };

  return { order, keyId, isSimulated: true };
}

function generateSignature(orderId, paymentId) {
  const { keySecret } = getRazorpayConfig();
  return crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function verifySignature({ orderId, paymentId, signature }) {
  const expected = generateSignature(orderId, paymentId);
  if (!signature || expected.length !== signature.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

module.exports = {
  getRazorpayConfig,
  createOrder,
  generateSignature,
  verifySignature,
};
