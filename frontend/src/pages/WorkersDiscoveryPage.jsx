import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, MapPin, SlidersHorizontal, Navigation, Users, RotateCcw } from 'lucide-react';
import api from '../api/axios';
import WorkerCard from '../components/WorkerCard';
import EmptyState from '../components/EmptyState';

const CITY_PRESETS = {
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
};

export default function WorkersDiscoveryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || '',
    skill: searchParams.get('skill') || '',
    minExp: searchParams.get('minExp') || '',
    minRating: searchParams.get('minRating') || '',
    availability: searchParams.get('availability') || 'all',
    verifiedOnly: searchParams.get('verifiedOnly') === 'true',
    maxRate: searchParams.get('maxRate') || '',
    sort: searchParams.get('sort') || 'rating',
    useGeoRadius: false,
    lat: '',
    lng: '',
    radiusKm: '25',
  });

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set('q', filters.q);
      if (filters.category) params.set('category', filters.category);
      if (filters.city) params.set('city', filters.city);
      if (filters.skill) params.set('skill', filters.skill);
      if (filters.minExp) params.set('minExp', filters.minExp);
      if (filters.minRating) params.set('minRating', filters.minRating);
      if (filters.availability !== 'all') params.set('availability', filters.availability);
      if (filters.verifiedOnly) params.set('verifiedOnly', 'true');
      if (filters.maxRate) params.set('maxRate', filters.maxRate);
      if (filters.sort) params.set('sort', filters.sort);
      if (filters.useGeoRadius && filters.lat && filters.lng) {
        params.set('lat', filters.lat);
        params.set('lng', filters.lng);
        params.set('radiusKm', filters.radiusKm);
        params.set('withinWorkerRadius', 'true');
      }

      const { data } = await api.get(`/workers?${params.toString()}`);
      setWorkers(data.workers || []);
    } catch {
      setWorkers([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  const handleUseLocation = (presetCity) => {
    if (presetCity && CITY_PRESETS[presetCity]) {
      const c = CITY_PRESETS[presetCity];
      setFilters((f) => ({
        ...f,
        city: presetCity,
        useGeoRadius: true,
        lat: String(c.lat),
        lng: String(c.lng),
        sort: 'distance',
      }));
      return;
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setFilters((f) => ({
            ...f,
            useGeoRadius: true,
            lat: String(pos.coords.latitude),
            lng: String(pos.coords.longitude),
            sort: 'distance',
          }));
        },
        () => {
          const c = CITY_PRESETS.Hyderabad;
          setFilters((f) => ({
            ...f,
            city: 'Hyderabad',
            useGeoRadius: true,
            lat: String(c.lat),
            lng: String(c.lng),
          }));
        }
      );
    }
  };

  const resetFilters = () => {
    setSearchParams({});
    setFilters({
      q: '',
      category: '',
      city: '',
      skill: '',
      minExp: '',
      minRating: '',
      availability: 'all',
      verifiedOnly: false,
      maxRate: '',
      sort: 'rating',
      useGeoRadius: false,
      lat: '',
      lng: '',
      radiusKm: '25',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Discover Skilled Professionals
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Filter by skill, service category, location radius, experience, availability, and verified ratings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleUseLocation('Hyderabad')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Navigation className="w-3.5 h-3.5 text-brand-600" /> Near Hyderabad
          </button>
          <button
            type="button"
            onClick={() => handleUseLocation('Bengaluru')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Navigation className="w-3.5 h-3.5 text-brand-600" /> Near Bengaluru
          </button>
          <button
            type="button"
            onClick={() => handleUseLocation()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold hover:bg-brand-100"
          >
            <MapPin className="w-3.5 h-3.5" /> Use GPS Location
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm mb-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="Search skills, name, trade..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">All Service Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={filters.city}
              onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
              placeholder="City or area (e.g. Madhapur)"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <select
            value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="rating">Sort: Verified &amp; Top Rated</option>
            <option value="experience">Sort: Most Experienced</option>
            <option value="completed">Sort: Most Jobs Completed</option>
            <option value="rate_asc">Sort: Hourly Rate Low → High</option>
            <option value="rate_desc">Sort: Hourly Rate High → Low</option>
            {filters.useGeoRadius && <option value="distance">Sort: Nearest First</option>}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-slate-600">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
          </span>

          <select
            value={filters.availability}
            onChange={(e) => setFilters((f) => ({ ...f, availability: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
          >
            <option value="all">Availability: Any</option>
            <option value="available">Available Now</option>
            <option value="busy">Currently Busy</option>
          </select>

          <select
            value={filters.minRating}
            onChange={(e) => setFilters((f) => ({ ...f, minRating: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
          >
            <option value="">Rating: Any</option>
            <option value="4.5">4.5★ &amp; up</option>
            <option value="4">4.0★ &amp; up</option>
            <option value="3">3.0★ &amp; up</option>
          </select>

          <select
            value={filters.minExp}
            onChange={(e) => setFilters((f) => ({ ...f, minExp: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
          >
            <option value="">Experience: Any</option>
            <option value="2">2+ Years</option>
            <option value="5">5+ Years</option>
            <option value="10">10+ Years</option>
          </select>

          <input
            type="number"
            value={filters.maxRate}
            onChange={(e) => setFilters((f) => ({ ...f, maxRate: e.target.value }))}
            placeholder="Max ₹/hr"
            className="w-28 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
          />

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={filters.verifiedOnly}
              onChange={(e) => setFilters((f) => ({ ...f, verifiedOnly: e.target.checked }))}
              className="rounded text-brand-600"
            />
            Verified Only
          </label>

          {filters.useGeoRadius && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 font-semibold border border-brand-200">
              Radius ≤ {filters.radiusKm} km active
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, useGeoRadius: false, lat: '', lng: '' }))}
                className="ml-1 text-brand-900 hover:underline"
              >
                ×
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold text-slate-600">
          {loading ? 'Searching workers...' : `${workers.length} skilled professionals found`}
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : workers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching professionals found"
          description="Try clearing a filter or searching across nearby cities."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
            >
              Reset All Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {workers.map((w) => (
            <WorkerCard key={w._id} worker={w} />
          ))}
        </div>
      )}
    </div>
  );
}
