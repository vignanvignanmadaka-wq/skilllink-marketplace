import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Send, ShieldCheck } from 'lucide-react';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

export default function DisputesPage() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState({});

  const load = async () => {
    try {
      const { data } = await api.get('/disputes/my');
      setDisputes(data.disputes || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSendMessage = async (disputeId) => {
    const content = (replyText[disputeId] || '').trim();
    if (!content) return;
    await api.post(`/disputes/${disputeId}/messages`, { content });
    setReplyText((prev) => ({ ...prev, [disputeId]: '' }));
    await load();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Dispute Management Center
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Transparent resolution thread for service complaints, quality concerns, or billing disputes.
        </p>
      </div>

      {loading ? (
        <div className="h-48 bg-slate-200 rounded-3xl animate-pulse" />
      ) : disputes.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No disputes on record"
          description="If you ever encounter an issue with a booking, you can raise a dispute directly from the booking workspace."
        />
      ) : (
        <div className="space-y-5">
          {disputes.map((d) => (
            <div
              key={d._id}
              className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-slate-400">
                      {d.disputeCode}
                    </span>
                    <StatusBadge status={d.status} />
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold capitalize">
                      {d.reason?.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">
                    {d.serviceRequest?.title || d.booking?.bookingNumber}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Raised by <strong>{d.raisedBy?.name}</strong> against{' '}
                    <strong>{d.againstUser?.name}</strong> • Booking {d.booking?.bookingNumber}
                  </p>
                </div>

                <Link
                  to={`/requests/${d.serviceRequest?._id}`}
                  className="text-xs font-bold text-brand-600 hover:underline"
                >
                  View Booking →
                </Link>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-700 space-y-1">
                <p>{d.description}</p>
                {d.requestedResolution && (
                  <p className="text-xs text-slate-500">
                    <strong>Requested Resolution:</strong> {d.requestedResolution}
                  </p>
                )}
              </div>

              {d.resolutionOutcome && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Administrator Resolution:</strong> {d.resolutionOutcome}
                    {d.adminRemarks && <p className="mt-1 opacity-90">{d.adminRemarks}</p>}
                  </div>
                </div>
              )}

              {/* Discussion Thread */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Case Discussion
                </p>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {(d.messages || []).map((m, idx) => (
                    <div
                      key={m._id || idx}
                      className="text-xs bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5"
                    >
                      <span className="font-bold text-slate-800">
                        {m.sender?.name || 'Participant'} ({m.senderRole}):
                      </span>{' '}
                      <span className="text-slate-700">{m.content}</span>
                    </div>
                  ))}
                </div>

                {['open', 'under_review'].includes(d.status) && (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={replyText[d._id] || ''}
                      onChange={(e) =>
                        setReplyText((prev) => ({ ...prev, [d._id]: e.target.value }))
                      }
                      placeholder="Add evidence note or response..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendMessage(d._id)}
                      className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" /> Post
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
