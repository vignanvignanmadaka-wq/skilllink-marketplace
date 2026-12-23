import { Printer, X, CheckCircle2, Wrench } from 'lucide-react';

export default function InvoiceModal({ invoice, onClose }) {
  if (!invoice) return null;

  const booking = invoice.booking || {};
  const request = invoice.serviceRequest || {};
  const customer = invoice.customer || {};
  const worker = invoice.worker || {};

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between no-print">
          <h3 className="font-bold text-slate-900">Official Service Invoice</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              aria-label="Close invoice"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div id="printable-invoice" className="p-8 space-y-6 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-brand-700 font-extrabold text-xl">
                <Wrench className="w-5 h-5" /> SkillLink Marketplace
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Verified Skilled Workforce &amp; Service Booking Platform
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tax &amp; Payment Invoice
              </p>
              <p className="text-lg font-extrabold text-slate-900">{invoice.invoiceNumber}</p>
              <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {invoice.status === 'paid' ? 'PAID' : invoice.status?.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Billed To (Customer)
              </p>
              <p className="font-bold text-slate-900">{customer.name}</p>
              <p className="text-slate-600 text-xs mt-0.5">{customer.email}</p>
              {customer.phone && <p className="text-slate-600 text-xs">{customer.phone}</p>}
              {booking.serviceAddress && (
                <p className="text-slate-600 text-xs mt-1">{booking.serviceAddress}</p>
              )}
            </div>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Service Professional (Worker)
              </p>
              <p className="font-bold text-slate-900">{worker.name}</p>
              <p className="text-slate-600 text-xs mt-0.5">{worker.email}</p>
              {worker.phone && <p className="text-slate-600 text-xs">{worker.phone}</p>}
              <p className="text-slate-500 text-xs mt-1">
                Booking Ref: <strong>{booking.bookingNumber}</strong>
              </p>
            </div>
          </div>

          <div>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                  <th className="py-2.5">Description</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3">
                    <p className="font-semibold text-slate-900">
                      {request.title || 'Skilled Service Booking'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Request Code: {request.requestCode} • Scheduled:{' '}
                      {booking.scheduledDate
                        ? new Date(booking.scheduledDate).toLocaleDateString()
                        : '—'}{' '}
                      ({booking.scheduledTimeSlot})
                    </p>
                  </td>
                  <td className="py-3 text-right font-semibold text-slate-900">
                    ₹{invoice.baseAmount}
                  </td>
                </tr>
                {invoice.discountAmount > 0 && (
                  <tr>
                    <td className="py-2.5 text-emerald-700">
                      Promotional Discount ({invoice.promoCode})
                    </td>
                    <td className="py-2.5 text-right font-semibold text-emerald-700">
                      -₹{invoice.discountAmount}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-2.5 text-slate-600">Platform Protection &amp; Support Fee</td>
                  <td className="py-2.5 text-right text-slate-700">₹{invoice.platformFee}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300">
                  <td className="pt-3 font-extrabold text-base text-slate-900">
                    Total Amount ({invoice.currency || 'INR'})
                  </td>
                  <td className="pt-3 text-right font-extrabold text-lg text-brand-700">
                    ₹{invoice.totalPaid}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="pt-4 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
            <div>
              <p>
                Payment Method:{' '}
                <strong className="uppercase text-slate-700">{invoice.method}</strong>
                {invoice.razorpayPaymentId && ` • Txn ID: ${invoice.razorpayPaymentId}`}
              </p>
              <p>
                Issued On:{' '}
                {invoice.paidAt
                  ? new Date(invoice.paidAt).toLocaleString()
                  : new Date(invoice.createdAt).toLocaleString()}
              </p>
            </div>
            <p className="sm:text-right">Thank you for choosing SkillLink!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
