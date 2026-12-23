import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, FileText, ArrowRight, Tag, Calendar, MapPin } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/requests/my'),
      api.get('/bookings/my'),
      api.get('/promos/active'),
    ])
      .then(([reqRes, bkRes, prRes]) => {
        setRequests(reqRes.data.requests || []);
        setBookings(bkRes.data.bookings || []);
        setPromos(prRes.data.promos || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeQuotesCount = requests.filter((r) =>
    ['open', 'quoted', 'negotiating'].includes(r.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your service requests, compare worker quotes, track progress, and view invoices.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/workers"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <Search className="w-4 h-4" /> Browse Workers
          </Link>
          <Link
            to="/requests/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" /> Post Service Request
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Requests
          </p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{requests.length}</p>
          <p className="text-xs text-slate-500 mt-1">{activeQuotesCount} awaiting selection/quote</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Active &amp; Past Bookings
          </p>
          <p className="text-3xl font-extrabold text-brand-700 mt-2">{bookings.length}</p>
          <p className="text-xs text-slate-500 mt-1">{completedCount} completed services</p>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5" /> Available Promo Codes
          </p>
          <div className="mt-2 space-y-1">
            {promos.slice(0, 2).map((p) => (
              <p key={p._id} className="text-xs text-amber-900">
                <strong className="font-extrabold">{p.code}</strong> — {p.title}
              </p>
            ))}
            {promos.length === 0 && <p className="text-xs text-amber-800">No active promos right now.</p>}
          </div>
        </div>
      </div>

      {/* Service Requests List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold text-slate-900">My Service Requests</h2>
          <Link to="/bookings" className="text-sm font-semibold text-brand-600 hover:underline">
            View Booking History →
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No service requests yet"
            description="Submit your first request to receive competitive price quotations from verified professionals."
            action={
              <Link
                to="/requests/new"
                className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold"
              >
                Post a Service Request
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div
                key={req._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-brand-200 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-400">
                      {req.requestCode}
                    </span>
                    <StatusBadge status={req.status} />
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                      {req.category?.name}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{req.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {req.location?.area ? `${req.location.area}, ` : ''}
                      {req.location?.city}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />{' '}
                      {new Date(req.preferredDate).toLocaleDateString()} • {req.preferredTimeSlot}
                    </span>
                    <span>
                      Budget: <strong className="text-slate-700">₹{req.budget?.min || 0} – ₹{req.budget?.max}</strong>
                    </span>
                    {req.assignedWorker && (
                      <span>
                        Assigned: <strong className="text-brand-700">{req.assignedWorker.name}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-slate-400">Quotations</p>
                    <p className="text-lg font-extrabold text-slate-900">{req.quotationCount || 0}</p>
                  </div>
                  <Link
                    to={`/requests/${req._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    Manage &amp; Quotes <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
