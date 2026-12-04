import React, { useState } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  MailCheck,
  AlertCircle,
  Building2,
  User,
  UserPlus,
  Trash2,
  Users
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
  const [accountType, setAccountType] = useState('organization'); // 'organization' | 'individual'
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState('Budget & Policy Analyst');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [subAccounts, setSubAccounts] = useState([
    { id: 1, name: '', email: '', accessRole: 'Analyst / Editor' }
  ]);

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

  const addSubAccountRow = () => {
    setSubAccounts((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), name: '', email: '', accessRole: 'Analyst / Editor' }
    ]);
  };

  const updateSubAccountRow = (id, field, value) => {
    setSubAccounts((prev) =>
      prev.map((member) => (member.id === id ? { ...member, [field]: value } : member))
    );
  };

  const removeSubAccountRow = (id) => {
    setSubAccounts((prev) => prev.filter((member) => member.id !== id));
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
      accountType: savedProfile?.accountType || 'individual',
      teamMembers: savedProfile?.teamMembers || [],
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
    const orgName = organization.trim();

    const validSubAccounts =
      accountType === 'organization'
        ? subAccounts
            .filter((m) => m.name.trim() || m.email.trim())
            .map((m) => ({
              name: m.name.trim() || nameFromEmail(m.email),
              email: m.email.trim().toLowerCase(),
              role: m.accessRole || 'Analyst / Editor'
            }))
        : [];

    const profile = {
      name: fullName.trim() || nameFromEmail(cleanEmail),
      email: cleanEmail,
      organization: accountType === 'organization' ? orgName : '',
      role:
        accountType === 'organization'
          ? `${orgName ? orgName + ' ' : ''}Admin`
          : role || 'Budget & Policy Analyst',
      accountType,
      teamMembers: validSubAccounts,
      signedInAt: new Date().toISOString()
    };

    try {
      const accounts = JSON.parse(localStorage.getItem(REGISTERED_USERS_KEY) || '{}');
      accounts[cleanEmail] = profile;

      // Register each team sub-account so team members can also sign in under the same organization
      validSubAccounts.forEach((member) => {
        if (member.email) {
          accounts[member.email] = {
            name: member.name,
            email: member.email,
            organization: orgName,
            role: `${member.role}${orgName ? ' (' + orgName + ')' : ''}`,
            accountType: 'sub-account',
            parentOrganization: orgName,
            signedInAt: new Date().toISOString()
          };
        }
      });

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
      <div
        className={`w-full ${
          mode === 'signup' && accountType === 'organization' ? 'max-w-2xl' : 'max-w-lg'
        } bg-white rounded-[32px] border border-slate-200 shadow-2xl p-8 md:p-10 transition-all`}
      >
        {/* BRAND HEADER */}
        <div className="flex flex-col items-center text-center mb-7">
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
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
              >
                <ArrowLeft size={14} />
                <span>Back to Sign In</span>
              </button>
              <span className="text-xs font-black text-slate-900">Create Account</span>
            </div>

            {/* ACCOUNT TYPE SELECTOR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountType('organization')}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                  accountType === 'organization'
                    ? 'border-teal-500 bg-teal-50/60 ring-2 ring-teal-500/20'
                    : 'border-slate-200 bg-slate-50 hover:bg-white'
                }`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    accountType === 'organization' ? 'bg-teal-600 text-white' : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  <Building2 size={18} />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">Organization Account</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">One main account with sub-accounts for your team</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAccountType('individual')}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                  accountType === 'individual'
                    ? 'border-teal-500 bg-teal-50/60 ring-2 ring-teal-500/20'
                    : 'border-slate-200 bg-slate-50 hover:bg-white'
                }`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    accountType === 'individual' ? 'bg-teal-600 text-white' : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  <User size={18} />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">Individual Account</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Personal workspace for a single user</div>
                </div>
              </button>
            </div>

            {/* ORGANIZATION NAME (ONLY FOR ORGANIZATION ACCOUNT) */}
            {accountType === 'organization' && (
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5">Organization Name</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. Kaduna State Ministry of Finance, Civil Society Group"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                  required
                />
              </div>
            )}

            {/* PRIMARY USER DETAILS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5">
                  {accountType === 'organization' ? 'Primary Admin Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5">
                  {accountType === 'organization' ? 'Admin Email Address' : 'Email Address'}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.ng"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-medium"
                  required
                />
              </div>
            </div>

            {accountType === 'individual' && (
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
            )}

            {/* PASSWORDS */}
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

            {/* TEAM SUB-ACCOUNTS SECTION (ORGANIZATION ONLY) */}
            {accountType === 'organization' && (
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Users size={15} className="text-teal-600" />
                    <span className="text-xs font-black text-slate-800">Team Sub-Accounts</span>
                    <span className="text-[11px] font-medium text-slate-400">(Optional)</span>
                  </div>
                  <button
                    type="button"
                    onClick={addSubAccountRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold transition-colors"
                  >
                    <UserPlus size={14} />
                    <span>Add Member</span>
                  </button>
                </div>

                <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                  {subAccounts.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-2">
                      No team sub-accounts added yet. Click "Add Member" to create sub-accounts for your team.
                    </p>
                  ) : (
                    subAccounts.map((member) => (
                      <div
                        key={member.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-slate-200"
                      >
                        <input
                          type="text"
                          value={member.name}
                          onChange={(e) => updateSubAccountRow(member.id, 'name', e.target.value)}
                          placeholder="Team member name"
                          className="sm:col-span-4 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-xs font-medium"
                        />
                        <input
                          type="email"
                          value={member.email}
                          onChange={(e) => updateSubAccountRow(member.id, 'email', e.target.value)}
                          placeholder="member@organization.ng"
                          className="sm:col-span-4 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-xs font-medium"
                        />
                        <select
                          value={member.accessRole}
                          onChange={(e) => updateSubAccountRow(member.id, 'accessRole', e.target.value)}
                          className="sm:col-span-3 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-xs font-medium cursor-pointer"
                        >
                          <option value="Admin">Admin</option>
                          <option value="Analyst / Editor">Analyst / Editor</option>
                          <option value="Reviewer">Reviewer</option>
                          <option value="Viewer">Viewer</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => removeSubAccountRow(member.id)}
                          aria-label="Remove team member"
                          className="sm:col-span-1 flex items-center justify-center p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 mt-2"
            >
              <span>
                {accountType === 'organization' ? 'Create Organization Account' : 'Create Account'}
              </span>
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
