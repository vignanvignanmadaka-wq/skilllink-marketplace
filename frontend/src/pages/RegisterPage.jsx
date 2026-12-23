import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { UserCheck, Wrench, CheckCircle2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const { role: routeRole } = useParams();
  const initialRole =
    routeRole === 'worker' || searchParams.get('role') === 'worker' ? 'worker' : 'customer';

  const { registerCustomer, registerWorker } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    city: 'Hyderabad',
    area: '',
    address: '',
    pincode: '',
    // Worker fields
    specialization: '',
    bio: '',
    selectedCategories: [],
    skills: '',
    experienceYears: 2,
    hourlyRate: 400,
    visitCharge: 150,
    serviceRadiusKm: 15,
  });

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const updateField = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const toggleCategory = (catId) => {
    setForm((f) => {
      const exists = f.selectedCategories.includes(catId);
      return {
        ...f,
        selectedCategories: exists
          ? f.selectedCategories.filter((id) => id !== catId)
          : [...f.selectedCategories, catId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (role === 'customer') {
        await registerCustomer({
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
          location: {
            city: form.city,
            area: form.area,
            address: form.address,
            pincode: form.pincode,
          },
        });
        navigate('/customer/dashboard', { replace: true });
      } else {
        await registerWorker({
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
          specialization: form.specialization,
          bio: form.bio,
          categories: form.selectedCategories,
          skills: form.skills,
          experienceYears: Number(form.experienceYears),
          hourlyRate: Number(form.hourlyRate),
          visitCharge: Number(form.visitCharge),
          serviceRadiusKm: Number(form.serviceRadiusKm),
          location: {
            city: form.city,
            area: form.area,
            address: form.address,
            pincode: form.pincode,
          },
        });
        navigate('/worker/profile', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900">Create Your SkillLink Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Dedicated registration for Customers and Skilled Service Professionals
          </p>
        </div>

        {/* Separate Facility Tabs */}
        <div className="grid grid-cols-2 gap-3 mb-7">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              role === 'customer'
                ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-500/20'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <UserCheck className={`w-5 h-5 ${role === 'customer' ? 'text-brand-600' : 'text-slate-400'}`} />
              {role === 'customer' && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
            </div>
            <p className="mt-2 font-bold text-sm text-slate-900">Customer Registration</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Find workers, post service requests &amp; book jobs
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole('worker')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              role === 'worker'
                ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-500/20'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <Wrench className={`w-5 h-5 ${role === 'worker' ? 'text-brand-600' : 'text-slate-400'}`} />
              {role === 'worker' && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
            </div>
            <p className="mt-2 font-bold text-sm text-slate-900">Skilled Worker Registration</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Create pro profile, upload verification &amp; quote jobs
            </p>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. Rajesh Verma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password (min 6 chars) *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="Create a secure password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Hyderabad"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Area / Locality</label>
              <input
                type="text"
                value={form.area}
                onChange={(e) => updateField('area', e.target.value)}
                placeholder="Madhapur"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pincode</label>
              <input
                type="text"
                value={form.pincode}
                onChange={(e) => updateField('pincode', e.target.value)}
                placeholder="500081"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Street Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="House / Flat / Shop No., Street"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          {/* Worker Specific Profile Fields */}
          {role === 'worker' && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900">
                Professional Worker Details
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Specialization / Professional Headline *
                </label>
                <input
                  type="text"
                  required
                  value={form.specialization}
                  onChange={(e) => updateField('specialization', e.target.value)}
                  placeholder="e.g. Certified Master Electrician & Inverter Specialist"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Service Categories
                </label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const selected = form.selectedCategories.includes(c._id);
                    return (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => toggleCategory(c._id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          selected
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.skills}
                  onChange={(e) => updateField('skills', e.target.value)}
                  placeholder="Wiring, MCB Repair, Inverter Setup, Earthing"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Exp (Years)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.experienceYears}
                    onChange={(e) => updateField('experienceYears', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hourly (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.hourlyRate}
                    onChange={(e) => updateField('hourlyRate', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Visit Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.visitCharge}
                    onChange={(e) => updateField('visitCharge', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Radius (km)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.serviceRadiusKm}
                    onChange={(e) => updateField('serviceRadiusKm', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Professional Bio
                </label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                  placeholder="Describe your work experience, tools, and specialties..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors"
          >
            {loading
              ? 'Creating Account...'
              : role === 'worker'
              ? 'Register Worker & Upload Verification'
              : 'Create Customer Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
