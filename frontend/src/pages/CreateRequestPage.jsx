import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, Calendar, MapPin, DollarSign, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function CreateRequestPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetWorkerId = searchParams.get('worker') || '';

  const [categories, setCategories] = useState([]);
  const [targetWorker, setTargetWorker] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    requiredSkills: '',
    address: user?.location?.address || '',
    area: user?.location?.area || '',
    city: user?.location?.city || 'Hyderabad',
    pincode: user?.location?.pincode || '',
    preferredDate: tomorrow,
    preferredTimeSlot: 'Morning (9 AM - 12 PM)',
    budgetMin: 500,
    budgetMax: 2000,
    urgency: 'standard',
    additionalRequirements: '',
    verifiedOnly: true,
  });

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => {
        const cats = res.data.categories || [];
        setCategories(cats);
        if (cats.length > 0) {
          setForm((f) => ({ ...f, category: f.category || cats[0]._id }));
        }
      })
      .catch(() => {});

    if (targetWorkerId) {
      api
        .get(`/workers/${targetWorkerId}`)
        .then((res) => {
          const wp = res.data.worker;
          setTargetWorker(wp);
          if (wp?.categories?.length > 0) {
            setForm((f) => ({ ...f, category: wp.categories[0]._id }));
          }
        })
        .catch(() => {});
    }
  }, [targetWorkerId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/requests', {
        title: form.title,
        description: form.description,
        category: form.category,
        requiredSkills: form.requiredSkills,
        location: {
          address: form.address,
          area: form.area,
          city: form.city,
          pincode: form.pincode,
        },
        preferredDate: form.preferredDate,
        preferredTimeSlot: form.preferredTimeSlot,
        budget: {
          min: Number(form.budgetMin) || 0,
          max: Number(form.budgetMax),
        },
        urgency: form.urgency,
        additionalRequirements: form.additionalRequirements,
        targetWorker: targetWorkerId || null,
        verifiedOnly: form.verifiedOnly,
      });
      navigate(`/requests/${data.request._id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create service request.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Submit a Service Request</h1>
        <p className="text-sm text-slate-500 mt-1">
          Describe your requirement, schedule, location, and budget to receive competitive quotations.
        </p>

        {targetWorker && (
          <div className="mt-4 p-4 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                Direct Request To
              </p>
              <p className="font-bold text-slate-900">
                {targetWorker.user?.name} — {targetWorker.specialization}
              </p>
            </div>
            <span className="text-xs font-semibold text-brand-700">
              ₹{targetWorker.hourlyRate}/hr
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Service Category *
              </label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-brand-500"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Urgency</label>
              <select
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="standard">Standard</option>
                <option value="urgent">Urgent (Same / Next Day)</option>
                <option value="flexible">Flexible Schedule</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Job Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Repair Living Room MCB Box & Install Ceiling Fan"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detailed Job Description *
            </label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explain the issue, equipment model, floor/access info, and exact work needed..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={form.requiredSkills}
              onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
              placeholder="e.g. MCB Panel Upgrade, House Wiring"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-brand-600" /> Service Location
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Complete Street Address / Flat No. *"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="Area / Locality"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
                />
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="City *"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
                />
                <input
                  type="text"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  placeholder="Pincode"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-brand-600" /> Preferred Date *
              </label>
              <input
                type="date"
                required
                value={form.preferredDate}
                onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Preferred Time Slot
              </label>
              <select
                value={form.preferredTimeSlot}
                onChange={(e) => setForm({ ...form, preferredTimeSlot: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none"
              >
                <option>Morning (9 AM - 12 PM)</option>
                <option>Afternoon (12 PM - 4 PM)</option>
                <option>Evening (4 PM - 7 PM)</option>
                <option>Flexible All Day</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-brand-600" /> Min Budget (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.budgetMin}
                onChange={(e) => setForm({ ...form, budgetMin: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Max Budget (₹) *
              </label>
              <input
                type="number"
                required
                min={50}
                value={form.budgetMax}
                onChange={(e) => setForm({ ...form, budgetMax: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Additional Requirements / Tools Needed
            </label>
            <input
              type="text"
              value={form.additionalRequirements}
              onChange={(e) => setForm({ ...form, additionalRequirements: e.target.value })}
              placeholder="e.g. Bring ladder, insulated gloves, or branded replacement spares"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 cursor-pointer">
            <input
              type="checkbox"
              checked={form.verifiedOnly}
              onChange={(e) => setForm({ ...form, verifiedOnly: e.target.checked })}
              className="rounded text-emerald-600"
            />
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            Require Admin-Verified Workers only to submit quotations on this job
          </label>

          {error && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Submitting Request...' : 'Publish Service Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
