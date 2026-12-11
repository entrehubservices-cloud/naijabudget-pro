import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Database,
  TrendingUp,
  PlusCircle,
  Trash2,
  ChevronRight,
  ChevronDown,
  PieChart,
  BarChart3,
  Sparkles,
  Printer,
  Save,
  AlertCircle,
  FileText,
  Activity,
  MapPin,
  Calendar,
  X,
  Layers,
  AreaChart,
  Maximize2,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  LineChart,
  KeyRound,
  RotateCcw,
  LogOut,
  UserCheck,
  Eye,
  EyeOff,
  FileDown,
  ArrowRight,
  Globe,
  ExternalLink,
  ImagePlus,
  ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart as RechartsAreaChart,
  Area,
  LineChart as RechartsLineChart,
  Line,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  CHART_PALETTE,
  STATES,
  FISCAL_YEARS,
  KADUNA_MDAS,
  INITIAL_BUDGET,
  INITIAL_ECO_CLASS,
  parseCurrency,
  formatCurrency,
  formatShortCurrency,
  sumEco,
  sumRecurrent,
  calculateBudgetTotals
} from './sample-data';
import {
  sanitizeHumanText,
  generateHumanObjectiveReport,
  generateHumanAdvocacyBrief,
  buildDownloadableHtmlReport
} from './report-generator';

// --- CONFIG ---
const STORAGE_KEY = "naijabudget_pro_workspace_v3";
const USER_STORAGE_KEY = "naijabudget_user_v2";
const BRAND_STORAGE_KEY = "naijabudget_org_brand_v1";

// --- DIRECT SLICE LABEL FOR PIE CHARTS ---
const renderPieLabel = ({ cx, cy, midAngle, outerRadius, name, percent }) => {
  if (!percent || percent < 0.02) return null;
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 18;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const pctText = `${Math.round(percent * 100)}%`;

  return (
    <text
      x={x}
      y={y}
      fill="#1e293b"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontSize={11}
      fontWeight={700}
    >
      {`${name} (${pctText})`}
    </text>
  );
};

// --- SIGN-IN SCREEN ---
function SignInScreen({ onSignIn }) {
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

// --- REUSABLE UI COMPONENTS ---

const CurrencyInput = ({ value, onChange, readOnly, className = "" }) => {
  const [displayValue, setDisplayValue] = useState(formatCurrency(value).replace('₦', ''));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) setDisplayValue(formatCurrency(value).replace('₦', ''));
  }, [value, isFocused]);

  const handleBlur = () => {
    setIsFocused(false);
    onChange(parseCurrency(displayValue));
  };

  const handleFocus = () => {
    setIsFocused(true);
    setDisplayValue(value ? value.toString() : "");
  };

  const handleChange = (e) => {
    setDisplayValue(e.target.value);
    onChange(parseCurrency(e.target.value));
  };

  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium select-none text-sm">₦</span>
      <input
        type="text"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        onFocus={handleFocus}
        readOnly={readOnly}
        className={`w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all text-right font-medium text-slate-800 ${readOnly ? 'bg-slate-50 opacity-70 cursor-not-allowed' : ''} ${className}`}
      />
    </div>
  );
};

const FigureDisplay = ({ value, label, colorClass = "text-slate-900", subLabel = "" }) => {
  const formatted = formatCurrency(value);
  const getFontSize = (str) => {
    if (str.length > 18) return 'text-lg';
    if (str.length > 15) return 'text-xl';
    return 'text-2xl';
  };

  return (
    <div className="flex flex-col gap-1">
      {label && <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>}
      <div className={`flex items-baseline gap-1 font-bold tracking-tight ${colorClass} ${getFontSize(formatted)}`}>
        <span className="text-sm opacity-50 font-medium">₦</span>
        <span className="truncate">{formatted.replace('₦', '')}</span>
      </div>
      {subLabel && <p className="text-[11px] font-semibold text-slate-500 mt-1">{subLabel}</p>}
    </div>
  );
};

const ProgressBar = ({ current, total, colorClass = "bg-teal-500" }) => {
  const percent = total > 0 ? Math.min(100, Math.max(0, (current / total) * 100)) : 0;
  return (
    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
      <div className={`h-full ${colorClass} transition-all duration-700`} style={{ width: `${percent}%` }} />
    </div>
  );
};

const EcoClassTable = ({ allocation, released, onChange, isDataEntryMode, parentAllocation }) => {
  const alloc = typeof allocation === 'number' ? { ...INITIAL_ECO_CLASS } : (allocation || INITIAL_ECO_CLASS);
  const rel = typeof released === 'number' ? { ...INITIAL_ECO_CLASS } : (released || INITIAL_ECO_CLASS);

  const row = (label, field) => {
    const perf = alloc[field] > 0 ? (rel[field] / alloc[field] * 100) : 0;
    const share = parentAllocation > 0 ? (alloc[field] / parentAllocation * 100) : 0;

    return (
      <tr className="border-b border-slate-200/60 hover:bg-slate-50/50 transition-colors">
        <td className="py-2 px-4 text-slate-700 font-medium whitespace-normal min-w-[200px]">{label}</td>
        <td className="py-2 px-3">
          <div className="flex flex-col gap-1">
            <div className="flex justify-end">
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${alloc[field] > 0 ? 'text-indigo-700 bg-indigo-50 border-indigo-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                {share.toFixed(1)}% of Ministry
              </span>
            </div>
            <CurrencyInput value={alloc[field]} onChange={(v) => onChange('allocation', field, v)} readOnly={!isDataEntryMode} className="!py-1.5 text-sm" />
          </div>
        </td>
        <td className="py-2 px-3 align-bottom">
          <CurrencyInput value={rel[field]} onChange={(v) => onChange('released', field, v)} readOnly={!isDataEntryMode} className="!py-1.5 text-sm" />
        </td>
        <td className="py-2 px-4 text-right font-bold text-slate-500 align-bottom pb-3">
          {Math.round(perf)}%
        </td>
      </tr>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
        <Layers size={14} className="text-slate-500" />
        <h6 className="text-[11px] font-black text-slate-600 uppercase tracking-widest">Spending Breakdown (Salaries, Running Costs & Projects)</h6>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50/50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="py-3 px-4 w-1/3">Category</th>
              <th className="py-3 px-3">Approved Budget</th>
              <th className="py-3 px-3">Money Released</th>
              <th className="py-3 px-4 text-right">Released %</th>
            </tr>
          </thead>
          <tbody>
            {row('Staff Salaries & Allowances', 'personnel')}
            {row('Day-to-Day Office Running (Overhead)', 'overhead')}
            {row('Other Regular Costs', 'otherRecurrent')}

            <tr className="bg-amber-50/40 border-y border-amber-100">
              <td className="py-3 px-4 text-amber-800 font-black text-xs uppercase tracking-wider">Total Running Costs</td>
              <td className="py-3 px-3 font-bold text-amber-800">
                <div className="flex flex-col gap-1 text-right">
                  <span className="text-[9px] font-bold text-amber-600/80">{parentAllocation > 0 ? ((sumRecurrent(alloc) / parentAllocation) * 100).toFixed(1) : '0.0'}% of Ministry</span>
                  {formatCurrency(sumRecurrent(alloc))}
                </div>
              </td>
              <td className="py-3 px-3 font-bold text-amber-800 align-bottom">{formatCurrency(sumRecurrent(rel))}</td>
              <td className="py-3 px-4 text-right font-black text-amber-800 align-bottom pb-3">
                {(() => {
                  const tA = sumRecurrent(alloc);
                  const tR = sumRecurrent(rel);
                  return tA > 0 ? Math.round((tR / tA) * 100) + '%' : '0%';
                })()}
              </td>
            </tr>

            {row('Building & Capital Projects', 'capital')}

            <tr className="bg-slate-800 text-white border-none">
              <td className="py-3 px-4 font-black text-xs uppercase tracking-wider">Sub-Total Spending</td>
              <td className="py-3 px-3 font-bold text-right">
                <div className="flex flex-col gap-0.5 items-end">
                  <span className="text-[9px] font-bold text-teal-300">{parentAllocation > 0 ? ((sumEco(alloc) / parentAllocation) * 100).toFixed(1) : '0.0'}% of Ministry</span>
                  {formatCurrency(sumEco(alloc))}
                </div>
              </td>
              <td className="py-3 px-3 font-bold text-teal-300 align-bottom">{formatCurrency(sumEco(rel))}</td>
              <td className="py-3 px-4 text-right font-black text-teal-300 align-bottom">
                {(() => {
                  const tA = sumEco(alloc);
                  const tR = sumEco(rel);
                  return tA > 0 ? Math.round((tR / tA) * 100) + '%' : '0%';
                })()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

const DynamicClassificationTable = ({ title, items, listKey, mdaId, parentAllocation, onAdd, onUpdate, onRemove, isDataEntryMode, onInspect }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-slate-500" />
          <h6 className="text-[11px] font-black text-slate-600 uppercase tracking-widest">{title}</h6>
        </div>
        {isDataEntryMode && (
          <button onClick={() => onAdd(mdaId, listKey)} className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-lg hover:bg-teal-100 transition-colors flex items-center gap-1">
            <PlusCircle size={14} /> Add Row
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="p-4 text-center text-sm text-slate-400 italic">No items added to {title} yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50/50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="py-3 px-4 w-1/3">Description</th>
                <th className="py-3 px-3">Approved Budget</th>
                <th className="py-3 px-3">Money Released</th>
                <th className="py-3 px-4 text-right">Released %</th>
                {isDataEntryMode && <th className="py-3 px-3 w-10"></th>}
              </tr>
            </thead>
            <tbody>
              {items.map(item => {
                const perf = item.allocation > 0 ? (item.released / item.allocation * 100) : 0;
                const share = parentAllocation > 0 ? (item.allocation / parentAllocation * 100) : 0;

                return (
                  <tr key={item.id} className="border-b border-slate-200/60 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2 px-4">
                      {isDataEntryMode ? (
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => onUpdate(mdaId, listKey, item.id, 'name', e.target.value)}
                          className="w-full bg-transparent border-b border-dashed border-slate-300 focus:border-teal-500 outline-none pb-1 placeholder:text-slate-400"
                          placeholder="Item Name..."
                        />
                      ) : (
                        <div><span className="text-slate-700 font-medium">{item.name || "Unnamed Item"}</span>{onInspect && item.name && <button type="button" className="block text-teal-800 underline" onClick={() => onInspect(item)}>Inspect on map</button>}</div>
                      )}
                      {onInspect && isDataEntryMode && (
                        <input
                          type="text"
                          aria-label={item.name ? 'Location for ' + item.name : 'Project location'}
                          value={item.location ?? ''}
                          onChange={e => onUpdate(mdaId, listKey, item.id, 'location', e.target.value)}
                          className="mt-2 block w-full rounded border border-slate-300 px-2 py-1 text-sm focus-visible:outline-teal-600"
                          placeholder="Town or coordinates"
                        />
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-end">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${item.allocation > 0 ? 'text-indigo-700 bg-indigo-50 border-indigo-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                            {share.toFixed(1)}% of Ministry
                          </span>
                        </div>
                        <CurrencyInput value={item.allocation} onChange={(v) => onUpdate(mdaId, listKey, item.id, 'allocation', v)} readOnly={!isDataEntryMode} className="!py-1.5 text-sm" />
                      </div>
                    </td>
                    <td className="py-2 px-3 align-bottom">
                      <CurrencyInput value={item.released} onChange={(v) => onUpdate(mdaId, listKey, item.id, 'released', v)} readOnly={!isDataEntryMode} className="!py-1.5 text-sm" />
                    </td>
                    <td className="py-2 px-4 text-right font-bold text-slate-500 align-bottom pb-3">
                      {Math.round(perf)}%
                    </td>
                    {isDataEntryMode && (
                      <td className="py-2 px-3 align-bottom pb-2">
                        <button onClick={() => onRemove(mdaId, listKey, item.id)} className="text-slate-300 hover:text-red-500 p-1">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// --- MAIN APPLICATION ---

export default function BudgetAnalyzerApp({ sample = false, onInspect }) {
  const [saveStatus, setSaveStatus] = useState('');
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return sample ? { name: 'Sample workspace' } : saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeState, setActiveState] = useState('');
  const [activeYear, setActiveYear] = useState('');
  const [currentTab, setCurrentTab] = useState('state_summary');
  const [isDataEntryMode, setIsDataEntryMode] = useState(false);

  const [trendStartYear, setTrendStartYear] = useState('');
  const [trendEndYear, setTrendEndYear] = useState('');
  const [trendData, setTrendData] = useState({});

  const [budgetData, setBudgetData] = useState({
    draft: { ...INITIAL_BUDGET },
    proposed: { ...INITIAL_BUDGET },
    approved: { ...INITIAL_BUDGET }
  });

  const [mdas, setMdas] = useState([]);
  const [manualStateBudget, setManualStateBudget] = useState(0);

  const [expandedSections, setExpandedSections] = useState({});
  const [expandedProgs, setExpandedProgs] = useState({});

  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiMode, setAiMode] = useState('explanation');
  const [objectiveStory, setObjectiveStory] = useState('');
  const [advocacyStory, setAdvocacyStory] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [userApiKey, setUserApiKey] = useState(() => {
    try {
      return sessionStorage.getItem('naijabudget_gemini_key') || '';
    } catch {
      return '';
    }
  });
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [analyticsCharts, setAnalyticsCharts] = useState([]);
  const [showChartModal, setShowChartModal] = useState(false);
  const [fullscreenChart, setFullscreenChart] = useState(null);
  const [statusToast, setStatusToast] = useState('');

  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [orgName, setOrgName] = useState(() => {
    try {
      const saved = localStorage.getItem(BRAND_STORAGE_KEY);
      return saved ? (JSON.parse(saved).orgName || '') : '';
    } catch {
      return '';
    }
  });
  const [orgLogo, setOrgLogo] = useState(() => {
    try {
      const saved = localStorage.getItem(BRAND_STORAGE_KEY);
      return saved ? (JSON.parse(saved).orgLogo || '') : '';
    } catch {
      return '';
    }
  });

  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  const fileInputRef = useRef(null);
  const effectiveApiKey = userApiKey;

  useEffect(() => {
    try {
      localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify({ orgName, orgLogo }));
    } catch {
      // ignore quota errors
    }
  }, [orgName, orgLogo]);

  const applyWorkspace = (record = {}) => {
    setBudgetData(record.budgetData ?? {
      draft: { ...INITIAL_BUDGET },
      proposed: { ...INITIAL_BUDGET },
      approved: { ...INITIAL_BUDGET },
    });
    setMdas(record.mdas ?? []);
    setManualStateBudget(record.manualStateBudget ?? 0);
    setTrendStartYear(record.trendStartYear ?? '');
    setTrendEndYear(record.trendEndYear ?? '');
    setTrendData(record.trendData ?? {});
    setAnalyticsCharts(record.analyticsCharts ?? []);
    setExpandedSections({});
    setVerifyResult(null);
    setShowVerifyModal(false);
    setObjectiveStory('');
    setAdvocacyStory('');
  };

  const workspaceKey = (state, year) => `${STORAGE_KEY}:${state}:${year}`;

  const selectWorkspace = (state, year) => {
    let record;
    try {
      if (state && year) record = JSON.parse(localStorage.getItem(workspaceKey(state, year)));
    } catch {
      setSaveStatus('Saved workspace could not be opened');
      return;
    }
    setActiveState(state);
    setActiveYear(year);
    applyWorkspace(record ?? {});
  };

  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      if (sample) {
        setActiveState('Kaduna');
        setActiveYear('2026');
        const stages = [70, 76, 82].map(capital => ({
          ...INITIAL_BUDGET, capitalExpenditure: capital * 1e9,
          personnel: 38e9, faac: 100e9, igr: 20e9,
        }));
        applyWorkspace({
          budgetData: { draft: stages[0], proposed: stages[1], approved: stages[2] },
          mdas: [{ id: 'sample-education', name: 'Ministry of Education', topAllocation: 20e9,
            topReleased: 8e9, code: '1', allocation: { ...INITIAL_ECO_CLASS }, released: { ...INITIAL_ECO_CLASS }, programmes: [], expByFunction: [], expByProgramme: [], sectorCapital: [] }],
        });
      } else {
        const record = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (record) {
          setActiveState(record.activeState ?? '');
          setActiveYear(record.activeYear ?? '');
          applyWorkspace(record);
        }
      }
    } catch {
      setSaveStatus('Saved workspace could not be opened');
    }
    setHydrated(true);
  }, [sample]);

  useEffect(() => {
    if (!hydrated || sample || !activeState || !activeYear) return;
    try {
      const snapshot = JSON.stringify({
        activeState, activeYear, budgetData, mdas, manualStateBudget,
        trendStartYear, trendEndYear, trendData, analyticsCharts,
      });
      localStorage.setItem(workspaceKey(activeState, activeYear), snapshot);
      localStorage.setItem(STORAGE_KEY, snapshot);
      setSaveStatus('Saved in this browser');
    } catch {
      setSaveStatus('Could not save. Export a backup.');
    }
  }, [hydrated, sample, activeState, activeYear, budgetData, mdas, manualStateBudget,
    trendStartYear, trendEndYear, trendData, analyticsCharts]);

  const handleSignIn = (profile) => {
    setUser(profile);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  };

  const handleSignOut = () => {
    setUser(null);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const notify = (msg) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 3200);
  };

  const resetWorkspace = () => {
    setBudgetData({
      draft: { ...INITIAL_BUDGET },
      proposed: { ...INITIAL_BUDGET },
      approved: { ...INITIAL_BUDGET }
    });
    setMdas([]);
    setManualStateBudget(0);
    setTrendData({});
    setAnalyticsCharts([]);
    setObjectiveStory('');
    setAdvocacyStory('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    notify("Workspace cleared to a blank template");
  };

  const totals = useMemo(() => ({
    draft: calculateBudgetTotals(budgetData.draft),
    proposed: calculateBudgetTotals(budgetData.proposed),
    approved: calculateBudgetTotals(budgetData.approved)
  }), [budgetData]);

  // Plain-English Fiscal Health Checks
  const fiscalDiagnostics = useMemo(() => {
    const app = budgetData.approved;
    const appTot = totals.approved;
    const draftTot = totals.draft;

    const igrShare = appTot.recurrentRevenue > 0 ? (app.igr / appTot.recurrentRevenue) * 100 : 0;
    const debtShare = appTot.recurrentRevenue > 0 ? (app.debtService / appTot.recurrentRevenue) * 100 : 0;
    const capexRatio = appTot.totalExpenditure > 0 ? (app.capitalExpenditure / appTot.totalExpenditure) * 100 : 0;
    const draftToApprovedDrift = draftTot.totalExpenditure > 0
      ? ((appTot.totalExpenditure - draftTot.totalExpenditure) / draftTot.totalExpenditure) * 100
      : 0;

    const alerts = [];
    if (appTot.totalRevenue > 0 && appTot.closingBalance < 0) {
      alerts.push({
        level: 'danger',
        title: 'Spending Is Higher Than Income',
        detail: `Planned spending is ${formatShortCurrency(Math.abs(appTot.closingBalance))} above expected income.`
      });
    }
    if (appTot.recurrentRevenue > 0 && igrShare < 30) {
      alerts.push({
        level: 'warning',
        title: 'Heavy Reliance on Federal Share',
        detail: `Only ${igrShare.toFixed(0)}% of regular income is raised inside the state (healthy goal is 35% or more).`
      });
    }
    if (appTot.recurrentRevenue > 0 && debtShare > 25) {
      alerts.push({
        level: 'danger',
        title: 'High Loan Repayment Cost',
        detail: `Loan repayments take ${debtShare.toFixed(0)}% of regular income, leaving less for public services.`
      });
    }
    if (appTot.totalExpenditure > 0 && capexRatio < 35) {
      alerts.push({
        level: 'warning',
        title: 'Low Share for Building Projects',
        detail: `Only ${capexRatio.toFixed(0)}% of spending goes to roads, schools, and clinics (goal is 40% or more).`
      });
    }
    const laggingMdas = mdas.filter(m => m.topAllocation > 0 && (m.topReleased / m.topAllocation) * 100 < 55);
    if (laggingMdas.length > 0) {
      alerts.push({
        level: 'warning',
        title: `${laggingMdas.length} ${laggingMdas.length > 1 ? 'Ministries Falling Behind' : 'Ministry Falling Behind'}`,
        detail: `${laggingMdas.map(m => m.name || `Ministry ${m.code}`).slice(0, 2).join(', ')} received under 55% of promised funds.`
      });
    }
    if (alerts.length === 0 && appTot.totalExpenditure > 0) {
      alerts.push({
        level: 'healthy',
        title: 'Budget Plan Looks Well Balanced',
        detail: `${capexRatio.toFixed(0)}% goes to building projects and ${igrShare.toFixed(0)}% of regular income is raised locally.`
      });
    }

    return { igrShare, debtShare, capexRatio, draftToApprovedDrift, alerts };
  }, [budgetData, totals, mdas]);

  const displayedTrendYears = useMemo(() => {
    if (!trendStartYear || !trendEndYear) return [];
    return FISCAL_YEARS.filter(y => y >= parseInt(trendStartYear, 10) && y <= parseInt(trendEndYear, 10));
  }, [trendStartYear, trendEndYear]);

  const downloadSelectedReport = (reportType) => {
    const objText = objectiveStory || generateHumanObjectiveReport({
      state: activeState,
      year: activeYear,
      totals,
      budget: budgetData,
      mdas
    });
    const advText = advocacyStory || generateHumanAdvocacyBrief({
      state: activeState,
      year: activeYear,
      totals,
      budget: budgetData,
      mdas
    });

    const html = buildDownloadableHtmlReport({
      reportType,
      orgName: orgName.trim(),
      orgLogo,
      state: activeState,
      year: activeYear,
      user,
      budgetData,
      totals,
      mdas,
      displayedTrendYears,
      trendData,
      objectiveText: objText,
      advocacyText: advText
    });

    const suffix = reportType === 'advocacy' ? 'Advocacy-Brief' : reportType === 'analysis' ? 'Data-Analysis' : 'Full-Report';
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NaijaBudget-${suffix}-${(activeState || 'State').replace(/\s+/g, '-')}-${activeYear || 'Year'}.html`;
    a.click();
    URL.revokeObjectURL(url);
    setShowDownloadModal(false);
    notify(`Downloaded ${suffix.replace('-', ' ')}`);
  };

  const verifyBudgetOnline = async () => {
    setShowVerifyModal(true);
    setVerifyLoading(true);
    setVerifyError('');
    setVerifyResult(null);

    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: activeState,
          year: activeYear,
          entered: {
            totalBudget: totals.approved.totalExpenditure || manualStateBudget,
            capitalExpenditure: budgetData.approved.capitalExpenditure,
            recurrentExpenditure: totals.approved.recurrentExpenditure,
            igr: budgetData.approved.igr,
            faac: budgetData.approved.faac
          }
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not complete verification');
      setVerifyResult(data);
    } catch (err) {
      setVerifyError(err.message || 'Could not connect to online verification right now.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const exportJSON = () => {
    const payload = {
      app: "NaijaBudget Pro",
      dataOrigin: sample ? 'fictional_sample' : 'user_entered',
      exportedAt: new Date().toISOString(),
      activeState,
      activeYear,
      manualStateBudget,
      trendStartYear,
      trendEndYear,
      budgetData,
      trendData,
      mdas,
      analyticsCharts
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `naijabudget-${(activeState || "state").toLowerCase()}-${activeYear || "fy"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Saved workspace backup (JSON)");
  };

  const exportCSV = () => {
    const rows = [
      ["Section", "Item", "Draft / Approved", "Proposed / Released", "Approved / Released %"],
      ["State Summary", "Money Carried Over", budgetData.draft.openingBalance, budgetData.proposed.openingBalance, budgetData.approved.openingBalance],
      ["State Summary", "Federal Share (FAAC)", budgetData.draft.faac, budgetData.proposed.faac, budgetData.approved.faac],
      ["State Summary", "State Taxes & Fees (IGR)", budgetData.draft.igr, budgetData.proposed.igr, budgetData.approved.igr],
      ["State Summary", "Staff Salaries", budgetData.draft.personnel, budgetData.proposed.personnel, budgetData.approved.personnel],
      ["State Summary", "Day-to-Day Running Costs", budgetData.draft.otherNonDebt, budgetData.proposed.otherNonDebt, budgetData.approved.otherNonDebt],
      ["State Summary", "Loan Repayments", budgetData.draft.debtService, budgetData.proposed.debtService, budgetData.approved.debtService],
      ["State Summary", "Aid and Grants", budgetData.draft.aidsAndGrants, budgetData.proposed.aidsAndGrants, budgetData.approved.aidsAndGrants],
      ["State Summary", "Capital Fund Receipts", budgetData.draft.cdfReceipts, budgetData.proposed.cdfReceipts, budgetData.approved.cdfReceipts],
      ["State Summary", "Building Projects (Capital)", budgetData.draft.capitalExpenditure, budgetData.proposed.capitalExpenditure, budgetData.approved.capitalExpenditure],
      ["State Summary", "Total Expected Income", totals.draft.totalRevenue, totals.proposed.totalRevenue, totals.approved.totalRevenue],
      ["State Summary", "Total Planned Spending", totals.draft.totalExpenditure, totals.proposed.totalExpenditure, totals.approved.totalExpenditure],
      ["State Summary", "Money Left Over / Gap", totals.draft.closingBalance, totals.proposed.closingBalance, totals.approved.closingBalance],
      ...mdas.map(m => [
        "Ministry",
        m.name || `Ministry ${m.code}`,
        m.topAllocation,
        m.topReleased,
        m.topAllocation > 0 ? ((m.topReleased / m.topAllocation) * 100).toFixed(1) + "%" : "0%"
      ])
    ];
    const csv = rows.map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `naijabudget-${(activeState || "state").toLowerCase()}-${activeYear || "fy"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported spreadsheet (CSV)");
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (parsed?.dataOrigin === 'fictional_sample') throw new Error('Sample export');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
          !['draft', 'proposed', 'approved'].every(stage => {
            const data = parsed.budgetData?.[stage];
            return data && typeof data === 'object' && !Array.isArray(data) &&
              Object.keys(INITIAL_BUDGET).every(field => Number.isFinite(data[field]));
          }) ||
          !Array.isArray(parsed.mdas) ||
          parsed.mdas.some(mda => !mda || typeof mda !== 'object' || Array.isArray(mda)) ||
          (parsed.analyticsCharts !== undefined && (!Array.isArray(parsed.analyticsCharts) ||
            parsed.analyticsCharts.some(chart => !chart || typeof chart !== 'object' || Array.isArray(chart)))) ||
          (parsed.activeState && !STATES.includes(parsed.activeState)) ||
          (parsed.activeYear && !FISCAL_YEARS.some(year => String(year) === String(parsed.activeYear)))) {
          throw new Error('Invalid workspace');
        }
        setActiveState(parsed.activeState ?? '');
        setActiveYear(parsed.activeYear ? String(parsed.activeYear) : '');
        applyWorkspace(parsed);
        notify("Imported saved workspace data");
      } catch {
        notify("Could not import that workspace. Choose a valid NaijaBudget JSON export.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleBudgetChange = (stage, field, value) => {
    setBudgetData(prev => ({
      ...prev,
      [stage]: { ...prev[stage], [field]: value }
    }));
  };

  const handleTrendDataChange = (year, field, value) => {
    setTrendData(prev => ({
      ...prev,
      [year]: {
        ...(prev[year] || { approved: 0, performance: 0 }),
        [field]: value
      }
    }));
  };

  const addMDA = () => {
    const newCode = (mdas.length + 1).toString();
    setMdas([...mdas, {
      id: `mda-${Date.now()}`,
      code: newCode,
      name: '',
      topAllocation: 0,
      topReleased: 0,
      allocation: { ...INITIAL_ECO_CLASS },
      released: { ...INITIAL_ECO_CLASS },
      programmes: [],
      expByFunction: [],
      expByProgramme: [],
      sectorCapital: []
    }]);
  };

  const addProgramme = (mdaId) => {
    setMdas(mdas.map(mda => {
      if (mda.id === mdaId) {
        const nextChar = String.fromCharCode(97 + mda.programmes.length);
        return {
          ...mda,
          programmes: [...mda.programmes, {
            id: `prog-${Date.now()}`,
            code: `${mda.code}${nextChar}`,
            name: '',
            topAllocation: 0,
            topReleased: 0,
            allocation: { ...INITIAL_ECO_CLASS },
            released: { ...INITIAL_ECO_CLASS }
          }]
        };
      }
      return mda;
    }));
  };

  const updateMDA = (mdaId, field, value) => {
    setMdas(mdas.map(mda => mda.id === mdaId ? { ...mda, [field]: value } : mda));
  };

  const updateMdaEco = (mdaId, stage, field, value) => {
    setMdas(mdas.map(mda => {
      if (mda.id === mdaId) {
        const currentStage = typeof mda[stage] === 'number' ? { ...INITIAL_ECO_CLASS } : (mda[stage] || INITIAL_ECO_CLASS);
        return { ...mda, [stage]: { ...currentStage, [field]: value } };
      }
      return mda;
    }));
  };

  const updateProgramme = (mdaId, progId, field, value) => {
    setMdas(mdas.map(mda => {
      if (mda.id === mdaId) {
        return { ...mda, programmes: mda.programmes.map(p => p.id === progId ? { ...p, [field]: value } : p) };
      }
      return mda;
    }));
  };

  const updateProgrammeEco = (mdaId, progId, stage, field, value) => {
    setMdas(mdas.map(mda => {
      if (mda.id === mdaId) {
        return {
          ...mda,
          programmes: mda.programmes.map(p => {
            if (p.id === progId) {
              const currentStage = typeof p[stage] === 'number' ? { ...INITIAL_ECO_CLASS } : (p[stage] || INITIAL_ECO_CLASS);
              return { ...p, [stage]: { ...currentStage, [field]: value } };
            }
            return p;
          })
        };
      }
      return mda;
    }));
  };

  const addDynamicItem = (mdaId, listKey) => {
    setMdas(mdas.map(mda => mda.id === mdaId ? {
      ...mda,
      [listKey]: [...(mda[listKey] || []), { id: `item-${Date.now()}`, name: '', allocation: 0, released: 0 }]
    } : mda));
  };

  const updateDynamicItem = (mdaId, listKey, itemId, field, value) => {
    setMdas(mdas.map(mda => mda.id === mdaId ? {
      ...mda,
      [listKey]: (mda[listKey] || []).map(item => item.id === itemId ? { ...item, [field]: value } : item)
    } : mda));
  };

  const removeDynamicItem = (mdaId, listKey, itemId) => {
    setMdas(mdas.map(mda => mda.id === mdaId ? {
      ...mda,
      [listKey]: (mda[listKey] || []).filter(item => item.id !== itemId)
    } : mda));
  };

  const toggleSection = (mdaId, section) => {
    setExpandedSections(prev => ({ ...prev, [`${mdaId}-${section}`]: !prev[`${mdaId}-${section}`] }));
  };
  const toggleProg = (id) => setExpandedProgs(p => ({ ...p, [id]: !p[id] }));

  const saveApiKey = (val) => {
    setUserApiKey(val);
    try {
      if (val) sessionStorage.setItem('naijabudget_gemini_key', val);
      else sessionStorage.removeItem('naijabudget_gemini_key');
      localStorage.removeItem('naijabudget_gemini_key');
    } catch {
      // ignore
    }
  };

  const invokeStoryteller = async () => {
    setAiLoading(true);

    const runLocal = () => {
      const obj = generateHumanObjectiveReport({ state: activeState, year: activeYear, totals, budget: budgetData, mdas });
      const adv = generateHumanAdvocacyBrief({ state: activeState, year: activeYear, totals, budget: budgetData, mdas });
      setObjectiveStory(obj);
      setAdvocacyStory(adv);
    };

    if (!effectiveApiKey) {
      await new Promise(resolve => setTimeout(resolve, 350));
      runLocal();
      setAiLoading(false);
      return;
    }

    if (!window.confirm('Send the selected state, fiscal year, budget totals, fiscal indicators, and ministry names, allocations, and releases to Google Gemini?')) {
      runLocal();
      setAiLoading(false);
      return;
    }

    const contextData = {
      state: activeState,
      year: activeYear,
      income: totals.approved.totalRevenue,
      spending: totals.approved.totalExpenditure,
      balance: totals.approved.closingBalance,
      localTaxesPct: Math.round(fiscalDiagnostics.igrShare),
      loanRepaymentPct: Math.round(fiscalDiagnostics.debtShare),
      buildingProjectsPct: Math.round(fiscalDiagnostics.capexRatio),
      ministries: mdas.map(m => ({
        name: m.name,
        approved: m.topAllocation,
        released: m.topReleased,
        releasedPct: m.topAllocation > 0 ? Math.round((m.topReleased / m.topAllocation) * 100) : 0
      }))
    };

    const systemPrompt = `You are a friendly Nigerian public budget educator. Write in warm, 100% human, everyday English that a teacher, a doctor, and secondary or university students can easily read and understand. STRICT RULES: Never use em dashes (—) or double hyphens (--). Never use technical financial jargon like fiscal envelope, recurrent expenditure absorption, or macroeconomic. Explain numbers simply in Naira. Data: ${JSON.stringify(contextData)}.`;
    const userPrompt = aiMode === 'explanation'
      ? "Write 3 short, clear paragraphs explaining where the state's money comes from, what it plans to pay for (building projects vs daily running costs), and how ministries are doing with releasing promised funds."
      : "Write a 3-paragraph citizen advocacy brief in simple, everyday language highlighting what people should watch closely, which public services or ministries are falling behind, and 3 practical steps forward.";

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${effectiveApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] }
        })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const cleaned = sanitizeHumanText(data.candidates?.[0]?.content?.parts?.[0]?.text || "");
      if (aiMode === 'explanation') setObjectiveStory(cleaned);
      else setAdvocacyStory(cleaned);
    } catch {
      runLocal();
    } finally {
      setAiLoading(false);
    }
  };

  const addAnalyticsChart = (config) => {
    setAnalyticsCharts([...analyticsCharts, { id: Date.now(), ...config }]);
    setShowChartModal(false);
  };

  const removeAnalyticsChart = (id) => {
    setAnalyticsCharts(analyticsCharts.filter(c => c.id !== id));
  };

  const toggleChartLegend = (id) => {
    setAnalyticsCharts(analyticsCharts.map(c =>
      c.id === id ? { ...c, showLegend: !c.showLegend } : c
    ));
  };

  // Show Sign-In Screen first if not signed in
  if (!user && !sample) {
    return <SignInScreen onSignIn={handleSignIn} />;
  }

  const isWorkspaceReady = activeState !== '' && activeYear !== '';
  const activeStoryText = aiMode === 'explanation' ? objectiveStory : advocacyStory;
  const initials = (user?.name || 'DU')
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const TrendAnalysisBlock = ({ title, subtitle }) => {
    const [showTrendLegend, setShowTrendLegend] = useState(true);
    const chartSeries = displayedTrendYears.map(year => {
      const approved = trendData[year]?.approved || 0;
      const performance = trendData[year]?.performance || 0;
      const execRate = approved > 0 ? Number(((performance / approved) * 100).toFixed(1)) : 0;
      return { year: String(year), approved, performance, execRate };
    });

    return (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 print:break-inside-avoid">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h3 className="font-bold text-lg text-slate-800">{title}</h3>
            <p className="text-sm text-slate-500">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowTrendLegend(!showTrendLegend)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center gap-1.5"
            >
              {showTrendLegend ? <Eye size={13} /> : <EyeOff size={13} />}
              Legend {showTrendLegend ? 'On' : 'Off'}
            </button>
            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pl-2">Years:</span>
              <select
                value={trendStartYear}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setTrendStartYear(val);
                  if (trendEndYear && val > trendEndYear) setTrendEndYear(val);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="" disabled>Start</option>
                {FISCAL_YEARS.map(y => <option key={`start-${y}`} value={y}>{y}</option>)}
              </select>
              <span className="text-slate-400 font-bold">to</span>
              <select
                value={trendEndYear}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setTrendEndYear(val);
                  if (trendStartYear && val < trendStartYear) setTrendStartYear(val);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="" disabled>End</option>
                {FISCAL_YEARS.map(y => <option key={`end-${y}`} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="h-80 w-full mt-2">
          {chartSeries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400 font-medium text-center px-4 border-2 border-dashed border-slate-100 rounded-2xl">
              Pick a start and end year above to compare budgets across years.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartSeries} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 12, fontWeight: 700 }} axisLine={{ stroke: '#e2e8f0' }} />
                <YAxis yAxisId="left" tickFormatter={formatShortCurrency} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} width={72} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 120]} tickFormatter={(v) => `${v}%`} tick={{ fill: '#4f46e5', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} width={44} />
                <Tooltip
                  formatter={(value, name) =>
                    name === 'Spending Rate' ? [`${value}%`, name] : [formatCurrency(value), name]
                  }
                  contentStyle={{ borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)' }}
                />
                {showTrendLegend && <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700, paddingTop: '8px' }} />}
                <Bar yAxisId="left" dataKey="approved" name="Approved Budget" fill="#0d9488" radius={[8, 8, 0, 0]} maxBarSize={42} />
                <Bar yAxisId="left" dataKey="performance" name="Actual Spending" fill="#0f172a" radius={[8, 8, 0, 0]} maxBarSize={42} />
                <Line yAxisId="right" type="monotone" dataKey="execRate" name="Spending Rate" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4, fill: '#4f46e5' }} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>

        {isDataEntryMode && displayedTrendYears.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-6">
            <h4 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2"><TrendingUp size={16} /> Edit Past Years Data</h4>
            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full text-left text-sm border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-4 py-3 text-slate-500 font-bold uppercase border-b border-slate-200 w-24">Year</th>
                    <th className="px-4 py-3 text-teal-700 font-bold uppercase border-b border-slate-200">Approved Budget</th>
                    <th className="px-4 py-3 text-slate-800 font-bold uppercase border-b border-slate-200">Actual Spending</th>
                    <th className="px-4 py-3 text-indigo-700 font-bold uppercase border-b border-slate-200 text-right w-28">Spent %</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedTrendYears.map(year => {
                    const app = trendData[year]?.approved || 0;
                    const perf = trendData[year]?.performance || 0;
                    const rate = app > 0 ? ((perf / app) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={`trend-input-${year}`} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3 font-black text-slate-700">{year}</td>
                        <td className="px-4 py-2">
                          <CurrencyInput value={app} onChange={(v) => handleTrendDataChange(year, 'approved', v)} />
                        </td>
                        <td className="px-4 py-2">
                          <CurrencyInput value={perf} onChange={(v) => handleTrendDataChange(year, 'performance', v)} />
                        </td>
                        <td className="px-4 py-3 text-right font-black text-indigo-600">{rate}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-teal-200">
      {/* TOAST NOTIFICATION */}
      <p role="status" className="mx-auto max-w-7xl px-4 py-2 text-sm text-slate-700">{sample ? "Sample data · Fictional figures. Compare Proposed and Approved below, then open Ministries." : activeState && activeYear ? saveStatus : "Select a state and fiscal year to save changes."}</p>
      {statusToast && (
        <div role="status" className="fixed top-24 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 border border-slate-700">
          <CheckCircle2 size={15} className="text-teal-400" />
          {statusToast}
        </div>
      )}

      {/* HIDDEN JSON IMPORT */}
      <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportJSON} className="hidden" />

      {/* GLOBAL TOP NAVIGATION */}
      <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-40 shadow-sm print:hidden">
        <div className="max-w-7xl mx-auto px-4 md:px-6 min-h-[76px] py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-slate-900 text-white p-2.5 rounded-xl shadow-sm">
              <TrendingUp size={22} className="text-teal-400" />
            </div>
            <div>
              <h1 className="font-black text-xl tracking-tight text-slate-900 leading-none">NaijaBudget Pro</h1>
              <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mt-1">State Budget Clarity Suite</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-2xl border border-slate-200">
              <div className="relative flex items-center bg-white rounded-xl shadow-sm px-3 py-1.5 border border-slate-100">
                <MapPin size={16} className="text-teal-600 mr-2" />
                <select
                  value={activeState}
                  aria-label="State" disabled={sample}
                  onChange={e => selectWorkspace(e.target.value, activeYear)}
                  className="bg-transparent font-bold text-slate-700 outline-none appearance-none pr-6 cursor-pointer text-sm"
                >
                  <option value="" disabled>Select State</option>
                  {STATES.map(s => <option key={s} value={s}>{s} State</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-2.5 text-slate-400 pointer-events-none" />
              </div>
              <div className="relative flex items-center bg-white rounded-xl shadow-sm px-3 py-1.5 border border-slate-100">
                <Calendar size={16} className="text-indigo-600 mr-2" />
                <select
                  value={activeYear}
                  aria-label="Fiscal year" disabled={sample}
                  onChange={e => selectWorkspace(activeState, e.target.value)}
                  className="bg-transparent font-bold text-slate-700 outline-none appearance-none pr-6 cursor-pointer text-sm"
                >
                  <option value="" disabled>Select Year</option>
                  {FISCAL_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-2.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* USER PROFILE BADGE */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-teal-400 font-black text-xs flex items-center justify-center">
                {initials}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-black text-slate-800">{sample ? 'Sample workspace' : user?.name}</p>
                <p className="text-[10px] font-semibold text-slate-400">{user?.role}</p>
              </div>
              <button
                onClick={handleSignOut}
                title="Sign Out"
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      {!isWorkspaceReady ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="w-20 h-20 bg-teal-50 border border-teal-200 rounded-3xl flex items-center justify-center mb-6 shadow-sm">
            <UserCheck size={36} className="text-teal-600" />
          </div>
          <h2 className="text-3xl font-black text-slate-800 mb-3 text-center">
            Welcome, {(user?.name || 'Analyst').split(' ')[0]}
          </h2>
          <p className="text-slate-500 max-w-lg text-center text-base mb-8 leading-relaxed">
            Choose a <span className="font-bold text-slate-700">State</span> and <span className="font-bold text-slate-700">Year</span> at the top to begin entering live budget data, or import a saved workspace file below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              disabled={sample}
                onClick={() => fileInputRef.current?.click()}
              className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-sm shadow-lg transition-all flex items-center gap-2"
            >
              <Upload size={16} className="text-teal-400" /> Import Saved File
            </button>
          </div>
        </div>
      ) : (
        <main className="flex-1 flex flex-col w-full max-w-7xl mx-auto px-4 md:px-6 py-8 relative">

          {/* CONTEXT BAR & TABS */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 print:hidden">
            <div className="flex bg-slate-200/60 p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
              <button
                onClick={() => setCurrentTab('state_summary')}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${currentTab === 'state_summary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <LayoutDashboard size={17} /> State Summary
              </button>
              <button
                onClick={() => setCurrentTab('mda_tracker')}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${currentTab === 'mda_tracker' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <Database size={17} /> Ministry Budgets
              </button>
              <button
                onClick={() => setCurrentTab('chart_analytics')}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${currentTab === 'chart_analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <PieChart size={17} /> Visual Charts
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={verifyBudgetOnline}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md"
              >
                <Globe size={15} /> Compare with published figures
              </button>
              <button
                onClick={() => setShowDownloadModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition-all shadow-md"
              >
                <FileDown size={16} /> Download Report
              </button>
              <button
                onClick={exportCSV}
                title="Download Spreadsheet (CSV)"
                className="flex items-center gap-1.5 px-3 py-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Download size={14} /> CSV
              </button>
              <button
                onClick={exportJSON}
                title="Save Backup (JSON)"
                className="flex items-center gap-1.5 px-3 py-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Download size={14} /> Backup
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                title="Import Backup"
                className="p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-slate-800 rounded-xl transition-all shadow-sm"
              >
                <Upload size={15} />
              </button>
              <button
                disabled={sample}
                onClick={resetWorkspace}
                title="Clear Workspace"
                className="p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-red-600 rounded-xl transition-all shadow-sm"
              >
                <RotateCcw size={15} />
              </button>
              <button
                onClick={() => window.print()}
                title="Print View"
                className="p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-slate-800 rounded-xl transition-all shadow-sm"
              >
                <Printer size={15} />
              </button>
              <button
                onClick={() => setIsDataEntryMode(!isDataEntryMode)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-sm ${isDataEntryMode ? 'bg-teal-50 border border-teal-200 text-teal-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                {isDataEntryMode ? <><Save size={15} /> Finish editing</> : <><Eye size={15} /> Edit figures</>}
              </button>
            </div>
          </div>

          {/* VIEW: STATE SUMMARY */}
          {currentTab === 'state_summary' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4">
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <FigureDisplay
                    label="Total Expected Income"
                    value={totals.approved.totalRevenue}
                    subLabel={`Raised inside state: ${fiscalDiagnostics.igrShare.toFixed(0)}% of regular income`}
                  />
                </div>
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <FigureDisplay
                    label="Approved spending"
                    value={totals.approved.totalExpenditure}
                    subLabel={`Change from proposed: ${totals.proposed.totalExpenditure ? (((totals.approved.totalExpenditure - totals.proposed.totalExpenditure) / totals.proposed.totalExpenditure) * 100).toFixed(1) + "%" : "Unavailable"}`}
                  />
                </div>
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <FigureDisplay
                    label="Money Left Over / Gap"
                    value={totals.approved.closingBalance}
                    colorClass={totals.approved.closingBalance < 0 ? "text-red-500" : "text-teal-600"}
                    subLabel={`Loan repayments: ${fiscalDiagnostics.debtShare.toFixed(0)}% of regular income`}
                  />
                </div>
                <div className="bg-slate-900 p-5 rounded-3xl shadow-sm text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10"><PieChart size={64} /></div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest relative z-10">Projects vs Running Costs</p>
                  <div className="mt-2 text-2xl font-bold text-teal-400 relative z-10 tracking-tight">
                    {totals.approved.totalExpenditure > 0
                      ? `${Math.round((budgetData.approved.capitalExpenditure / totals.approved.totalExpenditure) * 100)}% : ${Math.round((totals.approved.recurrentExpenditure / totals.approved.totalExpenditure) * 100)}%`
                      : '0% : 0%'}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-400 mt-2 relative z-10">
                    {activeState} State ({activeYear})
                  </p>
                </div>
              </div>

              {/* PLAIN-ENGLISH HEALTH CHECK ALERTS */}
              {fiscalDiagnostics.alerts.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {fiscalDiagnostics.alerts.map((alert, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border flex items-start gap-3 ${
                        alert.level === 'danger'
                          ? 'bg-red-50/70 border-red-200 text-red-900'
                          : alert.level === 'warning'
                          ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                          : 'bg-teal-50/70 border-teal-200 text-teal-900'
                      }`}
                    >
                      {alert.level === 'danger' ? (
                        <ShieldAlert size={18} className="text-red-600 shrink-0 mt-0.5" />
                      ) : alert.level === 'warning' ? (
                        <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 size={18} className="text-teal-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-black tracking-wide">{alert.title}</p>
                        <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{alert.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* BUDGET SUMMARY TABLE */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none">
                <div className="px-6 py-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                  <div>
                    <h3 className="font-bold text-lg text-slate-800">Budget Summary: {activeState} State ({activeYear})</h3>
                    <p className="text-xs text-slate-500">Compare the early Draft, the Proposed budget, and the final Approved budget.</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead>
                      <tr>
                        <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider border-b border-slate-100 w-1/3">Budget Line Item</th>
                        <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">Draft</th>
                        <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">Proposed</th>
                        <th className="px-6 py-4 text-xs font-black text-teal-700 uppercase tracking-wider border-b-2 border-teal-500 bg-teal-50/30">Approved</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-sm">
                      <tr className="bg-slate-50/80"><td colSpan={4} className="px-6 py-3 text-xs font-black text-slate-500 uppercase tracking-widest">Income & Starting Cash</td></tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Opening Balance (Carried Over)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].openingBalance} onChange={(v) => handleBudgetChange(stage, 'openingBalance', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Federal Monthly Share (FAAC)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].faac} onChange={(v) => handleBudgetChange(stage, 'faac', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">State Taxes & Fees (IGR)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].igr} onChange={(v) => handleBudgetChange(stage, 'igr', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-slate-50/80"><td colSpan={4} className="px-6 py-3 text-xs font-black text-slate-500 uppercase tracking-widest">Day-to-Day Running Costs</td></tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Staff Salaries (Personnel)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].personnel} onChange={(v) => handleBudgetChange(stage, 'personnel', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-500 pl-10">Office & Service Running Costs</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].otherNonDebt} onChange={(v) => handleBudgetChange(stage, 'otherNonDebt', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-500 pl-10">Loan Repayments (Debt Service)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].debtService} onChange={(v) => handleBudgetChange(stage, 'debtService', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-slate-50/50">
                        <td className="px-6 py-4 font-bold text-slate-500 italic">Regular Surplus Moved to Projects</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className="px-6 py-2 text-right font-bold text-slate-500">
                            {formatCurrency(totals[stage].transferToCapital)}
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-slate-50/80"><td colSpan={4} className="px-6 py-3 text-xs font-black text-slate-500 uppercase tracking-widest">Building Projects & Grants</td></tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Aid and Grants</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].aidsAndGrants} onChange={(v) => handleBudgetChange(stage, 'aidsAndGrants', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Capital Fund Receipts (CDF)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].cdfReceipts} onChange={(v) => handleBudgetChange(stage, 'cdfReceipts', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr className="border-t border-slate-200">
                        <td className="px-6 py-5 font-black text-slate-800 text-base">Building Projects (Capital Spending)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].capitalExpenditure} onChange={(v) => handleBudgetChange(stage, 'capitalExpenditure', v)} readOnly={!isDataEntryMode} className="font-bold border-slate-300" />
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-slate-800 text-white shadow-inner">
                        <td className="px-6 py-5 font-black text-lg">Total Expected Income</td>
                        <td className="px-6 py-5 text-right font-bold">{formatCurrency(totals.draft.totalRevenue)}</td>
                        <td className="px-6 py-5 text-right font-bold">{formatCurrency(totals.proposed.totalRevenue)}</td>
                        <td className="px-6 py-5 text-right font-black text-teal-400 bg-slate-900/50">{formatCurrency(totals.approved.totalRevenue)}</td>
                      </tr>
                      <tr className="bg-slate-700 text-white">
                        <td className="px-6 py-5 font-black text-lg">Total Planned Spending</td>
                        <td className="px-6 py-5 text-right font-bold">{formatCurrency(totals.draft.totalExpenditure)}</td>
                        <td className="px-6 py-5 text-right font-bold">{formatCurrency(totals.proposed.totalExpenditure)}</td>
                        <td className="px-6 py-5 text-right font-black text-blue-300 bg-slate-900/50">{formatCurrency(totals.approved.totalExpenditure)}</td>
                      </tr>
                      <tr className="bg-white border-t-4 border-slate-800">
                        <td className="px-6 py-5 font-black text-slate-900 text-xl">Closing Balance</td>
                        <td className="px-6 py-5 text-right font-bold text-slate-600">{formatCurrency(totals.draft.closingBalance)}</td>
                        <td className="px-6 py-5 text-right font-bold text-slate-600">{formatCurrency(totals.proposed.closingBalance)}</td>
                        <td className={`px-6 py-5 text-right font-black text-xl ${totals.approved.closingBalance < 0 ? 'text-red-500' : 'text-teal-600'} bg-slate-50`}>{formatCurrency(totals.approved.closingBalance)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <TrendAnalysisBlock
                title="Multi-Year Budget vs Actual Spending"
                subtitle="See how much the state promised to spend each year compared to what was actually spent."
              />
            </div>
          )}

          {/* VIEW: MDA TRACKER */}
          {currentTab === 'mda_tracker' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow-sm flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-10"><LayoutDashboard size={48} /></div>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2 relative z-10">State Approved Budget</p>
                  <div className="relative z-10">
                    {isDataEntryMode ? (
                      <CurrencyInput
                        value={manualStateBudget}
                        onChange={setManualStateBudget}
                        className="!bg-slate-800/80 !border-slate-700 !text-white focus:!bg-slate-900 !py-1.5"
                      />
                    ) : (
                      <FigureDisplay label="" value={manualStateBudget} colorClass="text-white" />
                    )}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-5"><Database size={48} /></div>
                  <FigureDisplay
                    label="Total Ministry Budgets"
                    value={mdas.reduce((acc, curr) => acc + (curr.topAllocation || 0), 0)}
                    subLabel={manualStateBudget > 0 ? `${((mdas.reduce((a, c) => a + (c.topAllocation || 0), 0) / manualStateBudget) * 100).toFixed(1)}% of State Budget` : ''}
                  />
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-5"><TrendingUp size={48} /></div>
                  <FigureDisplay
                    label="Total Money Released"
                    value={mdas.reduce((acc, curr) => acc + (curr.topReleased || 0), 0)}
                    colorClass="text-teal-600"
                  />
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm flex flex-col justify-center relative overflow-hidden">
                  <div className="flex justify-between items-end mb-2 relative z-10">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Overall Release Rate</p>
                    <p className="text-xl font-bold text-slate-800">
                      {(() => {
                        const alloc = mdas.reduce((a, c) => a + (c.topAllocation || 0), 0);
                        const rel = mdas.reduce((a, c) => a + (c.topReleased || 0), 0);
                        return alloc > 0 ? Math.round((rel / alloc) * 100) : 0;
                      })()}%
                    </p>
                  </div>
                  <div className="relative z-10 w-full">
                    <ProgressBar
                      current={mdas.reduce((a, c) => a + (c.topReleased || 0), 0)}
                      total={mdas.reduce((a, c) => a + (c.topAllocation || 0), 0)}
                      colorClass="bg-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-black text-slate-800">Ministries, Departments & Agencies</h3>
                <button onClick={addMDA} className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm text-sm">
                  <PlusCircle size={18} /> Add Ministry
                </button>
              </div>

              {mdas.length === 0 ? (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                  <Database size={48} className="mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-500 font-medium text-lg">No Ministries or Agencies added yet.</p>
                  <p className="text-slate-400 text-sm mt-1">Click &quot;Add Ministry&quot; to track how much each sector receives.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {mdas.map((mda) => {
                    const perfPercent = mda.topAllocation > 0 ? (mda.topReleased / mda.topAllocation) * 100 : 0;

                    return (
                      <div key={mda.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                        <div className="p-6 bg-slate-50/50 flex flex-col lg:flex-row gap-6 justify-between lg:items-start border-b border-slate-200">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-12 h-12 bg-white text-slate-700 rounded-2xl flex items-center justify-center font-black text-xl shrink-0 shadow-sm border border-slate-200">
                              {mda.code}
                            </div>
                            <div className="flex-1">
                              {isDataEntryMode ? (
                                <select
                                  value={mda.name}
                                  onChange={(e) => updateMDA(mda.id, 'name', e.target.value)}
                                  className="w-full text-xl font-black text-slate-800 bg-transparent border-b-2 border-dashed border-slate-300 focus:border-teal-500 outline-none pb-1 appearance-none cursor-pointer"
                                >
                                  <option value="" disabled>Choose Ministry or Agency...</option>
                                  {KADUNA_MDAS.map(name => <option key={name} value={name}>{name}</option>)}
                                </select>
                              ) : (
                                <h4 className="text-xl font-black text-slate-800">{mda.name || "Unnamed Ministry"}</h4>
                              )}

                              <div className="flex flex-wrap items-center gap-2 mt-4">
                                <button onClick={() => toggleSection(mda.id, 'eco')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-eco`] ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
                                  {expandedSections[`${mda.id}-eco`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Salaries & Projects
                                </button>
                                <button onClick={() => toggleSection(mda.id, 'func')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-func`] ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-indigo-100'}`}>
                                  {expandedSections[`${mda.id}-func`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} By Function
                                </button>
                                <button onClick={() => toggleSection(mda.id, 'progList')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-progList`] ? 'bg-teal-700 text-white border-teal-700' : 'bg-teal-50 text-teal-700 border-teal-100 hover:bg-teal-100'}`}>
                                  {expandedSections[`${mda.id}-progList`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} By Programme
                                </button>
                                <button onClick={() => toggleSection(mda.id, 'cap')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-cap`] ? 'bg-amber-700 text-white border-amber-700' : 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100'}`}>
                                  {expandedSections[`${mda.id}-cap`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Capital Projects
                                </button>
                                {isDataEntryMode && (
                                  <button onClick={() => addProgramme(mda.id)} className="text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 bg-slate-900 text-white border-slate-900 hover:bg-slate-800 ml-auto shadow-sm">
                                    <PlusCircle size={14} /> Add Agency
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 lg:w-[55%]">
                            <div className="flex-1 min-w-[160px]">
                              <div className="flex justify-between items-end mb-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Approved Budget</label>
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${manualStateBudget > 0 ? 'text-teal-700 bg-teal-50 border-teal-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                                  {manualStateBudget > 0 ? ((mda.topAllocation / manualStateBudget) * 100).toFixed(1) : '0.0'}% of State
                                </span>
                              </div>
                              <CurrencyInput value={mda.topAllocation} onChange={(v) => updateMDA(mda.id, 'topAllocation', v)} readOnly={!isDataEntryMode} className="!py-2.5 text-base" />
                            </div>
                            <div className="flex-1 min-w-[160px]">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Money Released</label>
                              <CurrencyInput value={mda.topReleased} onChange={(v) => updateMDA(mda.id, 'topReleased', v)} readOnly={!isDataEntryMode} className="!py-2.5 text-base" />
                            </div>
                            <div className="w-16 text-right shrink-0 pt-4">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Rate</label>
                              <span className={`font-black text-xl ${perfPercent >= 70 ? 'text-teal-500' : perfPercent >= 40 ? 'text-amber-500' : 'text-red-500'}`}>
                                {Math.round(perfPercent)}%
                              </span>
                            </div>
                            {isDataEntryMode && (
                              <button onClick={() => setMdas(mdas.filter(m => m.id !== mda.id))} className="text-slate-300 hover:text-red-500 p-2 shrink-0 transition-colors mt-4">
                                <Trash2 size={20} />
                              </button>
                            )}
                          </div>
                        </div>

                        <ProgressBar current={mda.topReleased} total={mda.topAllocation} colorClass={perfPercent >= 70 ? 'bg-teal-500' : perfPercent >= 40 ? 'bg-amber-400' : 'bg-red-500'} />

                        {(expandedSections[`${mda.id}-eco`] || expandedSections[`${mda.id}-func`] || expandedSections[`${mda.id}-progList`] || expandedSections[`${mda.id}-cap`]) && (
                          <div className="flex flex-col gap-4 p-4 lg:p-6 bg-slate-50">
                            {expandedSections[`${mda.id}-eco`] && (
                              <EcoClassTable
                                allocation={mda.allocation}
                                released={mda.released}
                                onChange={(stage, field, value) => updateMdaEco(mda.id, stage, field, value)}
                                isDataEntryMode={isDataEntryMode}
                                parentAllocation={mda.topAllocation}
                              />
                            )}
                            {expandedSections[`${mda.id}-func`] && (
                              <DynamicClassificationTable
                                title="Spending by Function"
                                items={mda.expByFunction}
                                listKey="expByFunction"
                                mdaId={mda.id}
                                parentAllocation={mda.topAllocation}
                                onAdd={addDynamicItem}
                                onUpdate={updateDynamicItem}
                                onRemove={removeDynamicItem}
                                isDataEntryMode={isDataEntryMode}
                              />
                            )}
                            {expandedSections[`${mda.id}-progList`] && (
                              <DynamicClassificationTable
                                title="Spending by Programme"
                                items={mda.expByProgramme}
                                listKey="expByProgramme"
                                mdaId={mda.id}
                                parentAllocation={mda.topAllocation}
                                onAdd={addDynamicItem}
                                onUpdate={updateDynamicItem}
                                onRemove={removeDynamicItem}
                                isDataEntryMode={isDataEntryMode}
                              />
                            )}
                            {expandedSections[`${mda.id}-cap`] && (
                              <DynamicClassificationTable
                                title="Major Capital Projects"
                                items={mda.sectorCapital}
                                onInspect={onInspect && !sample ? item => onInspect({ title: item.name, state: activeState, year: activeYear, amount: item.allocation, released: item.released, location: item.location, ministry: mda.name }) : undefined}
                                listKey="sectorCapital"
                                mdaId={mda.id}
                                parentAllocation={mda.topAllocation}
                                onAdd={addDynamicItem}
                                onUpdate={updateDynamicItem}
                                onRemove={removeDynamicItem}
                                isDataEntryMode={isDataEntryMode}
                              />
                            )}
                          </div>
                        )}

                        {mda.programmes.length > 0 && (
                          <div className="p-5 bg-white border-t border-slate-200">
                            <div className="flex justify-between items-center mb-4 px-2">
                              <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest">Departments & Sub-Agencies</h5>
                            </div>

                            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50 divide-y divide-slate-200">
                              {mda.programmes.map((prog) => {
                                const progPerf = prog.topAllocation > 0 ? (prog.topReleased / prog.topAllocation) * 100 : 0;

                                return (
                                  <div key={prog.id} className="flex flex-col p-4 transition-all hover:bg-white relative">
                                    <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 w-full">
                                      <div className="flex items-center gap-3 flex-1 w-full">
                                        <span className="text-xs font-black bg-slate-200 text-slate-600 w-8 h-8 flex items-center justify-center rounded-lg shadow-inner shrink-0">{prog.code}</span>
                                        {isDataEntryMode ? (
                                          <input
                                            type="text"
                                            value={prog.name}
                                            onChange={(e) => updateProgramme(mda.id, prog.id, 'name', e.target.value)}
                                            className="flex-1 text-sm font-bold text-slate-700 bg-transparent border-b border-dashed border-slate-300 focus:border-teal-500 outline-none pb-1 placeholder:text-slate-400"
                                            placeholder="Department or Agency name..."
                                          />
                                        ) : (
                                          <span className="flex-1 text-sm font-bold text-slate-700">{prog.name || "Unnamed Agency"}</span>
                                        )}
                                        <button onClick={() => toggleProg(prog.id)} className={`ml-2 flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-md transition-colors shadow-sm shrink-0 ${expandedProgs[prog.id] ? 'bg-slate-800 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                                          {expandedProgs[prog.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Breakdown
                                        </button>
                                      </div>
                                      <div className="flex items-end gap-3 w-full lg:w-auto mt-3 lg:mt-0">
                                        <div className="w-36 flex flex-col gap-1">
                                          <div className="flex justify-between items-end">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest hidden lg:block">Budget</label>
                                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${mda.topAllocation > 0 ? 'text-indigo-700 bg-indigo-50 border-indigo-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`}>
                                              {mda.topAllocation > 0 ? ((prog.topAllocation / mda.topAllocation) * 100).toFixed(1) : '0.0'}% of Ministry
                                            </span>
                                          </div>
                                          <CurrencyInput value={prog.topAllocation} onChange={(v) => updateProgramme(mda.id, prog.id, 'topAllocation', v)} readOnly={!isDataEntryMode} className="text-sm py-1.5 rounded-lg" />
                                        </div>
                                        <div className="w-36 flex flex-col gap-1">
                                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest hidden lg:block">Released</label>
                                          <CurrencyInput value={prog.topReleased} onChange={(v) => updateProgramme(mda.id, prog.id, 'topReleased', v)} readOnly={!isDataEntryMode} className="text-sm py-1.5 rounded-lg" />
                                        </div>
                                        <div className="w-16 text-right pb-1.5">
                                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Rate</span>
                                          <span className="text-xs font-black text-slate-500">{Math.round(progPerf)}%</span>
                                        </div>
                                        {isDataEntryMode && (
                                          <button onClick={() => updateMDA(mda.id, 'programmes', mda.programmes.filter(p => p.id !== prog.id))} className="text-slate-300 hover:text-red-500 ml-2 pb-1.5">
                                            <Trash2 size={16} />
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {expandedProgs[prog.id] && (
                                      <div className="mt-4 pt-4 border-t border-slate-200 border-dashed">
                                        <EcoClassTable
                                          allocation={prog.allocation}
                                          released={prog.released}
                                          onChange={(stage, field, value) => updateProgrammeEco(mda.id, prog.id, stage, field, value)}
                                          isDataEntryMode={isDataEntryMode}
                                          parentAllocation={prog.topAllocation}
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <TrendAnalysisBlock
                title="Multi-Year Ministry Spending Context"
                subtitle="Compare overall state budget growth alongside your ministry figures."
              />
            </div>
          )}

          {/* VIEW: CHART ANALYTICS */}
          {currentTab === 'chart_analytics' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div>
                  <h3 className="text-xl font-black text-slate-800">Visual Charts Board</h3>
                  <p className="text-sm text-slate-500">All pie charts show direct labels on every slice. Toggle legends on or off on any card.</p>
                </div>
                <button
                  onClick={() => setShowChartModal(true)}
                  className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl shrink-0 text-sm"
                >
                  <PlusCircle size={19} className="text-teal-400" /> New Chart
                </button>
              </div>

              {analyticsCharts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border-2 border-dashed border-slate-200 rounded-[40px] text-center px-12">
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                    <BarChart3 size={40} className="text-slate-300" />
                  </div>
                  <h4 className="text-lg font-black text-slate-800">Your chart board is empty</h4>
                  <p className="text-slate-500 max-w-sm mt-2">Click &quot;New Chart&quot; to add pie charts, bar charts, or ministry comparisons.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
                  {analyticsCharts.map(chart => (
                    <AnalyticsChartCard
                      key={chart.id}
                      chart={chart}
                      trendData={trendData}
                      onRemove={() => removeAnalyticsChart(chart.id)}
                      onToggleLegend={() => toggleChartLegend(chart.id)}
                      onExpand={() => setFullscreenChart(chart)}
                      displayedYears={displayedTrendYears}
                      mdas={mdas}
                      budgetData={budgetData}
                      totals={totals}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="h-28"></div>

          {showChartModal && (
            <ChartConfigModal
              onClose={() => setShowChartModal(false)}
              onAdd={addAnalyticsChart}
            />
          )}

          {showDownloadModal && (
            <DownloadReportModal
              onClose={() => setShowDownloadModal(false)}
              onDownload={downloadSelectedReport}
              orgName={orgName}
              setOrgName={setOrgName}
              orgLogo={orgLogo}
              setOrgLogo={setOrgLogo}
              activeState={activeState}
              activeYear={activeYear}
            />
          )}

          {showVerifyModal && (
            <VerifyDataModal
              onClose={() => setShowVerifyModal(false)}
              onRetry={verifyBudgetOnline}
              loading={verifyLoading}
              result={verifyResult}
              error={verifyError}
              activeState={activeState}
              activeYear={activeYear}
              enteredBudget={totals.approved.totalExpenditure || manualStateBudget}
            />
          )}

          {fullscreenChart && (
            <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[70] flex items-center justify-center p-4 md:p-10">
              <div className="bg-white w-full max-w-5xl rounded-[32px] shadow-2xl p-6 md:p-8 flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <span className="px-2.5 py-1 bg-slate-100 text-[10px] font-black text-slate-500 rounded-lg uppercase tracking-widest">
                      {fullscreenChart.type} | {fullscreenChart.metric.replace(/_/g, ' ')}
                    </span>
                    <h3 className="text-2xl font-black text-slate-900 mt-1">{fullscreenChart.title}</h3>
                  </div>
                  <button
                    onClick={() => setFullscreenChart(null)}
                    className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="flex-1 min-h-[420px]">
                  <AnalyticsChartVisual
                    chart={fullscreenChart}
                    trendData={trendData}
                    displayedYears={displayedTrendYears}
                    mdas={mdas}
                    budgetData={budgetData}
                    totals={totals}
                    height={420}
                  />
                </div>
              </div>
            </div>
          )}

          {/* FLOATING REPORT & STORYTELLER BUTTON */}
          <button
            onClick={() => setAiPanelOpen(true)}
            title="Open Plain-Language Budget Report Assistant"
            className="fixed bottom-8 right-8 bg-slate-900 text-white px-5 py-4 rounded-full shadow-2xl hover:scale-105 transition-transform flex items-center gap-2.5 group z-40 print:hidden border-4 border-white"
          >
            <Sparkles size={22} className="text-teal-400 group-hover:rotate-12 transition-transform" />
            <span className="font-black text-sm hidden sm:inline">Budget Report Assistant</span>
          </button>
        </main>
      )}

      {/* PLAIN-LANGUAGE REPORT & ADVOCACY DRAWER */}
      {aiPanelOpen && (
        <div className="fixed inset-0 bg-slate-900/25 backdrop-blur-sm z-50 flex justify-end">
          <aside className="w-full md:w-[500px] bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
            <div className="bg-slate-900 text-white p-6 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-slate-800 rounded-xl"><Sparkles size={22} className="text-teal-400" /></div>
                <div>
                  <h3 className="font-black text-lg leading-tight">Budget Report Assistant</h3>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowKeyInput(!showKeyInput)}
                  title="Optional Gemini API Key"
                  className="text-slate-400 hover:text-teal-400 bg-slate-800 p-2 rounded-xl transition-colors"
                >
                  <KeyRound size={18} />
                </button>
                <button onClick={() => setAiPanelOpen(false)} className="text-slate-400 hover:text-white bg-slate-800 p-2 rounded-xl transition-colors">
                  <X size={20} />
                </button>
              </div>
            </div>

            {showKeyInput && (
              <div className="px-6 py-4 bg-slate-800 text-white border-b border-slate-700 shrink-0">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">
                  Optional Gemini API key (stored for this tab session)
                </label>
                <input
                  type="password"
                  value={userApiKey}
                  onChange={(e) => saveApiKey(e.target.value)}
                  placeholder="Leave blank to use the built-in plain-English writer"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white outline-none focus:border-teal-400"
                />
              </div>
            )}

            <div className="p-5 border-b border-slate-100 bg-slate-50 shrink-0">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">Choose Report Section</p>
              <div className="flex bg-slate-200/60 p-1.5 rounded-2xl">
                <button
                  onClick={() => setAiMode('explanation')}
                  className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${aiMode === 'explanation' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Objective Data
                </button>
                <button
                  onClick={() => setAiMode('advocacy')}
                  className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${aiMode === 'advocacy' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Advocacy Brief
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
              {activeStoryText ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm leading-relaxed whitespace-pre-wrap text-sm text-slate-700">
                  {activeStoryText}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center px-8 opacity-70">
                  <FileText size={48} className="text-slate-300 mb-4" />
                  <p className="text-slate-600 font-semibold">
                    Click below to write a clear, human-friendly summary for {activeState ? `${activeState} State` : 'your workspace'}.
                  </p>
                </div>
              )}
            </div>

            <div className="p-5 bg-white border-t border-slate-200 shrink-0 space-y-2.5">
              <button
                onClick={invokeStoryteller}
                disabled={aiLoading}
                className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-colors shadow-lg"
              >
                {aiLoading ? (
                  <><Activity size={18} className="animate-spin text-teal-400" /> Writing Report...</>
                ) : (
                  <><Sparkles size={18} className="text-teal-400" /> Write {aiMode === 'explanation' ? 'Objective Data Summary' : 'Advocacy Brief'}</>
                )}
              </button>

              <button
                onClick={() => {
                  setAiPanelOpen(false);
                  setShowDownloadModal(true);
                }}
                className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <FileDown size={18} /> Download Report (Add Logo & Choose)
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function ChartConfigModal({ onClose, onAdd }) {
  const [config, setConfig] = useState({
    title: '',
    type: 'pie',
    metric: 'revenue_mix',
    showLegend: false,
    selectedMdaId: ''
  });

  const CHART_TYPES = [
    { id: 'pie', label: 'Labeled Pie', icon: PieChart },
    { id: 'bar', label: 'Bar Chart', icon: BarChart3 },
    { id: 'area', label: 'Area Chart', icon: AreaChart },
    { id: 'line', label: 'Line Trend', icon: LineChart },
    { id: 'composed', label: 'Composed', icon: TrendingUp },
    { id: 'comparison', label: 'Progress Bars', icon: Layers }
  ];

  const METRICS = [
    { id: 'revenue_mix', label: 'Where the State Gets Its Money' },
    { id: 'expenditure_split', label: 'How the State Spends Its Money' },
    { id: 'budget_vs_actual', label: 'Multi-Year Budget vs Actual Spending' },
    { id: 'stage_variance', label: 'Draft vs Proposed vs Approved' },
    { id: 'mda_comparison', label: 'Ministry Budgets vs Money Released' },
    { id: 'mda_execution', label: 'Ministry Release Leaderboard (%)' },
    { id: 'total_revenue', label: 'Approved Budget Over Time' },
    { id: 'total_expenditure', label: 'Actual Spending Over Time' }
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[60] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 p-6 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <PieChart className="text-teal-400" size={24} />
            <h3 className="font-black text-xl">Create a New Chart</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X /></button>
        </div>

        <div className="p-6 md:p-8 space-y-6 overflow-y-auto">
          <div>
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">Chart Title</label>
            <input
              type="text"
              placeholder="e.g. Where Kaduna State Gets Its Money"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none font-bold"
              value={config.title}
              onChange={e => setConfig({ ...config, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">Chart Style</label>
              <div className="grid grid-cols-2 gap-2">
                {CHART_TYPES.map(t => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setConfig({ ...config, type: t.id, showLegend: t.id !== 'pie' })}
                      className={`px-3 py-2.5 text-xs font-bold rounded-xl border text-left flex items-center justify-between transition-all ${config.type === t.id ? 'bg-teal-50 border-teal-500 text-teal-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                    >
                      <span>{t.label}</span>
                      <Icon size={14} />
                    </button>
                  );
                })}
              </div>

              {/* OPTIONAL LEGEND SWITCH */}
              <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">Show Legend</p>
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, showLegend: !config.showLegend })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors ${config.showLegend ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600'}`}
                >
                  {config.showLegend ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">What to Show</label>
              <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-1">
                {METRICS.map(m => (
                  <button
                    key={m.id}
                    onClick={() => setConfig({ ...config, metric: m.id })}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border text-left transition-all ${config.metric === m.id ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            disabled={!config.title}
            onClick={() => onAdd(config)}
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-base shadow-xl hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add Chart to Board
          </button>
        </div>
      </div>
    </div>
  );
}

function AnalyticsChartVisual({ chart, trendData, displayedYears, mdas, budgetData, totals, height = 270 }) {
  const showLegend = Boolean(chart.showLegend);

  // 1. Revenue Mix
  if (chart.metric === 'revenue_mix') {
    const app = budgetData.approved;
    const data = [
      { name: 'Federal Share', value: app.faac || 0 },
      { name: 'State Taxes', value: app.igr || 0 },
      { name: 'Aid & Grants', value: app.aidsAndGrants || 0 },
      { name: 'Capital Funds', value: app.cdfReceipts || 0 },
      { name: 'Carried Over', value: app.openingBalance || 0 }
    ].filter(d => d.value > 0);

    if (data.length === 0) {
      return <EmptyChartState message="Enter Approved Income numbers in State Summary to view this chart." />;
    }

    if (chart.type === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <RechartsPieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="44%"
              outerRadius="70%"
              paddingAngle={3}
              label={renderPieLabel}
              labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
            >
              {data.map((_, i) => <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />)}
            </Pie>
            <Tooltip formatter={(v) => formatCurrency(v)} />
            {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          </RechartsPieChart>
        </ResponsiveContainer>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
          <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
          <Tooltip formatter={(v) => formatCurrency(v)} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Bar dataKey="value" name="Approved Amount" fill="#0d9488" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 2. Expenditure Split
  if (chart.metric === 'expenditure_split') {
    const app = budgetData.approved;
    const data = [
      { name: 'Building Projects', value: app.capitalExpenditure || 0 },
      { name: 'Staff Salaries', value: app.personnel || 0 },
      { name: 'Daily Running', value: app.otherNonDebt || 0 },
      { name: 'Loan Repayment', value: app.debtService || 0 }
    ].filter(d => d.value > 0);

    if (data.length === 0) {
      return <EmptyChartState message="Enter Approved Spending numbers in State Summary to view this chart." />;
    }

    if (chart.type === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <RechartsPieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="44%"
              outerRadius="70%"
              paddingAngle={3}
              label={renderPieLabel}
              labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
            >
              {data.map((_, i) => <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />)}
            </Pie>
            <Tooltip formatter={(v) => formatCurrency(v)} />
            {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          </RechartsPieChart>
        </ResponsiveContainer>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
          <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
          <Tooltip formatter={(v) => formatCurrency(v)} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Bar dataKey="value" name="Approved Amount" fill="#4f46e5" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 3. Stage Variance
  if (chart.metric === 'stage_variance') {
    const data = [
      { stage: 'Draft', revenue: totals.draft.totalRevenue, expenditure: totals.draft.totalExpenditure, capex: budgetData.draft.capitalExpenditure },
      { stage: 'Proposed', revenue: totals.proposed.totalRevenue, expenditure: totals.proposed.totalExpenditure, capex: budgetData.proposed.capitalExpenditure },
      { stage: 'Approved', revenue: totals.approved.totalRevenue, expenditure: totals.approved.totalExpenditure, capex: budgetData.approved.capitalExpenditure }
    ];

    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="stage" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
          <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
          <Tooltip formatter={(v) => formatCurrency(v)} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Bar dataKey="revenue" name="Expected Income" fill="#0d9488" radius={[6, 6, 0, 0]} />
          <Bar dataKey="expenditure" name="Planned Spending" fill="#0f172a" radius={[6, 6, 0, 0]} />
          <Bar dataKey="capex" name="Building Projects" fill="#4f46e5" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 4. MDA Comparison
  if (chart.metric === 'mda_comparison') {
    const data = mdas.slice(0, 8).map(m => ({
      name: (m.name || `Ministry ${m.code}`).slice(0, 18),
      fullName: m.name || `Ministry ${m.code}`,
      allocation: m.topAllocation || 0,
      released: m.topReleased || 0
    }));

    if (data.length === 0) {
      return <EmptyChartState message="Add ministries in the Ministry Budgets tab to compare them here." />;
    }

    if (chart.type === 'comparison') {
      const total = data.reduce((a, b) => a + b.allocation, 0);
      return (
        <div className="space-y-3 pt-2 max-h-[260px] overflow-y-auto pr-1">
          {data.map((m, idx) => {
            const allocPct = total > 0 ? (m.allocation / total) * 100 : 0;
            const relPct = m.allocation > 0 ? Math.min(100, (m.released / m.allocation) * 100) : 0;
            return (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-slate-700 truncate max-w-[58%]">{m.fullName}</span>
                  <span className="text-slate-900">
                    {formatShortCurrency(m.released)} / {formatShortCurrency(m.allocation)} ({Math.round(relPct)}%)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full transition-all duration-500" style={{ width: `${allocPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} />
          <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
          <Tooltip formatter={(v) => formatCurrency(v)} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Bar dataKey="allocation" name="Approved" fill="#4f46e5" radius={[6, 6, 0, 0]} />
          <Bar dataKey="released" name="Released" fill="#0d9488" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 5. MDA Execution Leaderboard
  if (chart.metric === 'mda_execution') {
    const data = mdas
      .filter(m => m.topAllocation > 0)
      .map(m => ({
        name: (m.name || `Ministry ${m.code}`).slice(0, 18),
        execution: Number(((m.topReleased / m.topAllocation) * 100).toFixed(1))
      }))
      .sort((a, b) => b.execution - a.execution);

    if (data.length === 0) {
      return <EmptyChartState message="Enter ministry budgets and releases to see the leaderboard." />;
    }

    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 20, left: 16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: '#334155' }} width={115} />
          <Tooltip formatter={(v) => [`${v}%`, 'Released %']} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Bar dataKey="execution" name="Released %" fill="#0d9488" radius={[0, 8, 8, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 6. Multi-Year Time Series
  if (displayedYears.length === 0) {
    return <EmptyChartState message="Pick a year range in State Summary to view multi-year trends." />;
  }

  const series = displayedYears.map(y => {
    const approved = trendData[y]?.approved || 0;
    const performance = trendData[y]?.performance || 0;
    return {
      year: String(y),
      approved,
      performance,
      value: chart.metric === 'total_expenditure' ? performance : approved,
      execRate: approved > 0 ? Number(((performance / approved) * 100).toFixed(1)) : 0
    };
  });

  if (chart.metric === 'budget_vs_actual' || chart.type === 'composed') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={series} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="year" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
          <YAxis yAxisId="left" tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 120]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10, fill: '#4f46e5' }} width={40} />
          <Tooltip formatter={(v, name) => name === 'Spent %' ? [`${v}%`, name] : [formatCurrency(v), name]} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Bar yAxisId="left" dataKey="approved" name="Approved" fill="#0d9488" radius={[6, 6, 0, 0]} />
          <Bar yAxisId="left" dataKey="performance" name="Actual Spending" fill="#0f172a" radius={[6, 6, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey="execRate" name="Spent %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    );
  }

  if (chart.type === 'area') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <RechartsAreaChart data={series} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="year" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
          <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
          <Tooltip formatter={(v) => formatCurrency(v)} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Area type="monotone" dataKey="value" name={chart.title} stroke="#0d9488" fill="#0d9488" fillOpacity={0.18} strokeWidth={3} />
        </RechartsAreaChart>
      </ResponsiveContainer>
    );
  }

  if (chart.type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <RechartsLineChart data={series} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="year" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
          <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
          <Tooltip formatter={(v) => formatCurrency(v)} />
          {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
          <Line type="monotone" dataKey="value" name={chart.title} stroke="#4f46e5" strokeWidth={3} dot={{ r: 4, fill: '#4f46e5' }} />
        </RechartsLineChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={series} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="year" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
        <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 11, fill: '#64748b' }} width={66} />
        <Tooltip formatter={(v) => formatCurrency(v)} />
        {showLegend && <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />}
        <Bar dataKey="value" name={chart.title} fill="#0f172a" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function EmptyChartState({ message }) {
  return (
    <div className="h-[240px] flex items-center justify-center text-slate-400 text-xs italic p-6 text-center border-2 border-dashed border-slate-100 rounded-2xl">
      {message}
    </div>
  );
}

function AnalyticsChartCard({ chart, trendData, onRemove, onToggleLegend, onExpand, displayedYears, mdas, budgetData, totals }) {
  return (
    <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm p-6 flex flex-col hover:shadow-md transition-shadow group relative overflow-hidden">
      <div className="flex justify-between items-start gap-2 mb-3 relative z-10">
        <div>
          <span className="px-2 py-1 bg-slate-100 text-[10px] font-black text-slate-500 rounded-lg uppercase tracking-widest mb-2 inline-block">
            {chart.type} | {chart.metric.replace(/_/g, ' ')}
          </span>
          <h4 className="text-lg font-black text-slate-800 leading-tight">{chart.title}</h4>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {chart.type !== 'comparison' && (
            <button
              onClick={onToggleLegend}
              title="Toggle Legend On or Off"
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 ${chart.showLegend ? 'bg-teal-50 border-teal-200 text-teal-700' : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'}`}
            >
              {chart.showLegend ? <Eye size={12} /> : <EyeOff size={12} />}
              Legend
            </button>
          )}
          <button onClick={onExpand} title="Expand Chart" className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-colors">
            <Maximize2 size={16} />
          </button>
          <button onClick={onRemove} title="Remove Chart" className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 relative min-h-[270px]">
        <AnalyticsChartVisual
          chart={chart}
          trendData={trendData}
          displayedYears={displayedYears}
          mdas={mdas}
          budgetData={budgetData}
          totals={totals}
          height={270}
        />
      </div>
    </div>
  );
}

// --- DOWNLOAD & BRAND REPORT MODAL ---
function DownloadReportModal({ onClose, onDownload, orgName, setOrgName, orgLogo, setOrgLogo, activeState, activeYear }) {
  const [selectedType, setSelectedType] = useState('full');
  const logoInputRef = useRef(null);

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setOrgLogo(evt.target.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const OPTIONS = [
    {
      id: 'full',
      title: 'Full Report',
      desc: 'Summary cards, plain-English overview, advocacy brief, all visual charts, and ministry table.'
    },
    {
      id: 'advocacy',
      title: 'Advocacy Brief',
      desc: 'Summary cards, citizen and policy advocacy brief, and key visual charts.'
    },
    {
      id: 'analysis',
      title: 'Data Analysis',
      desc: 'Summary cards, objective data breakdown, visual charts, and ministry summary table.'
    }
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[65] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-[32px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 p-6 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <FileDown className="text-teal-400" size={24} />
            <div>
              <h3 className="font-black text-xl leading-tight">Download Report</h3>
              <p className="text-xs text-slate-400 mt-0.5">{activeState} State ({activeYear})</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X /></button>
        </div>

        <div className="p-6 md:p-7 space-y-6 overflow-y-auto">
          {/* ORGANIZATION BRANDING */}
          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Organization Branding (Optional)</label>
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Organization or Ministry Name"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-sm font-bold"
            />

            <input ref={logoInputRef} type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            <div className="flex items-center gap-3">
              {orgLogo ? (
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 border border-slate-200 rounded-2xl w-full justify-between">
                  <div className="flex items-center gap-3">
                    <img src={orgLogo} alt="Organization Logo" className="h-11 max-w-[120px] object-contain bg-white p-1.5 rounded-lg border border-slate-200" />
                    <span className="text-xs font-bold text-teal-700">Logo ready for report header</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrgLogo('')}
                      className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="w-full py-3.5 px-4 border-2 border-dashed border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 rounded-2xl flex items-center justify-center gap-2 text-xs font-bold text-slate-600 transition-all"
                >
                  <ImagePlus size={17} className="text-teal-600" />
                  Upload Organization Logo (PNG, JPG, SVG)
                </button>
              )}
            </div>
          </div>

          {/* SELECT WHAT TO DOWNLOAD */}
          <div className="space-y-2.5">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Choose What to Download</label>
            {OPTIONS.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedType(opt.id)}
                className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 ${selectedType === opt.id ? 'bg-teal-50 border-teal-500 ring-1 ring-teal-500' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
              >
                <div>
                  <p className={`text-sm font-black ${selectedType === opt.id ? 'text-teal-900' : 'text-slate-800'}`}>{opt.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{opt.desc}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${selectedType === opt.id ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300'}`}>
                  {selectedType === opt.id && <CheckCircle2 size={14} />}
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onDownload(selectedType)}
            className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm shadow-xl transition-all flex items-center justify-center gap-2"
          >
            <FileDown size={18} className="text-teal-400" />
            Download {OPTIONS.find(o => o.id === selectedType)?.title}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- LIVE INTERNET DATA EXTRACTION & COMPARISON MODAL ---
function VerifyDataModal({ onClose, onRetry, loading, result, error, activeState, activeYear }) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[65] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-[32px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 p-6 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-teal-400" size={24} />
            <div>
              <h3 className="font-black text-xl leading-tight">Online Data Verification</h3>
              <p className="text-xs text-slate-400 mt-0.5">Comparing your figures against published public records for {activeState} State ({activeYear})</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X /></button>
        </div>

        <div className="p-6 md:p-7 space-y-5 overflow-y-auto">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Activity size={36} className="animate-spin text-teal-600 mb-3" />
              <p className="text-sm font-bold text-slate-700">Extracting and comparing official figures...</p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-start gap-2.5">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result && !loading && (
            <>
              <div className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                result.overallStatus === 'verified'
                  ? 'bg-teal-50 border-teal-200 text-teal-900'
                  : result.overallStatus === 'close'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : result.overallStatus === 'mismatch'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}>
                <div className="flex items-start gap-3">
                  {result.overallStatus === 'verified' ? (
                    <CheckCircle2 size={20} className="text-teal-600 shrink-0 mt-0.5" />
                  ) : result.overallStatus === 'mismatch' ? (
                    <ShieldAlert size={20} className="text-red-600 shrink-0 mt-0.5" />
                  ) : (
                    <Globe size={20} className="text-indigo-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider">
                      {result.overallStatus === 'verified'
                        ? 'Data Verified'
                        : result.overallStatus === 'close'
                        ? 'Mostly Matching'
                        : result.overallStatus === 'mismatch'
                        ? 'Differences Detected'
                        : 'No Published Figures Yet'}
                    </p>
                    <p className="text-sm mt-1 leading-relaxed">{result.summary}</p>
                    {result.source && (
                      <p className="text-xs font-semibold opacity-75 mt-1.5">Reference: {result.source}{result.sourceUrl && <> · <a className="underline" href={result.sourceUrl} target="_blank" rel="noreferrer">Open government source</a></>}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={onRetry}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  Re-check
                </button>
              </div>

              {result.comparisons && result.comparisons.length > 0 && (
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead className="bg-slate-50 text-slate-500 text-[11px] font-black uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4 border-b border-slate-200">Budget Item</th>
                          <th className="py-3 px-4 border-b border-slate-200 text-right">Your Figure</th>
                          <th className="py-3 px-4 border-b border-slate-200 text-right">Published Figure</th>
                          <th className="py-3 px-4 border-b border-slate-200 text-right">Difference</th>
                          <th className="py-3 px-4 border-b border-slate-200 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.comparisons.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <th scope="row" className="py-3 px-4 text-left font-bold text-slate-800">
                              {row.label}
                              {row.citation ? (
                                <a href={row.citation.url} target="_blank" rel="noreferrer"
                                  className="mt-1 block text-xs font-medium text-teal-800 underline"
                                  aria-label={'Budget source, PDF page ' + row.citation.page + ' for ' + row.label}>
                                  {row.citation.opensPdfPage ? 'PDF page ' : 'Download document, then read PDF page '}{row.citation.page}
                                </a>
                              ) : <span className="mt-1 block text-xs font-normal text-slate-600">Page citation unavailable</span>}
                            </th>
                            <td className="py-3 px-4 text-right font-semibold text-slate-700">{formatShortCurrency(row.entered)}</td>
                            <td className="py-3 px-4 text-right font-semibold text-slate-900">{formatShortCurrency(row.verified)}</td>
                            <td className={`py-3 px-4 text-right font-bold ${row.status === 'match' ? 'text-teal-600' : row.status === 'close' ? 'text-amber-600' : 'text-red-600'}`}>
                              {row.difference === 0 ? '₦0' : `${row.difference > 0 ? '+' : ''}${formatShortCurrency(row.difference)} (${row.variancePct > 0 ? '+' : ''}${row.variancePct}%)`}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                                row.status === 'match'
                                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                  : row.status === 'close'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}>
                                {row.status === 'match' ? 'Match' : row.status === 'close' ? 'Close' : row.status === 'missing' ? 'Missing' : 'Differs'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
