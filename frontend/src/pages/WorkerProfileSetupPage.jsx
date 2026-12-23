import { useEffect, useState } from 'react';
import { ShieldCheck, Upload, Save, FileCheck2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function WorkerProfileSetupPage() {
  const { setWorkerProfile } = useAuth();
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  // Verification upload state
  const [docType, setDocType] = useState('national_id');
  const [docTitle, setDocTitle] = useState('Aadhaar / Govt Photo ID');
  const [docNumber, setDocNumber] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docMsg, setDocMsg] = useState('');
  const [docError, setDocError] = useState('');

  const [form, setForm] = useState({
    specialization: '',
    bio: '',
    categories: [],
    skills: '',
    experienceYears: 0,
    hourlyRate: 400,
    visitCharge: 150,
    city: '',
    area: '',
    address: '',
    pincode: '',
    serviceRadiusKm: 15,
    phone: '',
    whatsapp: '',
    email: '',
    availStatus: 'available',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    startTime: '08:00',
    endTime: '20:00',
    emergencyAvailable: false,
    certifications: '',
    languages: '',
  });

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/workers/me/profile')])
      .then(([catRes, profRes]) => {
        setCategories(catRes.data.categories || []);
        const p = profRes.data.workerProfile;
        setProfile(p);
        setForm({
          specialization: p.specialization || '',
          bio: p.bio || '',
          categories: (p.categories || []).map((c) => c._id || c),
          skills: (p.skills || []).join(', '),
          experienceYears: p.experienceYears || 0,
          hourlyRate: p.hourlyRate || 400,
          visitCharge: p.visitCharge || 150,
          city: p.location?.city || '',
          area: p.location?.area || '',
          address: p.location?.address || '',
          pincode: p.location?.pincode || '',
          serviceRadiusKm: p.serviceRadiusKm || 15,
          phone: p.contactInfo?.phone || p.user?.phone || '',
          whatsapp: p.contactInfo?.whatsapp || '',
          email: p.contactInfo?.email || p.user?.email || '',
          availStatus: p.availability?.status || 'available',
          workingDays: p.availability?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          startTime: p.availability?.startTime || '08:00',
          endTime: p.availability?.endTime || '20:00',
          emergencyAvailable: Boolean(p.availability?.emergencyAvailable),
          certifications: (p.certifications || []).join(', '),
          languages: (p.languages || []).join(', '),
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleItem = (key, val) => {
    setForm((f) => {
      const exists = f[key].includes(val);
      return {
        ...f,
        [key]: exists ? f[key].filter((x) => x !== val) : [...f[key], val],
      };
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg('');
    try {
      const { data } = await api.put('/workers/me/profile', {
        specialization: form.specialization,
        bio: form.bio,
        categories: form.categories,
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
        contactInfo: {
          phone: form.phone,
          whatsapp: form.whatsapp,
          email: form.email,
        },
        availability: {
          status: form.availStatus,
          workingDays: form.workingDays,
          startTime: form.startTime,
          endTime: form.endTime,
          emergencyAvailable: form.emergencyAvailable,
        },
        certifications: form.certifications,
        languages: form.languages,
      });
      setProfile(data.workerProfile);
      setWorkerProfile(data.workerProfile);
      setSaveMsg('Professional profile updated successfully!');
    } catch (err) {
      setSaveMsg(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    setUploadingDoc(true);
    setDocError('');
    setDocMsg('');
    try {
      const fd = new FormData();
      fd.append('docType', docType);
      fd.append('docTitle', docTitle);
      fd.append('docNumber', docNumber);
      if (docFile) fd.append('document', docFile);

      const { data } = await api.post('/workers/me/verification', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile(data.workerProfile);
      setWorkerProfile(data.workerProfile);
      setDocNumber('');
      setDocFile(null);
      setDocMsg(data.message);
    } catch (err) {
      setDocError(getErrorMessage(err, 'Document upload failed.'));
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-96 bg-slate-200 rounded-3xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Worker Profile &amp; Verification
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Keep your skills, service radius, and verification documents up to date.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Verification Status:</span>
          <StatusBadge status={profile?.verificationStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5"
        >
          <h2 className="text-lg font-extrabold text-slate-900">Professional Information</h2>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Specialization *</label>
            <input
              type="text"
              required
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Service Categories
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => toggleItem('categories', c._id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    form.categories.includes(c._id)
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Skills (comma-separated)
            </label>
            <input
              type="text"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Bio</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Exp (Years)</label>
              <input
                type="number"
                min={0}
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hourly (₹)</label>
              <input
                type="number"
                min={0}
                value={form.hourlyRate}
                onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Visit Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={form.visitCharge}
                onChange={(e) => setForm({ ...form, visitCharge: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Radius (km)</label>
              <input
                type="number"
                min={1}
                max={150}
                value={form.serviceRadiusKm}
                onChange={(e) => setForm({ ...form, serviceRadiusKm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Area</label>
              <input
                type="text"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pincode</label>
              <input
                type="text"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Availability</label>
              <select
                value={form.availStatus}
                onChange={(e) => setForm({ ...form, availStatus: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
              >
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Working Days</label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleItem('workingDays', day)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                    form.workingDays.includes(day)
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">End Time</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.emergencyAvailable}
                onChange={(e) => setForm({ ...form, emergencyAvailable: e.target.checked })}
                className="rounded text-brand-600"
              />
              Emergency / Same-Day Callouts
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Certifications (comma-separated)
              </label>
              <input
                type="text"
                value={form.certifications}
                onChange={(e) => setForm({ ...form, certifications: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Languages (comma-separated)
              </label>
              <input
                type="text"
                value={form.languages}
                onChange={(e) => setForm({ ...form, languages: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
          </div>

          {saveMsg && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
              {saveMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>

        {/* Verification Document Upload */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5 h-fit">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Worker Verification</h2>
              <p className="text-xs text-slate-500">Admin approval required for verified jobs</p>
            </div>
          </div>

          {profile?.verificationNotes && (
            <div className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700">
              <strong>Admin Remarks:</strong> {profile.verificationNotes}
            </div>
          )}

          <form onSubmit={handleUploadDoc} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Document Type</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
              >
                <option value="national_id">Government Photo ID (Aadhaar / PAN)</option>
                <option value="trade_license">Trade / Electrical / Contractor License</option>
                <option value="skill_certificate">Vocational / OEM Skill Certificate</option>
                <option value="address_proof">Address / Workshop Proof</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Document Title</label>
              <input
                type="text"
                required
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Document ID / License Number *
              </label>
              <input
                type="text"
                required
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="e.g. EL-TS-90210"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Upload Document (PDF / JPG / PNG)
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold"
              />
            </div>

            {docError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {docError}
              </p>
            )}
            {docMsg && (
              <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                {docMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={uploadingDoc}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {uploadingDoc ? 'Uploading...' : 'Submit for Verification'}
            </button>
          </form>

          {profile?.verificationDocs?.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Submitted Documents
              </p>
              {profile.verificationDocs.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-brand-600 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">{doc.docTitle || doc.docType}</p>
                      <p className="text-slate-500">#{doc.docNumber}</p>
                    </div>
                  </div>
                  {doc.fileUrl && (
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-600 font-semibold hover:underline"
                    >
                      View
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
