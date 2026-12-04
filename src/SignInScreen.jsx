import React, { useState } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  MailCheck,
  AlertCircle
} from 'lucide-react';

const REGISTERED_USERS_KEY = 'naijabudget_accounts_v1';

function nameFromEmail(email) {
  const local = (email || '').split('@')[0] || 'User';
  return local
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ') || 'User';
}

export default function SignInScreen({ onSignIn }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'forgot'

  // Sign In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Create Account state
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState('Budget & Policy Analyst');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot Password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Validation error
  const [errorMsg, setErrorMsg] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setResetSent(false);
  };

  const handleSignInSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();

    let savedProfile = null;
    try {
      const accounts = JSON.parse(localStorage.getItem(REGISTERED_USERS_KEY) || '{}');
      savedProfile = accounts[cleanEmail] || null;
    } catch {
      savedProfile = null;
    }

    onSignIn({
      name: savedProfile?.name || nameFromEmail(cleanEmail),
      email: cleanEmail,
      role: savedProfile?.role || 'Budget & Policy Analyst',
      organization: savedProfile?.organization || '',
      rememberMe,
      signedInAt: new Date().toISOString()
    });
  };

  const handleSignUpSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please check and try again.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const profile = {
      name: fullName.trim() || nameFromEmail(cleanEmail),
      email: cleanEmail,
      organization: organization.trim(),
      role: role || 'Budget & Policy Analyst',
      signedInAt: new Date().toISOString()
    };

    try {
      const accounts = JSON.parse(localStorage.getItem(REGISTERED_USERS_KEY) || '{}');
      accounts[cleanEmail] = profile;
      localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(accounts));
    } catch {
      // ignore storage errors
    }

    onSignIn(profile);
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setResetSent(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-10 md:py-14">
      {/* CENTERED AUTH CARD */}
      <div className="w-full max-w-lg bg-white rounded-[32px] border border-slate-200 shadow-2xl p-8 md:p-10">
        {/* BRAND HEADER */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="inline-flex items-center gap-3">
            <div className="bg-slate-900 p-2.5 rounded-xl shadow-md">
              <TrendingUp size={22} className="text-teal-400" />
            </div>
            <div className="text-left">
              <h1 className="font-black text-xl text-slate-900 tracking-tight leading-none">NaijaBudget Pro</h1>
              <p className="text-[10px] font-bold text-teal-600 uppercase tracking-widest mt-1">State Budget Clarity Suite</p>
            </div>
          </div>
        </div>

        {/* SIGN IN / CREATE ACCOUNT TABS */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`py-2.5 text-xs font-black rounded-xl transition-all ${
                mode === 'signin'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`py-2.5 text-xs font-black rounded-xl transition-all ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* ERROR BANNER */}
        {errorMsg && (
          <div className="mb-4 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* SIGN IN FORM */}
        {mode === 'signin' && (
          <form onSubmit={handleSignInSubmit} className="space-y-4">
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-600">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    switchMode('forgot');
                  }}
                  className="text-xs font-bold text-teal-600 hover:text-teal-700 transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-4 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded-lg transition-colors"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-600">Keep me signed in</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 mt-2"
            >
              <span>Sign In</span>
              <ArrowRight size={16} className="text-teal-400" />
            </button>

            <p className="text-center text-xs text-slate-500 pt-2">
              New to NaijaBudget Pro?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-bold text-teal-600 hover:text-teal-700"
              >
                Create an account
              </button>
            </p>
          </form>
        )}

        {/* CREATE ACCOUNT FORM */}
        {mode === 'signup' && (
          <form onSubmit={handleSignUpSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                required
              />
            </div>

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5">Organization</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Ministry, NGO, School..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded-lg transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded-lg transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 mt-2"
            >
              <span>Create Account</span>
              <ArrowRight size={16} className="text-teal-400" />
            </button>

            <p className="text-center text-xs text-slate-500 pt-2">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-bold text-teal-600 hover:text-teal-700"
              >
                Sign in
              </button>
            </p>
          </form>
        )}

        {/* FORGOT PASSWORD FORM */}
        {mode === 'forgot' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Back to Sign In</span>
            </button>

            {resetSent ? (
              <div className="bg-teal-50 border border-teal-200 rounded-2xl p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center mx-auto shadow-md">
                  <MailCheck size={24} />
                </div>
                <h2 className="text-lg font-black text-slate-900">Check your inbox</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  We have sent password reset instructions to <span className="font-bold text-slate-900">{resetEmail}</span>. Follow the link in the email to choose a new password.
                </p>
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs transition-all mt-2"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Reset your password</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Enter the email address linked to your account and we will send you a reset link.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@organization.ng"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <span>Send Reset Link</span>
                  <ArrowRight size={16} className="text-teal-400" />
                </button>
              </form>
            )}
          </div>
        )}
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
