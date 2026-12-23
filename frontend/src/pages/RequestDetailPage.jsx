import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  ShieldCheck,
  MessageSquare,
  Send,
  CreditCard,
  Banknote,
  FileText,
  AlertTriangle,
  CheckCircle2,
  ArrowRightLeft,
  Tag,
  Star,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import StarRating from '../components/StarRating';
import RazorpayModal from '../components/RazorpayModal';
import InvoiceModal from '../components/InvoiceModal';

export default function RequestDetailPage() {
  const { id } = useParams();
  const { user, workerProfile } = useAuth();

  const [data, setData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Worker initial quote form
  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteDuration, setQuoteDuration] = useState('2-3 hours');
  const [quoteNotes, setQuoteNotes] = useState('');

  // Negotiation state per quotation
  const [negInputs, setNegInputs] = useState({});

  // Booking status update note
  const [statusNote, setStatusNote] = useState('');

  // Promo & Payment state
  const [promoCode, setPromoCode] = useState('');
  const [promoPreview, setPromoPreview] = useState(null);
  const [razorpayOrder, setRazorpayOrder] = useState(null);
  const [invoiceModalData, setInvoiceModalData] = useState(null);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewTags, setReviewTags] = useState(['Punctual', 'Clean Work']);
  const [workerReply, setWorkerReply] = useState('');

  // Chat state
  const [chatText, setChatText] = useState('');

  // Dispute modal state
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('work_quality');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeRes, setDisputeRes] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [reqRes, msgRes] = await Promise.all([
        api.get(`/requests/${id}`),
        api.get(`/messages/request/${id}`),
      ]);
      setData(reqRes.data);
      setMessages(msgRes.data.messages || []);
      if (!quoteAmount && reqRes.data.request?.budget?.max) {
        setQuoteAmount(String(reqRes.data.request.budget.max));
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id, quoteAmount]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showMsg = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 5000);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 bg-slate-200 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!data?.request) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold">Service request not found</h2>
      </div>
    );
  }

  const { request, quotations = [], booking, payment, review, dispute } = data;
  const isCustomer = user?._id === request.customer?._id;
  const isWorker = user?.role === 'worker';
  const myWorkerQuote = quotations.find((q) => q.worker?._id === user?._id);

  const handleWorkerSubmitQuote = async (e) => {
    e.preventDefault();
    try {
      await api.post('/quotations', {
        serviceRequestId: request._id,
        amount: Number(quoteAmount),
        estimatedDuration: quoteDuration,
        notes: quoteNotes,
      });
      showMsg('success', 'Quotation submitted to customer!');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleNegotiate = async (quotationId) => {
    const entry = negInputs[quotationId] || {};
    if (!entry.amount) return;
    try {
      await api.post(`/quotations/${quotationId}/negotiate`, {
        amount: Number(entry.amount),
        message: entry.message || '',
      });
      setNegInputs((prev) => ({ ...prev, [quotationId]: { amount: '', message: '' } }));
      showMsg('success', 'Counter-offer sent!');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleAcceptQuote = async (quotationId) => {
    const entry = negInputs[quotationId] || {};
    try {
      await api.post(`/quotations/${quotationId}/accept`, {
        ...(entry.scheduledDate ? { scheduledDate: entry.scheduledDate } : {}),
        ...(entry.scheduledTimeSlot ? { scheduledTimeSlot: entry.scheduledTimeSlot } : {}),
      });
      showMsg('success', 'Booking confirmed!');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleCancelRequest = async () => {
    try {
      await api.patch(`/requests/${request._id}/cancel`, {
        reason: 'Cancelled by customer',
      });
      showMsg('success', 'Service request cancelled.');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleRejectQuote = async (quotationId) => {
    try {
      await api.post(`/quotations/${quotationId}/reject`, {});
      showMsg('success', 'Quotation updated.');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleBookingStatus = async (nextStatus) => {
    try {
      await api.patch(`/bookings/${booking._id}/status`, {
        status: nextStatus,
        note: statusNote || `Marked ${nextStatus.replace('_', ' ')}`,
      });
      setStatusNote('');
      showMsg('success', `Job status updated to ${nextStatus.replace('_', ' ')}`);
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim() || !booking) return;
    try {
      const res = await api.post('/payments/apply-promo', {
        bookingId: booking._id,
        code: promoCode.trim(),
      });
      setPromoPreview(res.data);
      showMsg('success', `Promo ${res.data.code} applied! Save ₹${res.data.discountAmount}`);
    } catch (err) {
      setPromoPreview(null);
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleStartRazorpay = async () => {
    try {
      const res = await api.post('/payments/razorpay/order', {
        bookingId: booking._id,
        promoCode: promoPreview?.code || '',
      });
      setRazorpayOrder(res.data);
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handlePayCash = async () => {
    try {
      await api.post('/payments/cash', {
        bookingId: booking._id,
        promoCode: promoPreview?.code || '',
      });
      showMsg('success', 'Cash on Service selected. Worker can confirm receipt upon payment.');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleWorkerConfirmCash = async () => {
    try {
      await api.patch(`/payments/${payment._id}/confirm-cash`, {});
      showMsg('success', 'Cash receipt confirmed and invoice issued!');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleOpenInvoice = async () => {
    if (!payment?._id) return;
    try {
      const res = await api.get(`/payments/${payment._id}/invoice`);
      setInvoiceModalData(res.data.invoice);
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        bookingId: booking._id,
        rating: reviewRating,
        comment: reviewComment,
        tags: reviewTags,
      });
      showMsg('success', 'Thank you for submitting your rating and review!');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleWorkerReplyReview = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/reviews/${review._id}/reply`, { workerReply });
      showMsg('success', 'Reply posted!');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const chatRecipientId = isCustomer
    ? booking?.worker?._id ||
      request.assignedWorker?._id ||
      request.targetWorker?._id ||
      quotations[0]?.worker?._id
    : request.customer?._id;

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !chatRecipientId) return;
    try {
      await api.post('/messages', {
        serviceRequestId: request._id,
        recipientId: chatRecipientId,
        content: chatText,
      });
      setChatText('');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  const handleRaiseDispute = async (e) => {
    e.preventDefault();
    try {
      await api.post('/disputes', {
        bookingId: booking._id,
        reason: disputeReason,
        description: disputeDesc,
        requestedResolution: disputeRes,
      });
      setDisputeOpen(false);
      showMsg('success', 'Dispute submitted for administrator mediation.');
      await loadAll();
    } catch (err) {
      showMsg('error', getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {feedback.text && (
        <div
          className={`px-4 py-3 rounded-2xl border text-sm font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Request Summary Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-bold text-slate-400">
              {request.requestCode}
            </span>
            <StatusBadge status={request.status} />
            <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold">
              {request.category?.name}
            </span>
            {request.verifiedOnly && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified Pros Only
              </span>
            )}
          </div>
          <span className="text-sm font-bold text-slate-900">
            Budget: ₹{request.budget?.min || 0} – ₹{request.budget?.max}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
          {request.title}
        </h1>
        <p className="text-sm text-slate-700 mt-2 leading-relaxed">{request.description}</p>

        {request.additionalRequirements && (
          <p className="mt-2 text-xs text-slate-500">
            <strong>Additional Notes:</strong> {request.additionalRequirements}
          </p>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-400" />
              {request.location?.address}, {request.location?.area ? `${request.location.area}, ` : ''}
              {request.location?.city}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              {new Date(request.preferredDate).toLocaleDateString()} • {request.preferredTimeSlot}
            </span>
            <span>
              Customer: <strong>{request.customer?.name}</strong>
            </span>
          </div>
          {isCustomer && ['open', 'quoted', 'negotiating'].includes(request.status) && (
            <button
              type="button"
              onClick={handleCancelRequest}
              className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold"
            >
              Cancel Request
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Quotations / Booking / Payment / Review */}
        <div className="lg:col-span-2 space-y-6">
          {/* Worker New Quote Form (if open & worker hasn't quoted yet) */}
          {isWorker &&
            ['open', 'quoted', 'negotiating'].includes(request.status) &&
            !myWorkerQuote && (
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-slate-900 mb-3">
                  Submit Your Price Quotation
                </h2>
                {request.verifiedOnly && !workerProfile?.isVerified ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
                    Verification required to bid on this request.{' '}
                    <Link to="/worker/profile" className="font-bold underline">
                      Submit Documents →
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleWorkerSubmitQuote} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Quote Amount (₹) *
                        </label>
                        <input
                          type="number"
                          required
                          min={50}
                          value={quoteAmount}
                          onChange={(e) => setQuoteAmount(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Estimated Duration
                        </label>
                        <input
                          type="text"
                          value={quoteDuration}
                          onChange={(e) => setQuoteDuration(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                        />
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={quoteNotes}
                      onChange={(e) => setQuoteNotes(e.target.value)}
                      placeholder="Scope of work and materials breakdown..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                    >
                      Submit Quotation
                    </button>
                  </form>
                )}
              </div>
            )}

          {/* Quotations & Price Negotiation Section */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-brand-600" />
              Quotations &amp; Price Negotiation ({quotations.length})
            </h2>

            {quotations.length === 0 ? (
              <p className="text-sm text-slate-500">
                No quotations submitted yet. Verified workers matching this category have been notified.
              </p>
            ) : (
              <div className="space-y-4">
                {isCustomer && quotations.length >= 2 && (
                  <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-slate-50/70">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="px-3.5 py-2.5">Worker</th>
                          <th className="px-3.5 py-2.5">Rating / Exp</th>
                          <th className="px-3.5 py-2.5">Duration</th>
                          <th className="px-3.5 py-2.5">Materials</th>
                          <th className="px-3.5 py-2.5">Quote</th>
                          <th className="px-3.5 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {quotations.map((qt) => (
                          <tr key={`cmp-${qt._id}`} className="bg-white">
                            <td className="px-3.5 py-2.5 font-bold text-slate-900">
                              {qt.worker?.name}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-600">
                              ★ {qt.workerProfile?.ratingAvg || 0} •{' '}
                              {qt.workerProfile?.experienceYears || 0} yrs
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-600">{qt.estimatedDuration}</td>
                            <td className="px-3.5 py-2.5 text-slate-600">
                              {qt.materialsIncluded ? 'Included' : 'Extra / On Site'}
                            </td>
                            <td className="px-3.5 py-2.5 font-extrabold text-brand-700">
                              ₹{qt.currentAmount}
                            </td>
                            <td className="px-3.5 py-2.5">
                              <StatusBadge status={qt.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {quotations.map((qt) => {
                  const canNegotiate = ['pending', 'negotiating'].includes(qt.status);
                  const canWorkerAccept =
                    isWorker && canNegotiate && qt.lastActionBy === 'customer';
                  const inputState = negInputs[qt._id] || { amount: '', message: '' };

                  return (
                    <div
                      key={qt._id}
                      className={`border rounded-2xl p-5 space-y-4 ${
                        qt.status === 'accepted'
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900">
                              {qt.worker?.name || 'Worker'}
                            </span>
                            {qt.workerProfile?.isVerified && (
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            )}
                            <StatusBadge status={qt.status} />
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {qt.workerProfile?.specialization} • Est. {qt.estimatedDuration}
                            {qt.workerProfile?.ratingAvg
                              ? ` • ★ ${qt.workerProfile.ratingAvg}`
                              : ''}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="text-xs text-slate-400">Current Quote</p>
                          <p className="text-2xl font-extrabold text-brand-700">
                            ₹{qt.currentAmount}
                          </p>
                        </div>
                      </div>

                      {qt.notes && (
                        <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100">
                          {qt.notes}
                        </p>
                      )}

                      {/* Negotiation Timeline */}
                      {qt.negotiationHistory?.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Negotiation Log
                          </p>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {qt.negotiationHistory.map((h, i) => (
                              <div
                                key={h._id || i}
                                className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg"
                              >
                                <div>
                                  <span className="font-bold capitalize text-slate-800">
                                    {h.senderRole}:
                                  </span>{' '}
                                  <span className="text-slate-600">{h.message}</span>
                                </div>
                                <span className="font-bold text-slate-900 ml-3 shrink-0">
                                  ₹{h.amount}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Negotiation Actions */}
                      {canNegotiate && (isCustomer || isWorker) && (
                        <div className="pt-3 border-t border-slate-100 space-y-3">
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="number"
                              min={50}
                              value={inputState.amount}
                              onChange={(e) =>
                                setNegInputs((p) => ({
                                  ...p,
                                  [qt._id]: { ...inputState, amount: e.target.value },
                                }))
                              }
                              placeholder="Counter amount (₹)"
                              className="sm:w-40 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                            />
                            <input
                              type="text"
                              value={inputState.message}
                              onChange={(e) =>
                                setNegInputs((p) => ({
                                  ...p,
                                  [qt._id]: { ...inputState, message: e.target.value },
                                }))
                              }
                              placeholder="Optional negotiation note..."
                              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleNegotiate(qt._id)}
                              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0"
                            >
                              Send Counter-Offer
                            </button>
                          </div>

                          {isCustomer && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="date"
                                value={inputState.scheduledDate || ''}
                                onChange={(e) =>
                                  setNegInputs((p) => ({
                                    ...p,
                                    [qt._id]: { ...inputState, scheduledDate: e.target.value },
                                  }))
                                }
                                title="Confirm or adjust scheduled date"
                                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                              />
                              <select
                                value={inputState.scheduledTimeSlot || ''}
                                onChange={(e) =>
                                  setNegInputs((p) => ({
                                    ...p,
                                    [qt._id]: { ...inputState, scheduledTimeSlot: e.target.value },
                                  }))
                                }
                                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                              >
                                <option value="">Keep slot ({request.preferredTimeSlot})</option>
                                <option>Morning (9 AM - 12 PM)</option>
                                <option>Afternoon (12 PM - 4 PM)</option>
                                <option>Evening (4 PM - 7 PM)</option>
                              </select>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            {(isCustomer || canWorkerAccept) && (
                              <button
                                type="button"
                                onClick={() => handleAcceptQuote(qt._id)}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                Accept ₹{qt.currentAmount} &amp; Confirm Booking
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRejectQuote(qt._id)}
                              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                            >
                              {isWorker ? 'Withdraw Quote' : 'Decline'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Booking Progress & Payment Section */}
          {booking && (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-slate-400">{booking.bookingNumber}</p>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Booking Schedule &amp; Job Status Tracking
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={booking.status} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>
              </div>

              {/* Status Milestones */}
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {['confirmed', 'scheduled', 'in_progress', 'completed'].map((step, idx) => {
                  const order = ['confirmed', 'scheduled', 'in_progress', 'completed'];
                  const currentIdx = order.indexOf(
                    booking.status === 'disputed' ? 'completed' : booking.status
                  );
                  const reached = currentIdx >= idx;
                  return (
                    <div
                      key={step}
                      className={`py-2 px-2 rounded-xl border font-bold ${
                        reached
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      {step.replace('_', ' ').toUpperCase()}
                    </div>
                  );
                })}
              </div>

              {/* Worker Progress Actions */}
              {(isWorker || user?.role === 'admin') &&
                ['confirmed', 'scheduled', 'in_progress'].includes(booking.status) && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <p className="text-xs font-bold text-slate-700">Update Job Progress</p>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Progress or completion notes for customer..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      {booking.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleBookingStatus('scheduled')}
                          className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold"
                        >
                          Confirm Schedule
                        </button>
                      )}
                      {['confirmed', 'scheduled'].includes(booking.status) && (
                        <button
                          type="button"
                          onClick={() => handleBookingStatus('in_progress')}
                          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold"
                        >
                          Start Work (In Progress)
                        </button>
                      )}
                      {booking.status === 'in_progress' && (
                        <button
                          type="button"
                          onClick={() => handleBookingStatus('completed')}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          Mark Service Completed
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {/* Payment & Invoice Box */}
              <div className="pt-4 border-t border-slate-200 space-y-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Payment &amp; Invoice Summary
                </h3>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Agreed Service Charge</span>
                    <strong>₹{booking.agreedAmount}</strong>
                  </div>
                  {(promoPreview?.discountAmount || booking.discountAmount) > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>
                        Promo Discount ({promoPreview?.code || booking.promoCode})
                      </span>
                      <span>-₹{promoPreview?.discountAmount || booking.discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">Platform Protection Fee</span>
                    <span>₹{booking.platformFee}</span>
                  </div>
                  <div className="border-t border-slate-200 pt-2 flex justify-between font-extrabold text-base">
                    <span>Total Amount</span>
                    <span className="text-brand-700">
                      ₹{promoPreview ? promoPreview.finalAmount : booking.finalAmount}
                    </span>
                  </div>
                </div>

                {/* Unpaid Customer Controls */}
                {isCustomer && booking.paymentStatus === 'unpaid' && (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          placeholder="Promo code (try WELCOME20 or SKILL150)"
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs outline-none uppercase"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                      >
                        Apply Promo
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={handleStartRazorpay}
                        className="py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                      >
                        <CreditCard className="w-4 h-4" /> Pay Online (Razorpay)
                      </button>
                      <button
                        type="button"
                        onClick={handlePayCash}
                        className="py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-2"
                      >
                        <Banknote className="w-4 h-4 text-emerald-600" /> Pay Cash on Service
                      </button>
                    </div>
                  </div>
                )}

                {/* Pending Cash Worker Confirmation */}
                {payment?.status === 'pending_cash' && (isWorker || user?.role === 'admin') && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-amber-900">
                      Customer chose Cash Payment (₹{payment.totalPaid}). Confirm once cash is received.
                    </p>
                    <button
                      type="button"
                      onClick={handleWorkerConfirmCash}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                    >
                      Confirm Cash Received
                    </button>
                  </div>
                )}

                {payment && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-slate-500">
                      Invoice: <strong className="text-slate-900">{payment.invoiceNumber}</strong> •{' '}
                      Method: <strong className="uppercase">{payment.method}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenInvoice}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                    >
                      <FileText className="w-4 h-4" /> View &amp; Print Invoice
                    </button>
                  </div>
                )}
              </div>

              {/* Raise Dispute Button */}
              {!dispute && ['in_progress', 'completed'].includes(booking.status) && (
                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setDisputeOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700"
                  >
                    <AlertTriangle className="w-4 h-4" /> Report Issue / Raise Dispute
                  </button>
                </div>
              )}

              {dispute && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="text-xs text-rose-900">
                    <strong>Dispute {dispute.disputeCode}:</strong>{' '}
                    <StatusBadge status={dispute.status} className="ml-1" />
                    <p className="mt-1">{dispute.description}</p>
                  </div>
                  <Link
                    to="/disputes"
                    className="text-xs font-bold text-rose-700 hover:underline shrink-0"
                  >
                    Open Dispute →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Customer Review Section */}
          {booking?.status === 'completed' && (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" /> Service Rating &amp; Review
              </h3>

              {review ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <StarRating value={review.rating} showValue size="md" />
                    <span className="text-xs text-slate-400">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{review.comment}</p>
                  {review.workerReply ? (
                    <div className="pl-3 border-l-2 border-brand-400 text-xs text-slate-600">
                      <strong>Worker Reply:</strong> {review.workerReply}
                    </div>
                  ) : (
                    isWorker && (
                      <form onSubmit={handleWorkerReplyReview} className="flex gap-2">
                        <input
                          type="text"
                          required
                          value={workerReply}
                          onChange={(e) => setWorkerReply(e.target.value)}
                          placeholder="Write a polite reply to this review..."
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
                        >
                          Reply
                        </button>
                      </form>
                    )
                  )}
                </div>
              ) : isCustomer ? (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Rate Your Experience
                    </label>
                    <StarRating value={reviewRating} onChange={setReviewRating} size="lg" showValue />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['Punctual', 'Clean Work', 'Fair Pricing', 'Expert Knowledge'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setReviewTags((prev) =>
                            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          reviewTags.includes(tag)
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share how the service went..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                  >
                    Submit Review
                  </button>
                </form>
              ) : (
                <p className="text-sm text-slate-500">Awaiting customer review.</p>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Contextual Messaging + Timeline */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col h-[460px]">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
              <MessageSquare className="w-4 h-4 text-brand-600" /> Direct Job Chat
            </h3>

            <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
              {messages.length === 0 ? (
                <p className="text-xs text-slate-400 text-center mt-10">
                  No messages yet. Discuss timing, access, or parts here.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.sender?._id === user?._id;
                  return (
                    <div
                      key={m._id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs ${
                          mine
                            ? 'bg-brand-600 text-white'
                            : 'bg-slate-100 text-slate-800 border border-slate-200'
                        }`}
                      >
                        <p className="font-bold text-[10px] opacity-80 mb-0.5">
                          {m.sender?.name}
                        </p>
                        <p>{m.content}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {chatRecipientId ? (
              <form onSubmit={handleSendChat} className="pt-3 border-t border-slate-100 flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                Chat activates once a worker submits a quote or is selected.
              </p>
            )}
          </div>

          {/* Status Audit Log */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3">Activity Timeline</h3>
            <div className="space-y-3">
              {(booking?.timeline || request.statusHistory || []).map((ev, i) => (
                <div key={i} className="flex gap-2.5 text-xs">
                  <div className="w-2 h-2 rounded-full bg-brand-600 mt-1.5 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-800 capitalize">
                      {ev.status?.replace('_', ' ')}
                    </p>
                    <p className="text-slate-600">{ev.note}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(ev.timestamp || ev.changedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Razorpay Modal */}
      {razorpayOrder && (
        <RazorpayModal
          orderData={razorpayOrder}
          booking={booking}
          onClose={() => setRazorpayOrder(null)}
          onSuccess={() => {
            setRazorpayOrder(null);
            showMsg('success', 'Online payment completed & invoice generated!');
            loadAll();
          }}
        />
      )}

      {/* Invoice Modal */}
      {invoiceModalData && (
        <InvoiceModal invoice={invoiceModalData} onClose={() => setInvoiceModalData(null)} />
      )}

      {/* Raise Dispute Modal */}
      {disputeOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-extrabold text-slate-900 mb-3">Raise a Service Dispute</h3>
            <form onSubmit={handleRaiseDispute} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason</label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
                >
                  <option value="work_quality">Work Quality Issue</option>
                  <option value="pricing_discrepancy">Pricing Discrepancy</option>
                  <option value="no_show">No Show / Incomplete Visit</option>
                  <option value="delay">Severe Delay</option>
                  <option value="payment_issue">Payment Issue</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detailed Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={disputeDesc}
                  onChange={(e) => setDisputeDesc(e.target.value)}
                  placeholder="Describe the issue clearly for administrator review..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Requested Resolution
                </label>
                <input
                  type="text"
                  value={disputeRes}
                  onChange={(e) => setDisputeRes(e.target.value)}
                  placeholder="e.g. Free rework visit or partial fee adjustment"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDisputeOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  Submit Dispute
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
