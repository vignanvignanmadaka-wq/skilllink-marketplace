import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  Briefcase,
  Phone,
  Mail,
  Clock,
  Navigation,
  Award,
  Globe,
  ArrowLeft,
  CalendarCheck,
} from 'lucide-react';
import api from '../api/axios';
import StarRating from '../components/StarRating';
import StatusBadge from '../components/StatusBadge';

export default function WorkerPublicProfilePage() {
  const { id } = useParams();
  const [worker, setWorker] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [ratingBreakdown, setRatingBreakdown] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/workers/${id}`)
      .then((res) => {
        setWorker(res.data.worker);
        setReviews(res.data.reviews || []);
        setRatingBreakdown(res.data.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
      })
      .catch(() => setWorker(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-64 bg-slate-200 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Worker profile not found</h2>
        <Link to="/workers" className="mt-4 inline-block text-brand-600 font-semibold">
          ← Back to Worker Directory
        </Link>
      </div>
    );
  }

  const u = worker.user || {};
  const loc = worker.location || {};
  const avail = worker.availability || {};
  const contact = worker.contactInfo || {};
  const totalReviews = worker.ratingCount || reviews.length || 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/workers"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Workers
      </Link>

      {/* Header Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
              {u.name?.charAt(0)?.toUpperCase() || 'W'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{u.name}</h1>
                {worker.isVerified ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4" /> Verified Professional
                  </span>
                ) : (
                  <StatusBadge status={worker.verificationStatus} />
                )}
                <StatusBadge status={avail.status || 'available'} />
              </div>
              <p className="text-brand-700 font-semibold mt-1">{worker.specialization}</p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {loc.area ? `${loc.area}, ` : ''}
                  {loc.city} {loc.pincode}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Navigation className="w-4 h-4 text-slate-400" />
                  Serves within {worker.serviceRadiusKm} km
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-slate-400" />
                  {worker.experienceYears} years experience • {worker.completedJobs} completed jobs
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:min-w-[240px]">
            <div className="flex items-center justify-between">
              <StarRating value={worker.ratingAvg || 0} showValue size="md" />
              <span className="text-xs text-slate-500">{totalReviews} reviews</span>
            </div>
            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Hourly Rate</span>
                <strong className="text-slate-900">₹{worker.hourlyRate}/hr</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Inspection / Visit</span>
                <strong className="text-slate-900">₹{worker.visitCharge || 150}</strong>
              </div>
            </div>
            <Link
              to={`/requests/new?worker=${u._id}`}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-sm transition-colors"
            >
              <CalendarCheck className="w-4 h-4" /> Request Service Quote
            </Link>
          </div>
        </div>

        {/* Bio & Skills */}
        <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2">
                About Professional
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {worker.bio || 'Experienced skilled professional available on SkillLink.'}
              </p>
            </div>

            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Skills &amp; Service Categories
              </h2>
              <div className="flex flex-wrap gap-2 mb-3">
                {(worker.categories || []).map((c) => (
                  <span
                    key={c._id}
                    className="px-3 py-1 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold"
                  >
                    {c.name}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {(worker.skills || []).map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {worker.certifications?.length > 0 && (
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Certifications &amp; Licenses
                </h2>
                <ul className="space-y-1.5">
                  {worker.certifications.map((cert) => (
                    <li key={cert} className="flex items-center gap-2 text-sm text-slate-700">
                      <Award className="w-4 h-4 text-amber-500 shrink-0" /> {cert}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Availability & Contact Info */}
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-sm">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-600" /> Availability Schedule
              </h3>
              <p className="text-xs text-slate-600">
                <strong>Hours:</strong> {avail.startTime || '08:00'} – {avail.endTime || '20:00'}
              </p>
              <div className="flex flex-wrap gap-1">
                {(avail.workingDays || []).map((day) => (
                  <span
                    key={day}
                    className="px-2 py-0.5 rounded bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    {day}
                  </span>
                ))}
              </div>
              {avail.emergencyAvailable && (
                <p className="text-xs font-semibold text-emerald-700">
                  ✓ Available for urgent / same-day callouts
                </p>
              )}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-sm">
              <h3 className="font-bold text-slate-900">Contact &amp; Languages</h3>
              {(contact.phone || u.phone) && (
                <p className="flex items-center gap-2 text-xs text-slate-700">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {contact.phone || u.phone}
                </p>
              )}
              {(contact.email || u.email) && (
                <p className="flex items-center gap-2 text-xs text-slate-700">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {contact.email || u.email}
                </p>
              )}
              {worker.languages?.length > 0 && (
                <p className="flex items-center gap-2 text-xs text-slate-700">
                  <Globe className="w-3.5 h-3.5 text-slate-400" /> {worker.languages.join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Ratings & Customer Reviews */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <h2 className="text-xl font-extrabold text-slate-900 mb-6">
          Customer Ratings &amp; Reviews
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
            <p className="text-4xl font-extrabold text-slate-900">
              {Number(worker.ratingAvg || 0).toFixed(1)}
            </p>
            <div className="mt-1">
              <StarRating value={worker.ratingAvg || 0} size="md" />
            </div>
            <p className="text-xs text-slate-500 mt-1">Based on {totalReviews} verified reviews</p>

            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingBreakdown[star] || 0;
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-6 text-slate-600 font-semibold">{star}★</span>
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-slate-500">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No written reviews yet. Book {u.name} to be the first to review!
              </p>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="border border-slate-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-slate-900">
                        {rev.customer?.name || 'Verified Customer'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <StarRating value={rev.rating} showValue />
                  </div>
                  <p className="mt-2.5 text-sm text-slate-700">{rev.comment}</p>
                  {rev.tags?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {rev.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  {rev.workerReply && (
                    <div className="mt-3 pl-3 border-l-2 border-brand-300 text-xs text-slate-600">
                      <strong className="text-slate-800">Worker Reply:</strong> {rev.workerReply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
