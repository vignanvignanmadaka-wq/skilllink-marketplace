const STYLES = {
  open: 'bg-sky-50 text-sky-700 border-sky-200',
  quoted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  negotiating: 'bg-amber-50 text-amber-700 border-amber-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  scheduled: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  in_progress: 'bg-purple-50 text-purple-700 border-purple-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  busy: 'bg-amber-50 text-amber-700 border-amber-200',
  offline: 'bg-slate-100 text-slate-600 border-slate-200',
  unpaid: 'bg-slate-100 text-slate-700 border-slate-200',
  pending_cash: 'bg-amber-50 text-amber-700 border-amber-200',
  under_review: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  disputed: 'bg-rose-50 text-rose-700 border-rose-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  withdrawn: 'bg-slate-100 text-slate-600 border-slate-200',
  unverified: 'bg-slate-100 text-slate-600 border-slate-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ status, className = '' }) {
  const key = String(status || '').toLowerCase();
  const style = STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style} ${className}`}
    >
      {label || 'Unknown'}
    </span>
  );
}
