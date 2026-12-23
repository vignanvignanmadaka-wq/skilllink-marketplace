import { useState } from 'react';
import { CreditCard, ShieldCheck, Smartphone, Building2, X, Lock } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';

export default function RazorpayModal({ orderData, booking, onSuccess, onClose }) {
  const [methodTab, setMethodTab] = useState('upi');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!orderData) return null;
  const { order, payment, keyId, isSimulated } = orderData;

  const handlePayNow = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/payments/razorpay/verify', {
        paymentId: payment._id,
        razorpay_order_id: order.id,
        razorpay_payment_id: `pay_rzp_${Date.now()}`,
        simulateSuccess: isSimulated,
      });
      onSuccess(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Payment verification failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200">
        {/* Razorpay Header */}
        <div className="bg-gradient-to-r from-brand-700 to-indigo-800 text-white px-6 py-5 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-100">
              <ShieldCheck className="w-4 h-4" /> Razorpay Secure Checkout
            </div>
            <h3 className="text-xl font-extrabold mt-1">SkillLink Marketplace</h3>
            <p className="text-xs text-brand-100 mt-0.5">
              Booking {booking?.bookingNumber} • Order {order.id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Amount Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Service Charge</span>
              <span>₹{payment.baseAmount}</span>
            </div>
            {payment.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Promo Discount ({payment.promoCode})</span>
                <span>-₹{payment.discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Platform Protection Fee</span>
              <span>₹{payment.platformFee}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between font-extrabold text-base text-slate-900">
              <span>Total Payable</span>
              <span>₹{payment.totalPaid}</span>
            </div>
          </div>

          {isSimulated && (
            <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3.5 py-2.5">
              <strong>Test Sandbox Mode ({keyId}):</strong> Running instant HMAC-SHA256 verified Razorpay test settlement without live merchant keys.
            </div>
          )}

          {/* Method Tabs */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'upi', label: 'UPI / QR', icon: Smartphone },
              { id: 'card', label: 'Card', icon: CreditCard },
              { id: 'netbanking', label: 'NetBanking', icon: Building2 },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMethodTab(tab.id)}
                className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                  methodTab === tab.id
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {methodTab === 'upi' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UPI ID / VPA
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                placeholder="name@upi"
              />
            </div>
          )}

          {methodTab === 'card' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Test Card Number</label>
                <input
                  type="text"
                  readOnly
                  value="4111 •••• •••• 1111"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  readOnly
                  value="12/28"
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                />
                <input
                  type="text"
                  readOnly
                  value="•••"
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                />
              </div>
            </div>
          )}

          {methodTab === 'netbanking' && (
            <div className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
              Selected Bank: <strong>HDFC / ICICI / SBI Demo Gateway</strong>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handlePayNow}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <Lock className="w-4 h-4" />
            {loading ? 'Verifying Payment...' : `Pay ₹${payment.totalPaid} Securely`}
          </button>
        </div>
      </div>
    </div>
  );
}
