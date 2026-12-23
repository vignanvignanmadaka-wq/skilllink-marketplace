import { Link } from 'react-router-dom';
import { Wrench, ShieldCheck, CreditCard, MessageSquare } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white mb-3">
              <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
                <Wrench className="w-4 h-4" />
              </div>
              <span className="text-lg font-extrabold">SkillLink</span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Connecting customers with verified, experienced skilled professionals through transparent quotations, live price negotiation, protected bookings, and verified reviews.
            </p>
            <div className="flex flex-wrap gap-4 mt-5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Admin-Verified Workers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-brand-400" /> Razorpay & Cash Support
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-amber-400" /> Direct Negotiation
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Marketplace
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/workers" className="hover:text-white transition-colors">
                  Browse Skilled Workers
                </Link>
              </li>
              <li>
                <Link to="/requests/new" className="hover:text-white transition-colors">
                  Post a Service Request
                </Link>
              </li>
              <li>
                <Link to="/register?role=worker" className="hover:text-white transition-colors">
                  Register as a Worker
                </Link>
              </li>
              <li>
                <Link to="/register?role=customer" className="hover:text-white transition-colors">
                  Register as a Customer
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Support & Trust
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/bookings" className="hover:text-white transition-colors">
                  Booking History & Invoices
                </Link>
              </li>
              <li>
                <Link to="/disputes" className="hover:text-white transition-colors">
                  Dispute Resolution Center
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Account Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} SkillLink Marketplace. Built on the MERN Stack.</p>
          <p>MongoDB • Express.js • React.js • Node.js • Razorpay • Nodemailer</p>
        </div>
      </div>
    </footer>
  );
}
