import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  ShieldCheck,
  Users,
  Layers,
  Briefcase,
  AlertTriangle,
  Tag,
  Check,
  X,
  Trash2,
  Plus,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import StatusBadge from '../components/StatusBadge';

const TABS = [
  { id: 'overview', label: 'Analytics', icon: BarChart3 },
  { id: 'verifications', label: 'Verifications', icon: ShieldCheck },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'jobs', label: 'Jobs & Bookings', icon: Briefcase },
  { id: 'disputes', label: 'Disputes', icon: AlertTriangle },
  { id: 'promos', label: 'Promo Offers', icon: Tag },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [verifFilter, setVerifFilter] = useState('all');
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [categories, setCategories] = useState([]);
  const [editingCatId, setEditingCatId] = useState(null);
  const [jobsData, setJobsData] = useState({ requests: [], bookings: [] });
  const [jobsSubTab, setJobsSubTab] = useState('requests');
  const [disputes, setDisputes] = useState([]);
  const [disputeFilter, setDisputeFilter] = useState('all');
  const [promos, setPromos] = useState([]);
  const [toast, setToast] = useState('');

  // Form states
  const [verifNotes, setVerifNotes] = useState({});
  const [newCat, setNewCat] = useState({
    name: '',
    description: '',
    icon: 'Wrench',
    suggestedMinRate: 300,
    suggestedMaxRate: 1500,
  });
  const [disputeResInput, setDisputeResInput] = useState({});
  const [newPromo, setNewPromo] = useState({
    code: '',
    title: '',
    description: '',
    discountType: 'percentage',
    discountValue: 15,
    maxDiscount: 300,
    minOrderAmount: 500,
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAll = useCallback(async () => {
    try {
      const [an, vf, us, ct, jb, dp, pr] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/verifications'),
        api.get('/admin/users'),
        api.get('/categories/admin/all'),
        api.get('/admin/jobs'),
        api.get('/admin/disputes'),
        api.get('/admin/promos'),
      ]);
      setAnalytics(an.data);
      setVerifications(vf.data.verifications || []);
      setUsers(us.data.users || []);
      setCategories(ct.data.categories || []);
      setJobsData(jb.data);
      setDisputes(dp.data.disputes || []);
      setPromos(pr.data.promos || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleVerificationDecision = async (id, decision) => {
    try {
      await api.patch(`/admin/verifications/${id}`, {
        decision,
        notes: verifNotes[id] || '',
      });
      notify(`Worker verification ${decision}.`);
      loadAll();
    } catch (err) {
      notify(getErrorMessage(err));
    }
  };

  const handleToggleUser = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}/status`, { isActive: !u.isActive });
      notify(`${u.name} is now ${!u.isActive ? 'active' : 'suspended'}.`);
      loadAll();
    } catch (err) {
      notify(getErrorMessage(err));
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCatId) {
        await api.put(`/categories/${editingCatId}`, newCat);
        notify('Service category updated.');
      } else {
        await api.post('/categories', newCat);
        notify('Service category created.');
      }
      setEditingCatId(null);
      setNewCat({
        name: '',
        description: '',
        icon: 'Wrench',
        suggestedMinRate: 300,
        suggestedMaxRate: 1500,
      });
      loadAll();
    } catch (err) {
      notify(getErrorMessage(err));
    }
  };

  const handleStartEditCategory = (cat) => {
    setEditingCatId(cat._id);
    setNewCat({
      name: cat.name || '',
      description: cat.description || '',
      icon: cat.icon || 'Wrench',
      suggestedMinRate: cat.suggestedMinRate ?? 300,
      suggestedMaxRate: cat.suggestedMaxRate ?? 1500,
    });
  };

  const handleToggleCategory = async (cat) => {
    await api.put(`/categories/${cat._id}`, { isActive: !cat.isActive });
    loadAll();
  };

  const handleDeleteCategory = async (id) => {
    await api.delete(`/categories/${id}`);
    notify('Category deleted.');
    loadAll();
  };

  const handleResolveDispute = async (id, status) => {
    const inp = disputeResInput[id] || {};
    try {
      await api.patch(`/admin/disputes/${id}`, {
        status,
        adminRemarks: inp.remarks || '',
        resolutionOutcome: inp.outcome || `Marked ${status} by administrator.`,
      });
      notify(`Dispute updated to ${status}.`);
      loadAll();
    } catch (err) {
      notify(getErrorMessage(err));
    }
  };

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/promos', newPromo);
      setNewPromo({
        ...newPromo,
        code: '',
        title: '',
        description: '',
      });
      notify('Promotional offer created.');
      loadAll();
    } catch (err) {
      notify(getErrorMessage(err));
    }
  };

  const handleTogglePromo = async (p) => {
    await api.patch(`/admin/promos/${p._id}`, { isActive: !p.isActive });
    loadAll();
  };

  const handleDeletePromo = async (id) => {
    await api.delete(`/admin/promos/${id}`);
    notify('Promo code deleted.');
    loadAll();
  };

  const sum = analytics?.summary || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Administrator Command Center
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Verify skilled workers, manage users &amp; categories, monitor bookings, resolve disputes, and publish promos.
          </p>
        </div>
        {toast && (
          <div className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow">
            {toast}
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((t) => {
          const badge =
            t.id === 'verifications' && sum.pendingVerifications > 0
              ? sum.pendingVerifications
              : t.id === 'disputes' && sum.openDisputes > 0
              ? sum.openDisputes
              : null;

          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                tab === t.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
              {badge !== null && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 1. ANALYTICS OVERVIEW */}
      {tab === 'overview' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Users', val: sum.totalUsers, sub: `${sum.customers} cust • ${sum.workers} pros` },
              { label: 'Verified Pros', val: sum.approvedWorkers, sub: `${sum.pendingVerifications} pending` },
              { label: 'Service Requests', val: sum.totalRequests, sub: 'Marketplace demand' },
              { label: 'Total Bookings', val: sum.totalBookings, sub: 'Confirmed & past' },
              { label: 'Paid Revenue', val: `₹${sum.totalRevenue}`, sub: `${sum.totalPaidTransactions} settled` },
              { label: 'Open Disputes', val: sum.openDisputes, sub: 'Needs review' },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">{k.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{k.val}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{k.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6">
              <h3 className="text-base font-extrabold text-slate-900 mb-4">
                Category Demand (MongoDB Aggregation)
              </h3>
              <div className="space-y-3">
                {(analytics.topCategories || []).map((c) => (
                  <div key={c.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">{c.name}</span>
                      <span className="text-slate-500">
                        {c.requestCount} requests • Avg Max Budget ₹{c.avgMaxBudget || 0}
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-600 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(12, c.requestCount * 22))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6">
              <h3 className="text-base font-extrabold text-slate-900 mb-4">
                Top-Rated Verified Workers
              </h3>
              <div className="space-y-3">
                {(analytics.topWorkers || []).map((w) => (
                  <div
                    key={w._id}
                    className="flex items-center justify-between text-xs bg-slate-50 border border-slate-100 rounded-xl p-3"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{w.user?.name}</p>
                      <p className="text-slate-500">
                        {w.specialization} • {w.location?.city}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-amber-600">{w.ratingAvg}★</p>
                      <p className="text-slate-500">{w.completedJobs} jobs</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. VERIFICATION QUEUE */}
      {tab === 'verifications' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'pending', 'approved', 'rejected', 'unverified'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setVerifFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize ${
                  verifFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          {verifications
            .filter((vp) => verifFilter === 'all' || vp.verificationStatus === verifFilter)
            .map((vp) => (
            <div
              key={vp._id}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900">{vp.user?.name}</h3>
                    <StatusBadge status={vp.verificationStatus} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {vp.specialization} • {vp.user?.email} • {vp.location?.city}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-600">
                  {vp.experienceYears} yrs exp • {(vp.skills || []).slice(0, 3).join(', ')}
                </span>
              </div>

              {vp.verificationDocs?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {vp.verificationDocs.map((doc, idx) => (
                    <div
                      key={doc._id || idx}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-3"
                    >
                      <div>
                        <strong className="text-slate-800">{doc.docTitle || doc.docType}</strong>
                        <p className="text-slate-500">ID: {doc.docNumber}</p>
                      </div>
                      {doc.fileUrl && (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand-600 font-bold hover:underline"
                        >
                          Open File
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  value={verifNotes[vp._id] || ''}
                  onChange={(e) => setVerifNotes((p) => ({ ...p, [vp._id]: e.target.value }))}
                  placeholder="Administrator verification remarks..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleVerificationDecision(vp._id, 'approved')}
                  className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Check className="w-4 h-4" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleVerificationDecision(vp._id, 'rejected')}
                  className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. USER MANAGEMENT */}
      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name, email, or city..."
              className="flex-1 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none"
            />
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none"
            >
              <option value="all">All Roles</option>
              <option value="customer">Customers</option>
              <option value="worker">Workers</option>
              <option value="admin">Admins</option>
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">User</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">City</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter((u) => {
                      const roleOk = userRoleFilter === 'all' || u.role === userRoleFilter;
                      const q = userSearch.trim().toLowerCase();
                      const qOk =
                        !q ||
                        u.name?.toLowerCase().includes(q) ||
                        u.email?.toLowerCase().includes(q) ||
                        u.location?.city?.toLowerCase().includes(q);
                      return roleOk && qOk;
                    })
                    .map((u) => (
                      <tr key={u._id}>
                        <td className="px-5 py-3">
                          <p className="font-bold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-5 py-3 capitalize font-semibold text-xs">{u.role}</td>
                        <td className="px-5 py-3 text-xs text-slate-600">{u.location?.city || '—'}</td>
                        <td className="px-5 py-3">
                          <StatusBadge status={u.isActive ? 'available' : 'rejected'} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleToggleUser(u)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                                u.isActive
                                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {u.isActive ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. CATEGORIES MANAGEMENT */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateCategory}
            className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 h-fit"
          >
            <h3 className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-brand-600" />{' '}
              {editingCatId ? 'Edit Service Category' : 'Add Service Category'}
            </h3>
            <input
              type="text"
              required
              value={newCat.name}
              onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
              placeholder="Category Name *"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
            <textarea
              rows={2}
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              placeholder="Short description..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={newCat.suggestedMinRate}
                onChange={(e) => setNewCat({ ...newCat, suggestedMinRate: e.target.value })}
                placeholder="Min ₹"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
              />
              <input
                type="number"
                value={newCat.suggestedMaxRate}
                onChange={(e) => setNewCat({ ...newCat, suggestedMaxRate: e.target.value })}
                placeholder="Max ₹"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
              >
                {editingCatId ? 'Update Category' : 'Create Category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setNewCat({
                      name: '',
                      description: '',
                      icon: 'Wrench',
                      suggestedMinRate: 300,
                      suggestedMaxRate: 1500,
                    });
                  }}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {categories.map((c) => (
              <div
                key={c._id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-900">{c.name}</p>
                    <StatusBadge status={c.isActive ? 'available' : 'offline'} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {c.workerCount || 0} workers • {c.requestCount || 0} requests • ₹
                    {c.suggestedMinRate}–₹{c.suggestedMaxRate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStartEditCategory(c)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleCategory(c)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                  >
                    {c.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c._id)}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                    aria-label="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. JOBS & BOOKINGS MONITOR */}
      {tab === 'jobs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setJobsSubTab('requests')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${
                  jobsSubTab === 'requests'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                Service Requests ({jobsData.requests.length})
              </button>
              <button
                type="button"
                onClick={() => setJobsSubTab('bookings')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${
                  jobsSubTab === 'bookings'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                Confirmed Bookings ({jobsData.bookings.length})
              </button>
            </div>
          </div>

          {jobsSubTab === 'requests'
            ? jobsData.requests.map((r) => (
                <div
                  key={r._id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">{r.requestCode}</span>
                      <StatusBadge status={r.status} />
                      <span className="text-xs font-semibold text-brand-700">
                        {r.category?.name}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 mt-1">{r.title}</p>
                    <p className="text-xs text-slate-500">
                      Customer: {r.customer?.name} • Assigned Worker:{' '}
                      {r.assignedWorker?.name || 'Open'} • {r.location?.city}
                    </p>
                  </div>
                  <Link
                    to={`/requests/${r._id}`}
                    className="text-xs font-bold text-brand-600 hover:underline shrink-0"
                  >
                    Inspect Job →
                  </Link>
                </div>
              ))
            : jobsData.bookings.map((b) => (
                <div
                  key={b._id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">{b.bookingNumber}</span>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                    <p className="font-bold text-slate-900 mt-1">
                      {b.category?.name} • Final Total: ₹{b.finalAmount}
                    </p>
                    <p className="text-xs text-slate-500">
                      Customer: {b.customer?.name} • Worker: {b.worker?.name} • Scheduled:{' '}
                      {new Date(b.scheduledDate).toLocaleDateString()} ({b.scheduledTimeSlot})
                    </p>
                  </div>
                  <Link
                    to={`/requests/${b.serviceRequest}`}
                    className="text-xs font-bold text-brand-600 hover:underline shrink-0"
                  >
                    Inspect Booking →
                  </Link>
                </div>
              ))}
        </div>
      )}

      {/* 6. DISPUTES RESOLUTION */}
      {tab === 'disputes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'open', 'under_review', 'resolved', 'closed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setDisputeFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize ${
                  disputeFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
          {disputes
            .filter((d) => disputeFilter === 'all' || d.status === disputeFilter)
            .map((d) => {
            const inp = disputeResInput[d._id] || {};
            return (
              <div
                key={d._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">{d.disputeCode}</span>
                    <StatusBadge status={d.status} />
                    <span className="text-xs font-bold text-slate-700 capitalize">
                      {d.reason?.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <Link
                    to={`/requests/${d.serviceRequest?._id}`}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    Inspect Booking →
                  </Link>
                </div>

                <p className="text-sm font-bold text-slate-900">
                  {d.serviceRequest?.title} ({d.booking?.bookingNumber})
                </p>
                <p className="text-xs text-slate-600">
                  Raised by <strong>{d.raisedBy?.name}</strong> against{' '}
                  <strong>{d.againstUser?.name}</strong>: {d.description}
                </p>

                {['open', 'under_review'].includes(d.status) ? (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <input
                      type="text"
                      value={inp.outcome || ''}
                      onChange={(e) =>
                        setDisputeResInput((p) => ({
                          ...p,
                          [d._id]: { ...inp, outcome: e.target.value },
                        }))
                      }
                      placeholder="Official resolution outcome (e.g. Partial refund / Rework scheduled)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleResolveDispute(d._id, 'under_review')}
                        className="px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold"
                      >
                        Mark Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveDispute(d._id, 'resolved')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Resolve &amp; Close Dispute
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-emerald-700 font-semibold">
                    Resolution: {d.resolutionOutcome}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 7. PROMOTIONAL OFFERS */}
      {tab === 'promos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreatePromo}
            className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 h-fit"
          >
            <h3 className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-brand-600" /> Create Promo Offer
            </h3>
            <input
              type="text"
              required
              value={newPromo.code}
              onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
              placeholder="CODE (e.g. FESTIVE25) *"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase outline-none"
            />
            <input
              type="text"
              required
              value={newPromo.title}
              onChange={(e) => setNewPromo({ ...newPromo, title: e.target.value })}
              placeholder="Offer Title *"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newPromo.discountType}
                onChange={(e) => setNewPromo({ ...newPromo, discountType: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Flat (₹)</option>
              </select>
              <input
                type="number"
                required
                value={newPromo.discountValue}
                onChange={(e) => setNewPromo({ ...newPromo, discountValue: e.target.value })}
                placeholder="Value"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={newPromo.maxDiscount}
                onChange={(e) => setNewPromo({ ...newPromo, maxDiscount: e.target.value })}
                placeholder="Max Discount ₹"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
              />
              <input
                type="number"
                value={newPromo.minOrderAmount}
                onChange={(e) => setNewPromo({ ...newPromo, minOrderAmount: e.target.value })}
                placeholder="Min Order ₹"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
              />
            </div>
            <input
              type="date"
              required
              value={newPromo.validUntil}
              onChange={(e) => setNewPromo({ ...newPromo, validUntil: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
            >
              Publish Promo Code
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {promos.map((p) => (
              <div
                key={p._id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-brand-50 text-brand-700 font-extrabold text-xs">
                      {p.code}
                    </span>
                    <StatusBadge status={p.isActive ? 'available' : 'offline'} />
                  </div>
                  <p className="font-bold text-slate-900 mt-1">{p.title}</p>
                  <p className="text-xs text-slate-500">
                    {p.discountType === 'percentage'
                      ? `${p.discountValue}% off (up to ₹${p.maxDiscount || '∞'})`
                      : `Flat ₹${p.discountValue} off`}{' '}
                    • Min ₹{p.minOrderAmount} • Used {p.usedCount}/{p.usageLimit}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePromo(p)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                  >
                    {p.isActive ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePromo(p._id)}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                    aria-label="Delete promo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
