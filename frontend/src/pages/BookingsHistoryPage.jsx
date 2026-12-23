import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, FileText, ArrowRight, Calendar, CreditCard } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import InvoiceModal from '../components/InvoiceModal';

export default function BookingsHistoryPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [invoiceData, setInvoiceData] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/bookings/my?status=${statusFilter}`),
      api.get('/payments/my'),
    ])
      .then(([bkRes, payRes]) => {
        setBookings(bkRes.data.bookings || []);
        setPayments(payRes.data.payments || []);
      })
      .catch(() => {
        setBookings([]);
        setPayments([]);
      })
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const openInvoice = async (paymentId) => {
    try {
      const { data } = await api.get(`/payments/${paymentId}/invoice`);
      setInvoiceData(data.invoice);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Booking &amp; Payment History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track scheduled services, payment settlements, promo discounts, and official invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              tab === 'bookings'
                ? 'bg-brand-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Bookings ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              tab === 'payments'
                ? 'bg-brand-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Payment Records ({payments.length})
          </button>
          {tab === 'bookings' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="disputed">Disputed</option>
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : tab === 'bookings' ? (
        bookings.length === 0 ? (
          <EmptyState
            icon={History}
            title="No bookings found"
            description="Accepted quotations automatically become scheduled bookings here."
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((bk) => (
              <div
                key={bk._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">{bk.bookingNumber}</span>
                    <StatusBadge status={bk.status} />
                    <StatusBadge status={bk.paymentStatus} />
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                      {bk.category?.name}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {bk.serviceRequest?.title || 'Service Booking'}
                  </h3>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />{' '}
                      {new Date(bk.scheduledDate).toLocaleDateString()} ({bk.scheduledTimeSlot})
                    </span>
                    <span>
                      {user?.role === 'worker' ? 'Customer' : 'Worker'}:{' '}
                      <strong className="text-slate-700">
                        {user?.role === 'worker' ? bk.customer?.name : bk.worker?.name}
                      </strong>
                    </span>
                    <span>
                      Final Total: <strong className="text-slate-900">₹{bk.finalAmount}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {bk.payment && (
                    <button
                      type="button"
                      onClick={() => openInvoice(bk.payment._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
                    >
                      <FileText className="w-4 h-4 text-brand-600" /> Invoice
                    </button>
                  )}
                  <Link
                    to={`/requests/${bk.serviceRequest?._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                  >
                    Open Workspace <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payment records yet"
          description="Completed Razorpay and Cash payments with itemized invoices appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Discount</th>
                  <th className="px-5 py-3">Total Paid</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-5 py-3 font-mono text-xs font-bold text-slate-900">
                      {p.invoiceNumber}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900 text-xs">
                        {p.serviceRequest?.title || p.booking?.bookingNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-5 py-3 uppercase text-xs font-bold text-slate-700">
                      {p.method}
                    </td>
                    <td className="px-5 py-3 text-xs text-emerald-700 font-semibold">
                      {p.discountAmount > 0 ? `-₹${p.discountAmount} (${p.promoCode})` : '—'}
                    </td>
                    <td className="px-5 py-3 font-extrabold text-slate-900">₹{p.totalPaid}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openInvoice(p._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                      >
                        <FileText className="w-3.5 h-3.5" /> Invoice
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {invoiceData && <InvoiceModal invoice={invoiceData} onClose={() => setInvoiceData(null)} />}
    </div>
  );
}
