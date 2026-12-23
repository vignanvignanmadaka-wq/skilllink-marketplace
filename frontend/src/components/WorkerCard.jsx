import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Briefcase, Clock, Navigation } from 'lucide-react';
import StarRating from './StarRating';
import StatusBadge from './StatusBadge';

export default function WorkerCard({ worker }) {
  const userObj = worker.user || {};
  const location = worker.location || {};
  const avail = worker.availability || {};

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-brand-200 transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white font-bold text-lg flex items-center justify-center shrink-0">
              {userObj.name?.charAt(0)?.toUpperCase() || 'W'}
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-base font-bold text-slate-900">{userObj.name}</h3>
                {worker.isVerified && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold"
                    title="Admin Verified Worker"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-brand-700 mt-0.5 line-clamp-1">
                {worker.specialization}
              </p>
            </div>
          </div>
          <StatusBadge status={avail.status || 'available'} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {location.area ? `${location.area}, ` : ''}
            {location.city}
          </span>
          <span className="inline-flex items-center gap-1">
            <Navigation className="w-3.5 h-3.5 text-slate-400" />
            {worker.serviceRadiusKm || 15} km radius
            {typeof worker.distanceKm === 'number' && (
              <strong className="text-brand-700 ml-1">({worker.distanceKm} km away)</strong>
            )}
          </span>
          <span className="inline-flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            {worker.experienceYears || 0} yrs exp • {worker.completedJobs || 0} jobs
          </span>
        </div>

        <p className="mt-3 text-sm text-slate-600 line-clamp-2">{worker.bio}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(worker.skills || []).slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
            >
              {skill}
            </span>
          ))}
          {(worker.skills || []).length > 4 && (
            <span className="px-2 py-0.5 rounded-lg bg-slate-50 text-slate-500 text-xs">
              +{worker.skills.length - 4} more
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <StarRating value={worker.ratingAvg || 0} showValue />
            <span className="text-xs text-slate-400">({worker.ratingCount || 0})</span>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <Clock className="w-3 h-3" /> ₹{worker.hourlyRate}/hr • Visit ₹{worker.visitCharge || 150}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/workers/${worker._id}`}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Profile
          </Link>
          <Link
            to={`/requests/new?worker=${userObj._id}`}
            className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 shadow-sm transition-colors"
          >
            Request
          </Link>
        </div>
      </div>
    </div>
  );
}
