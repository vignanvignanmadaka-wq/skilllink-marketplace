import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  ShieldCheck,
  MessageSquare,
  CreditCard,
  Star,
  ArrowRight,
  Zap,
  Droplets,
  Hammer,
  Wind,
  Paintbrush,
  Sparkles,
  Cpu,
  Layers,
  Wrench,
  Tag,
} from 'lucide-react';
import api from '../api/axios';
import WorkerCard from '../components/WorkerCard';
import { useAuth } from '../context/AuthContext';

const ICON_MAP = {
  Zap,
  Droplets,
  Hammer,
  Wind,
  Paintbrush,
  Sparkles,
  Cpu,
  Layers,
  Wrench,
};

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [city, setCity] = useState('');
  const [categories, setCategories] = useState([]);
  const [topWorkers, setTopWorkers] = useState([]);
  const [promos, setPromos] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/workers?verifiedOnly=true&sort=rating'),
      api.get('/promos/active'),
    ])
      .then(([catRes, workRes, promoRes]) => {
        setCategories(catRes.data.categories || []);
        setTopWorkers((workRes.data.workers || []).slice(0, 6));
        setPromos(promoRes.data.promos || []);
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (city.trim()) params.set('city', city.trim());
    navigate(`/workers?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-brand-900 to-indigo-950 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-brand-200 mb-5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Admin-Verified Skilled Workforce Marketplace
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Hire Trusted Skilled Professionals, Negotiate Transparently.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              SkillLink connects you with verified electricians, plumbers, carpenters, AC technicians, and home specialists near your location. Compare quotations, negotiate service charges, schedule work, and pay securely via Razorpay or Cash.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 bg-white rounded-2xl p-2 shadow-2xl flex flex-col sm:flex-row gap-2"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 py-2">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Search skill or trade (e.g. Electrician, AC Repair, Plumbing)..."
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <div className="sm:w-52 flex items-center gap-2.5 px-3 py-2 border-t sm:border-t-0 sm:border-l border-slate-200">
                <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (e.g. Hyderabad)"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition-colors shrink-0"
              >
                Search Workers
              </button>
            </form>

            {/* CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={user?.role === 'customer' ? '/requests/new' : '/register?role=customer'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm transition-colors"
              >
                Post a Service Request <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={user?.role === 'worker' ? '/worker/dashboard' : '/register?role=worker'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors"
              >
                Register as Skilled Worker
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Active Promos Strip */}
      {promos.length > 0 && (
        <section className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-amber-900 font-semibold">
              <Tag className="w-4 h-4 text-amber-600" />
              Active Marketplace Offers:
            </div>
            <div className="flex flex-wrap gap-3">
              {promos.map((p) => (
                <span
                  key={p._id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-amber-300 text-amber-900 font-medium text-xs"
                >
                  <strong className="text-brand-700">{p.code}</strong> — {p.title}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Service Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Explore Service Categories</h2>
            <p className="text-sm text-slate-500 mt-1">
              Discover verified technicians across essential household and technical domains.
            </p>
          </div>
          <Link
            to="/workers"
            className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
          >
            All Workers <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Wrench;
            return (
              <Link
                key={cat._id}
                to={`/workers?category=${cat._id}`}
                className="group bg-white border border-slate-200 rounded-2xl p-5 hover:border-brand-300 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                    {cat.verifiedWorkerCount || 0} verified
                  </span>
                </div>
                <h3 className="mt-4 font-bold text-slate-900 group-hover:text-brand-700 transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">{cat.description}</p>
                <p className="mt-3 text-xs font-semibold text-slate-700">
                  Typical rate: ₹{cat.suggestedMinRate} – ₹{cat.suggestedMaxRate}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Verified Workers */}
      <section className="bg-slate-100/70 border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Top-Rated Verified Professionals
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Identity and license verified by SkillLink administrators.
              </p>
            </div>
            <Link
              to="/workers?verifiedOnly=true"
              className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              View Directory <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {topWorkers.map((w) => (
              <WorkerCard key={w._id} worker={w} />
            ))}
          </div>
        </div>
      </section>

      {/* How SkillLink Solves Traditional Challenges */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl font-extrabold text-slate-900">
            End-to-End Service Transparency
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Every step from discovering nearby specialists to invoicing and dispute mediation lives in one unified platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: '1. Verified Discovery',
              desc: 'Filter workers by exact skill, category, city, service radius, experience, availability, and verified reviews.',
            },
            {
              icon: MessageSquare,
              title: '2. Quotes & Negotiation',
              desc: 'Receive competitive worker quotations and counter-offer transparently with full negotiation history.',
            },
            {
              icon: CreditCard,
              title: '3. Razorpay & Cash + Invoices',
              desc: 'Apply promo discounts, pay online via Razorpay or Cash on Service, and download itemized invoices.',
            },
            {
              icon: Star,
              title: '4. Reviews & Dispute Protection',
              desc: 'Rate completed work and rely on administrator-backed dispute resolution if issues arise.',
            },
          ].map((item) => (
            <div key={item.title} className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                <item.icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
