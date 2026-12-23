import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  Briefcase,
  MapPin,
  Calendar,
  ArrowRight,
  Send,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

export default function WorkerDashboard() {
  const { user, workerProfile } = useAuth();
  const [tab, setTab] = useState('jobs');
  const [scope, setScope] = useState('matched');
  const [jobs, setJobs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [quoteModalJob, setQuoteModalJob] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    amount: '',
    estimatedDuration: '2-3 hours',
    notes: '',
    materialsIncluded: false,
  });
  const [quoteError, setQuoteError] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, quotesRes, bkRes] = await Promise.all([
        api.get(`/requests/available?scope=${scope}`),
        api.get('/quotations/my'),
        api.get('/bookings/my'),
      ]);
      setJobs(jobsRes.data.jobs || []);
      setQuotations(quotesRes.data.quotations || []);
      setBookings(bkRes.data.bookings || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openQuoteModal = (job) => {
    setQuoteModalJob(job);
    setQuoteForm({
      amount: job.budget?.max || 1000,
      estimatedDuration: '2-3 hours',
      notes: '',
      materialsIncluded: false,
    });
    setQuoteError('');
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setSubmittingQuote(true);
    setQuoteError('');
    try {
      await api.post('/quotations', {
        serviceRequestId: quoteModalJob._id,
        amount: Number(quoteForm.amount),
        estimatedDuration: quoteForm.estimatedDuration,
        notes: quoteForm.notes,
        materialsIncluded: quoteForm.materialsIncluded,
      });
      setQuoteModalJob(null);
      await loadData();
      setTab('quotes');
    } catch (err) {
      setQuoteError(getErrorMessage(err, 'Could not submit quotation.'));
    } finally {
      setSubmittingQuote(false);
    }
  };

  const handleBookingQuickUpdate = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, {
        status,
        note: `Updated from Worker Dashboard to ${status.replace('_', ' ')}`,
      });
      await loadData();
    } catch {
      // ignore
    }
  };

  const handleConfirmCashQuick = async (paymentId) => {
    try {
      await api.patch(`/payments/${paymentId}/confirm-cash`, {});
      await loadData();
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Worker Workspace — {user?.name}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {workerProfile?.specialization || 'Complete your professional profile'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/worker/profile"
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            Profile &amp; Verification
          </Link>
          <Link
            to="/bookings"
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-sm"
          >
            My Assigned Bookings ({bookings.length})
          </Link>
        </div>
      </div>

      {/* Verification Status Banner */}
      {workerProfile && !workerProfile.isVerified ? (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-950">
                Verification Status: <StatusBadge status={workerProfile.verificationStatus} />
              </p>
              <p className="text-xs sm:text-sm text-amber-900 mt-1">
                {workerProfile.verificationStatus === 'pending'
                  ? 'Your documents are under administrator review. Once approved, you can quote on verified job requests.'
                  : 'Submit your ID or trade license documents to get Verified and unlock verified job opportunities.'}
              </p>
            </div>
          </div>
          <Link
            to="/worker/profile"
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 text-center"
          >
            Upload Verification Docs
          </Link>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5 flex items-center gap-2.5 text-sm text-emerald-900">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            <strong>Verified Professional Badge Active:</strong> You have full access to quote on all verified marketplace requests.
          </span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-slate-400">Open Job Leads</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{jobs.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-slate-400">My Quotations</p>
          <p className="text-2xl font-extrabold text-brand-700 mt-1">{quotations.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-slate-400">Completed Jobs</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {workerProfile?.completedJobs || 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-slate-400">Average Rating</p>
          <p className="text-2xl font-extrabold text-amber-500 mt-1">
            {Number(workerProfile?.ratingAvg || 0).toFixed(1)}★
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('jobs')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              tab === 'jobs'
                ? 'bg-brand-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Available Jobs ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('quotes')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              tab === 'quotes'
                ? 'bg-brand-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            My Quotations &amp; Negotiations ({quotations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('assigned')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              tab === 'assigned'
                ? 'bg-brand-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Assigned Work ({bookings.length})
          </button>
        </div>

        {tab === 'jobs' && (
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setScope('matched')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                scope === 'matched' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Matched Categories
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                scope === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              All Open Requests
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : tab === 'jobs' ? (
        jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No open jobs in this filter"
            description="Try switching to 'All Open Requests' to explore opportunities across categories."
          />
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <div
                key={job._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">{job.requestCode}</span>
                    <StatusBadge status={job.status} />
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold">
                      {job.category?.name}
                    </span>
                    {job.targetWorker && (
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-bold">
                        Direct Request to You
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{job.description}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {job.location?.area ? `${job.location.area}, ` : ''}
                      {job.location?.city}
                      {typeof job.distanceKm === 'number' && ` (${job.distanceKm} km)`}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />{' '}
                      {new Date(job.preferredDate).toLocaleDateString()} • {job.preferredTimeSlot}
                    </span>
                    <span>
                      Customer Budget:{' '}
                      <strong className="text-slate-900">
                        ₹{job.budget?.min || 0} – ₹{job.budget?.max}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Link
                    to={`/requests/${job._id}`}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </Link>
                  {job.myQuotation ? (
                    <Link
                      to={`/requests/${job._id}`}
                      className="px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold"
                    >
                      Quoted ₹{job.myQuotation.currentAmount}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={!job.canQuote}
                      onClick={() => openQuoteModal(job)}
                      title={
                        !job.canQuote
                          ? 'Verification required to quote on verified jobs'
                          : 'Submit Quotation'
                      }
                      className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {job.canQuote ? 'Submit Quote' : 'Verification Required'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'quotes' ? (
        quotations.length === 0 ? (
          <EmptyState
            icon={Send}
            title="No quotations submitted yet"
            description="Discover open jobs and submit your competitive quotation."
          />
        ) : (
          <div className="space-y-4">
            {quotations.map((qt) => (
              <div
                key={qt._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={qt.status} />
                    {qt.status === 'negotiating' && qt.lastActionBy === 'customer' && (
                      <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        Customer Counter-Offer Awaiting Reply!
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 mt-1.5">
                    {qt.serviceRequest?.title || 'Service Request'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Customer: {qt.serviceRequest?.customer?.name} • Current Offer:{' '}
                    <strong className="text-slate-900">₹{qt.currentAmount}</strong> (Initial: ₹
                    {qt.initialAmount})
                  </p>
                </div>
                <Link
                  to={`/requests/${qt.serviceRequest?._id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shrink-0"
                >
                  Open Negotiation &amp; Job <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        )
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No assigned jobs yet"
          description="Once a customer accepts your quotation, the scheduled booking appears here."
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((bk) => (
            <div
              key={bk._id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">{bk.bookingNumber}</span>
                  <StatusBadge status={bk.status} />
                  <StatusBadge status={bk.paymentStatus} />
                </div>
                <h3 className="font-bold text-slate-900">
                  {bk.serviceRequest?.title || 'Assigned Service'}
                </h3>
                <p className="text-xs text-slate-500">
                  Customer: <strong>{bk.customer?.name}</strong> • Scheduled:{' '}
                  {new Date(bk.scheduledDate).toLocaleDateString()} ({bk.scheduledTimeSlot}) •
                  Agreed: <strong className="text-slate-900">₹{bk.agreedAmount}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {bk.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => handleBookingQuickUpdate(bk._id, 'scheduled')}
                    className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold"
                  >
                    Confirm Schedule
                  </button>
                )}
                {['confirmed', 'scheduled'].includes(bk.status) && (
                  <button
                    type="button"
                    onClick={() => handleBookingQuickUpdate(bk._id, 'in_progress')}
                    className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold"
                  >
                    Start Work
                  </button>
                )}
                {bk.status === 'in_progress' && (
                  <button
                    type="button"
                    onClick={() => handleBookingQuickUpdate(bk._id, 'completed')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Mark Completed
                  </button>
                )}
                {bk.payment?.status === 'pending_cash' && (
                  <button
                    type="button"
                    onClick={() => handleConfirmCashQuick(bk.payment._id)}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                  >
                    Confirm Cash Received
                  </button>
                )}
                <Link
                  to={`/requests/${bk.serviceRequest?._id}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
                >
                  Open Job <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submit Quotation Modal */}
      {quoteModalJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Submit Quotation</h3>
                <p className="text-xs text-slate-500 mt-0.5">{quoteModalJob.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalJob(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuoteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quoted Charge (₹) * (Customer budget: ₹{quoteModalJob.budget?.min || 0}–₹
                  {quoteModalJob.budget?.max})
                </label>
                <input
                  type="number"
                  required
                  min={50}
                  value={quoteForm.amount}
                  onChange={(e) => setQuoteForm({ ...quoteForm, amount: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Estimated Duration
                </label>
                <input
                  type="text"
                  value={quoteForm.estimatedDuration}
                  onChange={(e) =>
                    setQuoteForm({ ...quoteForm, estimatedDuration: e.target.value })
                  }
                  placeholder="e.g. 2-3 hours"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Scope &amp; Quotation Notes
                </label>
                <textarea
                  rows={3}
                  value={quoteForm.notes}
                  onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
                  placeholder="Explain what is included in your price..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={quoteForm.materialsIncluded}
                  onChange={(e) =>
                    setQuoteForm({ ...quoteForm, materialsIncluded: e.target.checked })
                  }
                  className="rounded text-brand-600"
                />
                Minor consumables / basic materials included
              </label>

              {quoteError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {quoteError}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingQuote}
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm"
              >
                {submittingQuote ? 'Submitting...' : 'Send Quotation to Customer'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
