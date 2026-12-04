import React, { useState } from 'react';
import { TrendingUp, CheckCircle2, Eye, EyeOff, ArrowRight } from 'lucide-react';

export default function SignInScreen({ onSignIn }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Budget & Policy Analyst');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSignIn({
      name: name.trim() || 'User',
      email: email.trim(),
      role: role || 'Policy Analyst',
      signedInAt: new Date().toISOString()
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-10 md:py-14">
      {/* CENTERED SIGN-IN CARD */}
      <div className="w-full max-w-lg bg-white rounded-[32px] border border-slate-200 shadow-2xl p-8 md:p-10">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="inline-flex items-center gap-3 mb-5">
            <div className="bg-slate-900 p-2.5 rounded-xl shadow-md">
              <TrendingUp size={22} className="text-teal-400" />
            </div>
            <div className="text-left">
              <h1 className="font-black text-xl text-slate-900 tracking-tight leading-none">NaijaBudget Pro</h1>
              <p className="text-[10px] font-bold text-teal-600 uppercase tracking-widest mt-1">State Budget Clarity Suite</p>
            </div>
          </div>

          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-[11px] font-black uppercase tracking-wider border border-teal-200 mb-3">
            Workspace Sign In
          </span>
          <h2 className="text-2xl font-black text-slate-900">Sign in to your account</h2>
          <p className="text-sm text-slate-500 mt-1">
            Enter your details below to open your state budget workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@organization.ng"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">Your Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium cursor-pointer"
              >
                <option value="Budget & Policy Analyst">Budget & Policy Analyst</option>
                <option value="State Government Official">State Government Official</option>
                <option value="Civil Society Advocate">Civil Society Advocate</option>
                <option value="Educator / Researcher">Educator / Researcher</option>
                <option value="Student / Citizen">Student / Citizen</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-4 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded-lg transition-colors"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 mt-2"
          >
            <span>Sign In</span>
            <ArrowRight size={16} className="text-teal-400" />
          </button>
        </form>
      </div>

      {/* BOTTOM OVERVIEW SECTION */}
      <div className="w-full max-w-4xl mt-8 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 text-white rounded-[28px] p-7 md:p-9 shadow-xl text-center">
        <h3 className="text-2xl md:text-3xl font-black leading-tight mb-3">
          Public budgets made simple, visual, and easy to explain.
        </h3>
        <p className="text-slate-300 text-sm leading-relaxed max-w-2xl mx-auto mb-6">
          Track state income and spending, follow ministry releases, build clear visual charts, and download plain-language reports that teachers, doctors, students, and decision makers can read in minutes.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-left">
          {[
            "Track Draft, Proposed, and Approved budgets side by side",
            "Interactive charts with labeled slices and optional legends",
            "Branded downloadable reports and live online data checks"
          ].map((item, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-200 bg-white/5 border border-white/10 rounded-2xl p-3.5">
              <CheckCircle2 size={18} className="text-teal-400 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
