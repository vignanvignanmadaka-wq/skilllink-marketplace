import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { Lock, Mail, UserCheck, Wrench, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/axios';

const DEMO_ACCOUNTS = [
  { role: 'customer', shortLabel: 'Customer', email: 'customer@skilllink.com', password: 'Password123!' },
  { role: 'worker', shortLabel: 'Worker', email: 'worker@skilllink.com', password: 'Password123!' },
  { role: 'admin', shortLabel: 'Admin', email: 'admin@skilllink.com', password: 'Password123!' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { role: routeRole } = useParams();

  const initialRole = ['customer', 'worker', 'admin'].includes(routeRole) ? routeRole : 'customer';
  const [roleTab, setRoleTab] = useState(initialRole);

  useEffect(() => {
    if (['customer', 'worker', 'admin'].includes(routeRole)) {
      setRoleTab(routeRole);
    }
  }, [routeRole]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectAfterLogin = (role) => {
    const from = location.state?.from?.pathname;
    if (from) return navigate(from, { replace: true });
    if (role === 'admin') return navigate('/admin', { replace: true });
    if (role === 'worker') return navigate('/worker/dashboard', { replace: true });
    return navigate('/customer/dashboard', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login({ email, password, expectedRole: roleTab });
      redirectAfterLogin(data.user.role);
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (acc) => {
    setRoleTab(acc.role);
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl shadow-sm p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900">Sign In to SkillLink</h1>
          <p className="text-sm text-slate-500 mt-1">
            Select your portal to access your workspace
          </p>
        </div>

        {/* Role Portal Selector */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-2xl mb-6">
          {[
            { id: 'customer', label: 'Customer', icon: UserCheck },
            { id: 'worker', label: 'Worker', icon: Wrench },
            { id: 'admin', label: 'Admin', icon: ShieldAlert },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setRoleTab(tab.id);
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
                roleTab === tab.id
                  ? 'bg-white text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              />
            </div>
          </div>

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
            {loading ? 'Signing In...' : `Sign In as ${roleTab.charAt(0).toUpperCase() + roleTab.slice(1)}`}
          </button>
        </form>

        {/* Quick Demo Fill */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 text-center">
            Quick Demo Credentials (Password123!)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => fillDemo(acc)}
                className="px-2 py-2 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50 text-[11px] font-semibold text-slate-700 transition-colors"
              >
                {acc.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-bold text-brand-600 hover:text-brand-700">
            Create Customer or Worker Account
          </Link>
        </p>
      </div>
    </div>
  );
}
