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
  RotateCcw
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

// --- CONFIG & CONSTANTS ---
const ENV_GEMINI_KEY = import.meta.env?.VITE_GEMINI_API_KEY || "";
const STORAGE_KEY = "naijabudget_pro_workspace_v1";

const CHART_PALETTE = [
  "#0d9488", // teal-600
  "#4f46e5", // indigo-600
  "#0f172a", // slate-900
  "#f59e0b", // amber-500
  "#06b6d4", // cyan-500
  "#ec4899", // pink-500
  "#8b5cf6", // violet-500
  "#10b981"  // emerald-500
];

const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River",
  "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano",
  "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun",
  "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
];

const FISCAL_YEARS = Array.from({ length: 21 }, (_, i) => 2020 + i);

const KADUNA_MDAS = [
  "Justice / Attorney General",
  "Finance",
  "Education",
  "Health",
  "Local Government Affairs",
  "Housing and Urban Development",
  "Human Services and Social Development",
  "Sports Development",
  "Public Works and Infrastructure",
  "Planning and Budget Commission",
  "Environment & Natural Resources",
  "Agriculture",
  "Business, Innovation & Technology",
  "Internal Security and Home Affairs",
  "Youth Development"
];

const INITIAL_BUDGET = {
  openingBalance: 0,
  faac: 0,
  igr: 0,
  personnel: 0,
  otherNonDebt: 0,
  debtService: 0,
  aidsAndGrants: 0,
  cdfReceipts: 0,
  capitalExpenditure: 0
};

const INITIAL_ECO_CLASS = {
  personnel: 0,
  overhead: 0,
  otherRecurrent: 0,
  capital: 0
};

// --- SAMPLE DATASETS FOR INSTANT EXPLORATION ---
const SAMPLE_DATASETS = {
  kaduna_2025: {
    activeState: "Kaduna",
    activeYear: "2025",
    manualStateBudget: 790439000000,
    trendStartYear: 2021,
    trendEndYear: 2025,
    budgetData: {
      draft: {
        openingBalance: 18500000000,
        faac: 255000000000,
        igr: 112000000000,
        personnel: 84000000000,
        otherNonDebt: 98000000000,
        debtService: 52000000000,
        aidsAndGrants: 68000000000,
        cdfReceipts: 295000000000,
        capitalExpenditure: 515000000000
      },
      proposed: {
        openingBalance: 21200000000,
        faac: 268000000000,
        igr: 120000000000,
        personnel: 86500000000,
        otherNonDebt: 102000000000,
        debtService: 55000000000,
        aidsAndGrants: 74000000000,
        cdfReceipts: 307239000000,
        capitalExpenditure: 546939000000
      },
      approved: {
        openingBalance: 21200000000,
        faac: 271400000000,
        igr: 122800000000,
        personnel: 87400000000,
        otherNonDebt: 104600000000,
        debtService: 55200000000,
        aidsAndGrants: 75039000000,
        cdfReceipts: 300000000000,
        capitalExpenditure: 543239000000
      }
    },
    trendData: {
      2021: { approved: 246667000000, performance: 194800000000 },
      2022: { approved: 278580000000, performance: 229100000000 },
      2023: { approved: 376450000000, performance: 298400000000 },
      2024: { approved: 458271000000, performance: 378900000000 },
      2025: { approved: 790439000000, performance: 562100000000 }
    },
    mdas: [
      {
        id: "mda-sample-1",
        code: "1",
        name: "Education",
        topAllocation: 206600000000,
        topReleased: 162400000000,
        allocation: { personnel: 42000000000, overhead: 18600000000, otherRecurrent: 8000000000, capital: 138000000000 },
        released: { personnel: 39800000000, overhead: 14200000000, otherRecurrent: 6400000000, capital: 102000000000 },
        programmes: [
          {
            id: "prog-sample-1a",
            code: "1a",
            name: "Kaduna State Universal Basic Education Board (SUBEB)",
            topAllocation: 92000000000,
            topReleased: 75400000000,
            allocation: { personnel: 24000000000, overhead: 8000000000, otherRecurrent: 4000000000, capital: 56000000000 },
            released: { personnel: 22800000000, overhead: 6800000000, otherRecurrent: 3200000000, capital: 42600000000 }
          },
          {
            id: "prog-sample-1b",
            code: "1b",
            name: "Kaduna State University (KASU)",
            topAllocation: 38500000000,
            topReleased: 29200000000,
            allocation: { personnel: 12000000000, overhead: 5500000000, otherRecurrent: 2000000000, capital: 19000000000 },
            released: { personnel: 11400000000, overhead: 4100000000, otherRecurrent: 1500000000, capital: 12200000000 }
          }
        ],
        expByFunction: [
          { id: "ef-1", name: "Primary & Basic Education", allocation: 92000000000, released: 75400000000 },
          { id: "ef-2", name: "Secondary & Technical Schools", allocation: 68400000000, released: 51200000000 }
        ],
        expByProgramme: [
          { id: "ep-1", name: "School Infrastructure Rehabilitation", allocation: 82000000000, released: 61000000000 }
        ],
        sectorCapital: [
          { id: "sc-1", name: "STEM Laboratories & Digital Classrooms", allocation: 44000000000, released: 31500000000 }
        ]
      },
      {
        id: "mda-sample-2",
        code: "2",
        name: "Health",
        topAllocation: 127000000000,
        topReleased: 96800000000,
        allocation: { personnel: 26000000000, overhead: 15000000000, otherRecurrent: 6000000000, capital: 80000000000 },
        released: { personnel: 24500000000, overhead: 11800000000, otherRecurrent: 4500000000, capital: 56000000000 },
        programmes: [
          {
            id: "prog-sample-2a",
            code: "2a",
            name: "Primary Health Care Board (KSPHCB)",
            topAllocation: 54000000000,
            topReleased: 42100000000,
            allocation: { personnel: 14000000000, overhead: 7000000000, otherRecurrent: 3000000000, capital: 30000000000 },
            released: { personnel: 13200000000, overhead: 5900000000, otherRecurrent: 2400000000, capital: 20600000000 }
          }
        ],
        expByFunction: [
          { id: "ef-3", name: "Hospital & Outpatient Services", allocation: 73000000000, released: 54700000000 }
        ],
        expByProgramme: [
          { id: "ep-2", name: "Maternal & Child Health Initiative", allocation: 38000000000, released: 29400000000 }
        ],
        sectorCapital: [
          { id: "sc-2", name: "300-Bed Specialist Hospital Equipping", allocation: 45000000000, released: 32000000000 }
        ]
      },
      {
        id: "mda-sample-3",
        code: "3",
        name: "Public Works and Infrastructure",
        topAllocation: 168500000000,
        topReleased: 121300000000,
        allocation: { personnel: 6500000000, overhead: 9000000000, otherRecurrent: 3000000000, capital: 150000000000 },
        released: { personnel: 6100000000, overhead: 7200000000, otherRecurrent: 2000000000, capital: 106000000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: [
          { id: "sc-3", name: "Rural & Urban Feeder Roads Network", allocation: 112000000000, released: 79400000000 }
        ]
      },
      {
        id: "mda-sample-4",
        code: "4",
        name: "Agriculture",
        topAllocation: 74200000000,
        topReleased: 34800000000,
        allocation: { personnel: 4200000000, overhead: 6000000000, otherRecurrent: 2000000000, capital: 62000000000 },
        released: { personnel: 3800000000, overhead: 4100000000, otherRecurrent: 1400000000, capital: 25500000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: []
      },
      {
        id: "mda-sample-5",
        code: "5",
        name: "Finance",
        topAllocation: 98400000000,
        topReleased: 84200000000,
        allocation: { personnel: 5400000000, overhead: 28000000000, otherRecurrent: 55000000000, capital: 10000000000 },
        released: { personnel: 5100000000, overhead: 23100000000, otherRecurrent: 49500000000, capital: 6500000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: []
      },
      {
        id: "mda-sample-6",
        code: "6",
        name: "Human Services and Social Development",
        topAllocation: 46800000000,
        topReleased: 26900000000,
        allocation: { personnel: 3300000000, overhead: 8500000000, otherRecurrent: 5000000000, capital: 30000000000 },
        released: { personnel: 3100000000, overhead: 6100000000, otherRecurrent: 3200000000, capital: 14500000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: []
      }
    ],
    analyticsCharts: [
      { id: 101, title: "Multi-Year Budget vs Performance", type: "composed", metric: "budget_vs_actual", selectedMdaId: "" },
      { id: 102, title: "Revenue Composition (FAAC vs IGR vs Capital)", type: "pie", metric: "revenue_mix", selectedMdaId: "" },
      { id: 103, title: "MDA Allocation vs Actual Released", type: "comparison", metric: "mda_comparison", selectedMdaId: "" },
      { id: 104, title: "Budget Stage Evolution (Draft → Approved)", type: "bar", metric: "stage_variance", selectedMdaId: "" }
    ]
  },
  lagos_2025: {
    activeState: "Lagos",
    activeYear: "2025",
    manualStateBudget: 3366815000000,
    trendStartYear: 2021,
    trendEndYear: 2025,
    budgetData: {
      draft: {
        openingBalance: 95000000000,
        faac: 580000000000,
        igr: 1890000000000,
        personnel: 365000000000,
        otherNonDebt: 610000000000,
        debtService: 260000000000,
        aidsAndGrants: 145000000000,
        cdfReceipts: 490000000000,
        capitalExpenditure: 1980000000000
      },
      proposed: {
        openingBalance: 108000000000,
        faac: 610000000000,
        igr: 1970000000000,
        personnel: 382000000000,
        otherNonDebt: 642000000000,
        debtService: 271000000000,
        aidsAndGrants: 158000000000,
        cdfReceipts: 520815000000,
        capitalExpenditure: 2071815000000
      },
      approved: {
        openingBalance: 108000000000,
        faac: 626000000000,
        igr: 1995000000000,
        personnel: 385000000000,
        otherNonDebt: 650000000000,
        debtService: 260000000000,
        aidsAndGrants: 162000000000,
        cdfReceipts: 475815000000,
        capitalExpenditure: 2071815000000
      }
    },
    trendData: {
      2021: { approved: 1163522000000, performance: 985000000000 },
      2022: { approved: 1758196000000, performance: 1492000000000 },
      2023: { approved: 1768014000000, performance: 1580000000000 },
      2024: { approved: 2267976000000, performance: 1996000000000 },
      2025: { approved: 3366815000000, performance: 2794000000000 }
    },
    mdas: [
      {
        id: "mda-lagos-1",
        code: "1",
        name: "Public Works and Infrastructure",
        topAllocation: 1052000000000,
        topReleased: 894000000000,
        allocation: { personnel: 28000000000, overhead: 42000000000, otherRecurrent: 22000000000, capital: 960000000000 },
        released: { personnel: 26900000000, overhead: 38100000000, otherRecurrent: 19000000000, capital: 810000000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: []
      },
      {
        id: "mda-lagos-2",
        code: "2",
        name: "Education",
        topAllocation: 325000000000,
        topReleased: 281000000000,
        allocation: { personnel: 145000000000, overhead: 42000000000, otherRecurrent: 18000000000, capital: 120000000000 },
        released: { personnel: 138000000000, overhead: 35000000000, otherRecurrent: 15000000000, capital: 93000000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: []
      },
      {
        id: "mda-lagos-3",
        code: "3",
        name: "Health",
        topAllocation: 245000000000,
        topReleased: 204000000000,
        allocation: { personnel: 95000000000, overhead: 35000000000, otherRecurrent: 15000000000, capital: 100000000000 },
        released: { personnel: 91000000000, overhead: 28000000000, otherRecurrent: 12000000000, capital: 73000000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: []
      },
      {
        id: "mda-lagos-4",
        code: "4",
        name: "Environment & Natural Resources",
        topAllocation: 188000000000,
        topReleased: 142000000000,
        allocation: { personnel: 24000000000, overhead: 34000000000, otherRecurrent: 10000000000, capital: 120000000000 },
        released: { personnel: 22500000000, overhead: 27500000000, otherRecurrent: 8000000000, capital: 84000000000 },
        programmes: [],
        expByFunction: [],
        expByProgramme: [],
        sectorCapital: []
      }
    ],
    analyticsCharts: [
      { id: 201, title: "Lagos 5-Year Fiscal Expansion", type: "composed", metric: "budget_vs_actual", selectedMdaId: "" },
      { id: 202, title: "IGR vs FAAC Revenue Dominance", type: "pie", metric: "revenue_mix", selectedMdaId: "" },
      { id: 203, title: "MDA Execution Leaderboard (%)", type: "bar", metric: "mda_execution", selectedMdaId: "" },
      { id: 204, title: "Expenditure Composition", type: "pie", metric: "expenditure_split", selectedMdaId: "" }
    ]
  }
};

// --- UTILITY FUNCTIONS ---
const parseCurrency = (val) => {
  if (typeof val === 'number') return val;
  const clean = val.toString().replace(/[^0-9.-]/g, '');
  return clean === "" ? 0 : parseFloat(clean);
};

const formatCurrency = (val) => {
  if (val === undefined || isNaN(val)) return "₦0.00";
  return "₦" + Number(val).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatShortCurrency = (val) => {
  if (val === undefined || isNaN(val)) return "₦0";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1000000000000) return sign + '₦' + (abs / 1000000000000).toFixed(2) + 'T';
  if (abs >= 1000000000) return sign + '₦' + (abs / 1000000000).toFixed(1) + 'B';
  if (abs >= 1000000) return sign + '₦' + (abs / 1000000).toFixed(1) + 'M';
  if (abs >= 1000) return sign + '₦' + (abs / 1000).toFixed(1) + 'K';
  return sign + '₦' + abs.toFixed(0);
};

const sumEco = (eco) => {
  if (typeof eco === 'number') return eco;
  if (!eco) return 0;
  return (eco.personnel || 0) + (eco.overhead || 0) + (eco.otherRecurrent || 0) + (eco.capital || 0);
};

const sumRecurrent = (eco) => {
  if (!eco || typeof eco === 'number') return 0;
  return (eco.personnel || 0) + (eco.overhead || 0) + (eco.otherRecurrent || 0);
};

const calculateBudgetTotals = (data) => {
  const recurrentRevenue = (data.faac || 0) + (data.igr || 0);
  const recurrentExpenditure = (data.personnel || 0) + (data.otherNonDebt || 0) + (data.debtService || 0);
  const otherReceipts = (data.aidsAndGrants || 0) + (data.cdfReceipts || 0);

  const totalRevenue = (data.openingBalance || 0) + recurrentRevenue + otherReceipts;
  const totalExpenditure = recurrentExpenditure + (data.capitalExpenditure || 0);

  return {
    recurrentRevenue,
    recurrentExpenditure,
    transferToCapital: recurrentRevenue - recurrentExpenditure,
    otherReceipts,
    totalRevenue,
    totalExpenditure,
    closingBalance: totalRevenue - totalExpenditure
  };
};

// --- DETERMINISTIC OFFLINE FISCAL ANALYSIS ENGINE ---
const generateDeterministicAnalysis = ({ state, year, totals, budget, mdas, mode }) => {
  const rev = totals.approved.totalRevenue;
  const exp = totals.approved.totalExpenditure;
  const bal = totals.approved.closingBalance;
  const recRev = totals.approved.recurrentRevenue;
  const capexShare = exp > 0 ? (budget.approved.capitalExpenditure / exp) * 100 : 0;
  const recShare = exp > 0 ? (totals.approved.recurrentExpenditure / exp) * 100 : 0;
  const igrShare = recRev > 0 ? (budget.approved.igr / recRev) * 100 : 0;
  const debtRatio = recRev > 0 ? (budget.approved.debtService / recRev) * 100 : 0;

  const totalMdaAlloc = mdas.reduce((a, m) => a + (m.topAllocation || 0), 0);
  const totalMdaRel = mdas.reduce((a, m) => a + (m.topReleased || 0), 0);
  const overallPerf = totalMdaAlloc > 0 ? (totalMdaRel / totalMdaAlloc) * 100 : 0;

  const sortedByPerf = [...mdas]
    .filter(m => m.topAllocation > 0)
    .map(m => ({ ...m, perf: (m.topReleased / m.topAllocation) * 100 }))
    .sort((a, b) => a.perf - b.perf);

  const laggingMda = sortedByPerf[0];
  const leadingMda = sortedByPerf[sortedByPerf.length - 1];

  if (mode === 'explanation') {
    return [
      `1. AGGREGATE FISCAL OVERVIEW (${state || "Selected"} State — FY ${year || "N/A"})\nThe approved fiscal envelope projects Total Revenue of ${formatCurrency(rev)} against Total Expenditure of ${formatCurrency(exp)}, resulting in a ${bal >= 0 ? "fiscal surplus" : "budget deficit"} of ${formatCurrency(Math.abs(bal))}. Recurrent Revenue stands at ${formatCurrency(recRev)}, with Internally Generated Revenue (IGR) contributing ${igrShare.toFixed(1)}% (${formatCurrency(budget.approved.igr)}) and FAAC inflows accounting for ${(100 - igrShare).toFixed(1)}% (${formatCurrency(budget.approved.faac)}).`,
      `2. EXPENDITURE STRUCTURE & DEBT SUSTAINABILITY\nCapital Expenditure represents ${capexShare.toFixed(1)}% (${formatCurrency(budget.approved.capitalExpenditure)}) of total outlays compared to ${recShare.toFixed(1)}% (${formatCurrency(totals.approved.recurrentExpenditure)}) for Recurrent Expenditure. Debt Service obligations total ${formatCurrency(budget.approved.debtService)}, absorbing ${debtRatio.toFixed(1)}% of recurrent revenue, while Transfer to Capital Account sits at ${formatCurrency(totals.approved.transferToCapital)}.`,
      `3. MDA ALLOCATION & EXECUTION PERFORMANCE\nAcross ${mdas.length} tracked MDA(s), aggregate approved allocations reach ${formatCurrency(totalMdaAlloc)} with ${formatCurrency(totalMdaRel)} released (${overallPerf.toFixed(1)}% overall budget execution). ${leadingMda ? `Highest release execution is recorded in ${leadingMda.name || "Unnamed MDA"} (${leadingMda.perf.toFixed(1)}%)` : "Add MDA figures to benchmark sector execution"}${laggingMda && laggingMda !== leadingMda ? `, while ${laggingMda.name || "Unnamed MDA"} trails at ${laggingMda.perf.toFixed(1)}%.` : "."}`
    ].join("\n\n");
  }

  return [
    `1. FISCAL VULNERABILITY & REVENUE RESILIENCE BRIEF (${state || "Selected"} State — FY ${year || "N/A"})\n${igrShare < 35 ? `At ${igrShare.toFixed(1)}% of recurrent revenue, ${state} State remains heavily exposed to federal FAAC volatility.` : `${state} State demonstrates a solid domestic revenue base with IGR at ${igrShare.toFixed(1)}% of recurrent revenue.`} ${debtRatio > 20 ? `Debt servicing consumes ${debtRatio.toFixed(1)}% of recurrent revenue, narrowing fiscal space for social services.` : `Debt servicing is contained at ${debtRatio.toFixed(1)}% of recurrent revenue, preserving room for priority investments.`} ${bal < 0 ? `The projected deficit of ${formatCurrency(Math.abs(bal))} requires transparent financing disclosures.` : `A balanced closing position of ${formatCurrency(bal)} provides stability if revenue projections materialize.`}`,
    `2. SECTORAL EQUITY & EXECUTION GAPS\n${capexShare < 40 ? `With Capital Expenditure at ${capexShare.toFixed(1)}%, capital investment is below the 40% developmental benchmark—civil society should advocate for recurrent overhead rationalization.` : `Capital allocation is strong at ${capexShare.toFixed(1)}%, but headline allocations must translate into cash-backed releases.`} ${laggingMda ? `Immediate oversight attention is warranted for ${laggingMda.name || "Unnamed MDA"}, which has only achieved ${laggingMda.perf.toFixed(1)}% release performance (${formatCurrency(laggingMda.topReleased)} of ${formatCurrency(laggingMda.topAllocation)}).` : "Populate MDA release figures to surface lagging sectors for targeted advocacy."}`,
    `3. ACTIONABLE POLICY RECOMMENDATIONS\n• Publish quarterly cash-backed budget implementation reports (BIRs) disaggregated by MDA and economic classification.\n• Expand automated IGR collection and property/consumption tax coverage to raise IGR share above 45%.\n• Ring-fence capital releases for lagging human-capital and infrastructure MDAs${laggingMda ? ` (starting with ${laggingMda.name})` : ""} before Q3 supplementary revisions.`
  ].join("\n\n");
};

// --- COMPONENTS ---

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
      {subLabel && <p className="text-[10px] font-bold text-slate-400 mt-1">{subLabel}</p>}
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
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${alloc[field] > 0 ? 'text-indigo-700 bg-indigo-50 border-indigo-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`} title="% of MDA Budget">
                {share.toFixed(1)}% of MDA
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
        <h6 className="text-[11px] font-black text-slate-600 uppercase tracking-widest">Aggregate Expenditure by Economic Classification</h6>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50/50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="py-3 px-4 w-1/3">Classification</th>
              <th className="py-3 px-3">Approved Budget</th>
              <th className="py-3 px-3">Actual Released</th>
              <th className="py-3 px-4 text-right">Perf.</th>
            </tr>
          </thead>
          <tbody>
            {row('Personnel (Salaries, Allowances, Social Cont.)', 'personnel')}
            {row('Overhead', 'overhead')}
            {row('Other Recurrent', 'otherRecurrent')}

            <tr className="bg-amber-50/40 border-y border-amber-100">
              <td className="py-3 px-4 text-amber-800 font-black text-xs uppercase tracking-wider">Total Recurrent Expend.</td>
              <td className="py-3 px-3 font-bold text-amber-800">
                <div className="flex flex-col gap-1 text-right">
                  <span className="text-[9px] font-bold text-amber-600/80">{parentAllocation > 0 ? ((sumRecurrent(alloc) / parentAllocation) * 100).toFixed(1) : '0.0'}% of MDA</span>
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

            {row('CAPITAL Expenditure', 'capital')}

            <tr className="bg-slate-800 text-white border-none">
              <td className="py-3 px-4 font-black text-xs uppercase tracking-wider">Sub-Total Expenditure</td>
              <td className="py-3 px-3 font-bold text-right">
                <div className="flex flex-col gap-0.5 items-end">
                  <span className="text-[9px] font-bold text-teal-300">{parentAllocation > 0 ? ((sumEco(alloc) / parentAllocation) * 100).toFixed(1) : '0.0'}% of MDA</span>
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

const DynamicClassificationTable = ({ title, items, listKey, mdaId, parentAllocation, onAdd, onUpdate, onRemove, isDataEntryMode }) => {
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
                <th className="py-3 px-3">Actual Released</th>
                <th className="py-3 px-4 text-right">Perf.</th>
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
                        <span className="text-slate-700 font-medium">{item.name || "Unnamed Item"}</span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-end">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${item.allocation > 0 ? 'text-indigo-700 bg-indigo-50 border-indigo-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`} title="% of MDA Budget">
                            {share.toFixed(1)}% of MDA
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

export default function BudgetAnalyzerApp() {
  const [activeState, setActiveState] = useState('');
  const [activeYear, setActiveYear] = useState('');
  const [currentTab, setCurrentTab] = useState('state_summary');
  const [isDataEntryMode, setIsDataEntryMode] = useState(true);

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
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [userApiKey, setUserApiKey] = useState(() => {
    try {
      return localStorage.getItem('naijabudget_gemini_key') || '';
    } catch {
      return '';
    }
  });
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [analyticsCharts, setAnalyticsCharts] = useState([]);
  const [showChartModal, setShowChartModal] = useState(false);
  const [fullscreenChart, setFullscreenChart] = useState(null);
  const [statusToast, setStatusToast] = useState('');

  const fileInputRef = useRef(null);

  const effectiveApiKey = userApiKey || ENV_GEMINI_KEY;

  // Hydrate saved workspace from localStorage on initial load
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.activeState) setActiveState(parsed.activeState);
        if (parsed.activeYear) setActiveYear(parsed.activeYear);
        if (parsed.budgetData) setBudgetData(parsed.budgetData);
        if (parsed.mdas) setMdas(parsed.mdas);
        if (typeof parsed.manualStateBudget === 'number') setManualStateBudget(parsed.manualStateBudget);
        if (parsed.trendStartYear) setTrendStartYear(parsed.trendStartYear);
        if (parsed.trendEndYear) setTrendEndYear(parsed.trendEndYear);
        if (parsed.trendData) setTrendData(parsed.trendData);
        if (parsed.analyticsCharts) setAnalyticsCharts(parsed.analyticsCharts);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  // Persist workspace to localStorage
  useEffect(() => {
    if (!activeState && !activeYear) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          activeState,
          activeYear,
          budgetData,
          mdas,
          manualStateBudget,
          trendStartYear,
          trendEndYear,
          trendData,
          analyticsCharts
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [activeState, activeYear, budgetData, mdas, manualStateBudget, trendStartYear, trendEndYear, trendData, analyticsCharts]);

  const notify = (msg) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 3200);
  };

  const loadSampleDataset = (key) => {
    const sample = SAMPLE_DATASETS[key];
    if (!sample) return;
    setActiveState(sample.activeState);
    setActiveYear(sample.activeYear);
    setManualStateBudget(sample.manualStateBudget);
    setTrendStartYear(sample.trendStartYear);
    setTrendEndYear(sample.trendEndYear);
    setBudgetData(JSON.parse(JSON.stringify(sample.budgetData)));
    setTrendData(JSON.parse(JSON.stringify(sample.trendData)));
    setMdas(JSON.parse(JSON.stringify(sample.mdas)));
    setAnalyticsCharts(JSON.parse(JSON.stringify(sample.analyticsCharts)));
    setAiResponse('');
    notify(`Loaded ${sample.activeState} State FY ${sample.activeYear} sample dataset`);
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
    setAiResponse('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    notify("Workspace reset to blank template");
  };

  const exportJSON = () => {
    const payload = {
      app: "NaijaBudget Pro",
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
    notify("Exported full workspace JSON");
  };

  const exportCSV = () => {
    const rows = [
      ["Section", "Item", "Draft / Approved", "Proposed / Released", "Approved / Execution %"],
      ["State Summary", "Opening Balance", budgetData.draft.openingBalance, budgetData.proposed.openingBalance, budgetData.approved.openingBalance],
      ["State Summary", "Govt Share of FAAC", budgetData.draft.faac, budgetData.proposed.faac, budgetData.approved.faac],
      ["State Summary", "Independent Revenue (IGR)", budgetData.draft.igr, budgetData.proposed.igr, budgetData.approved.igr],
      ["State Summary", "Personnel Cost", budgetData.draft.personnel, budgetData.proposed.personnel, budgetData.approved.personnel],
      ["State Summary", "Other Non-Debt Recurrent", budgetData.draft.otherNonDebt, budgetData.proposed.otherNonDebt, budgetData.approved.otherNonDebt],
      ["State Summary", "Debt Service", budgetData.draft.debtService, budgetData.proposed.debtService, budgetData.approved.debtService],
      ["State Summary", "Aid and Grants", budgetData.draft.aidsAndGrants, budgetData.proposed.aidsAndGrants, budgetData.approved.aidsAndGrants],
      ["State Summary", "CDF Receipts", budgetData.draft.cdfReceipts, budgetData.proposed.cdfReceipts, budgetData.approved.cdfReceipts],
      ["State Summary", "Capital Expenditure", budgetData.draft.capitalExpenditure, budgetData.proposed.capitalExpenditure, budgetData.approved.capitalExpenditure],
      ["State Summary", "Total Revenue", totals.draft.totalRevenue, totals.proposed.totalRevenue, totals.approved.totalRevenue],
      ["State Summary", "Total Expenditure", totals.draft.totalExpenditure, totals.proposed.totalExpenditure, totals.approved.totalExpenditure],
      ["State Summary", "Closing Balance", totals.draft.closingBalance, totals.proposed.closingBalance, totals.approved.closingBalance],
      ...mdas.map(m => [
        "MDA",
        m.name || `MDA ${m.code}`,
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
    notify("Exported State & MDA CSV report");
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (parsed.activeState) setActiveState(parsed.activeState);
        if (parsed.activeYear) setActiveYear(String(parsed.activeYear));
        if (parsed.budgetData) setBudgetData(parsed.budgetData);
        if (parsed.mdas) setMdas(parsed.mdas);
        if (typeof parsed.manualStateBudget === 'number') setManualStateBudget(parsed.manualStateBudget);
        if (parsed.trendStartYear) setTrendStartYear(parsed.trendStartYear);
        if (parsed.trendEndYear) setTrendEndYear(parsed.trendEndYear);
        if (parsed.trendData) setTrendData(parsed.trendData);
        if (parsed.analyticsCharts) setAnalyticsCharts(parsed.analyticsCharts);
        notify("Imported workspace data successfully");
      } catch {
        notify("Invalid JSON file format");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const totals = useMemo(() => ({
    draft: calculateBudgetTotals(budgetData.draft),
    proposed: calculateBudgetTotals(budgetData.proposed),
    approved: calculateBudgetTotals(budgetData.approved)
  }), [budgetData]);

  // Derived Fiscal KPIs & Anomaly Alerts (Financial KPI + Anomaly Analysis Skills)
  const fiscalDiagnostics = useMemo(() => {
    const app = budgetData.approved;
    const appTot = totals.approved;
    const draftTot = totals.draft;

    const igrDependency = appTot.recurrentRevenue > 0 ? (app.igr / appTot.recurrentRevenue) * 100 : 0;
    const debtServiceRatio = appTot.recurrentRevenue > 0 ? (app.debtService / appTot.recurrentRevenue) * 100 : 0;
    const capexRatio = appTot.totalExpenditure > 0 ? (app.capitalExpenditure / appTot.totalExpenditure) * 100 : 0;
    const draftToApprovedDrift = draftTot.totalExpenditure > 0
      ? ((appTot.totalExpenditure - draftTot.totalExpenditure) / draftTot.totalExpenditure) * 100
      : 0;

    const alerts = [];
    if (appTot.totalRevenue > 0 && appTot.closingBalance < 0) {
      alerts.push({
        level: 'danger',
        title: 'Fiscal Deficit Detected',
        detail: `Approved expenditure exceeds revenue by ${formatShortCurrency(Math.abs(appTot.closingBalance))}.`
      });
    }
    if (appTot.recurrentRevenue > 0 && igrDependency < 30) {
      alerts.push({
        level: 'warning',
        title: 'High FAAC Dependency',
        detail: `IGR accounts for only ${igrDependency.toFixed(1)}% of recurrent revenue (target ≥ 35%).`
      });
    }
    if (appTot.recurrentRevenue > 0 && debtServiceRatio > 25) {
      alerts.push({
        level: 'danger',
        title: 'Elevated Debt Service Burden',
        detail: `Debt service absorbs ${debtServiceRatio.toFixed(1)}% of recurrent revenue (threshold 25%).`
      });
    }
    if (appTot.totalExpenditure > 0 && capexRatio < 35) {
      alerts.push({
        level: 'warning',
        title: 'Low Capital Investment Share',
        detail: `CAPEX is ${capexRatio.toFixed(1)}% of total spending (developmental benchmark ≥ 40%).`
      });
    }
    const laggingMdas = mdas.filter(m => m.topAllocation > 0 && (m.topReleased / m.topAllocation) * 100 < 55);
    if (laggingMdas.length > 0) {
      alerts.push({
        level: 'warning',
        title: `${laggingMdas.length} Lagging MDA${laggingMdas.length > 1 ? 's' : ''}`,
        detail: `${laggingMdas.map(m => m.name || `MDA ${m.code}`).slice(0, 2).join(', ')} below 55% release execution.`
      });
    }
    if (alerts.length === 0 && appTot.totalExpenditure > 0) {
      alerts.push({
        level: 'healthy',
        title: 'Fiscal Indicators Within Guardrails',
        detail: `Balanced outlook with ${capexRatio.toFixed(1)}% CAPEX share and ${igrDependency.toFixed(1)}% IGR contribution.`
      });
    }

    return { igrDependency, debtServiceRatio, capexRatio, draftToApprovedDrift, alerts };
  }, [budgetData, totals, mdas]);

  const displayedTrendYears = useMemo(() => {
    if (!trendStartYear || !trendEndYear) return [];
    return FISCAL_YEARS.filter(y => y >= parseInt(trendStartYear, 10) && y <= parseInt(trendEndYear, 10));
  }, [trendStartYear, trendEndYear]);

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
        return {
          ...mda,
          [stage]: { ...currentStage, [field]: value }
        };
      }
      return mda;
    }));
  };

  const updateProgramme = (mdaId, progId, field, value) => {
    setMdas(mdas.map(mda => {
      if (mda.id === mdaId) {
        return {
          ...mda,
          programmes: mda.programmes.map(p => p.id === progId ? { ...p, [field]: value } : p)
        };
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
              return {
                ...p,
                [stage]: { ...currentStage, [field]: value }
              };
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
      if (val) localStorage.setItem('naijabudget_gemini_key', val);
      else localStorage.removeItem('naijabudget_gemini_key');
    } catch {
      // ignore
    }
  };

  const invokeGeminiAI = async () => {
    setAiLoading(true);
    setAiResponse('');

    // Deterministic offline engine when no Gemini key is provided
    if (!effectiveApiKey) {
      await new Promise(resolve => setTimeout(resolve, 450));
      setAiResponse(
        generateDeterministicAnalysis({
          state: activeState,
          year: activeYear,
          totals,
          budget: budgetData,
          mdas,
          mode: aiMode
        })
      );
      setAiLoading(false);
      return;
    }

    const contextData = {
      state: activeState,
      year: activeYear,
      totals: totals.approved,
      kpis: {
        igrDependencyPct: Number(fiscalDiagnostics.igrDependency.toFixed(1)),
        debtServiceRatioPct: Number(fiscalDiagnostics.debtServiceRatio.toFixed(1)),
        capexSharePct: Number(fiscalDiagnostics.capexRatio.toFixed(1))
      },
      topMdas: mdas.map(m => ({
        name: m.name,
        allocation: m.topAllocation,
        released: m.topReleased,
        performancePct: m.topAllocation > 0 ? Number(((m.topReleased / m.topAllocation) * 100).toFixed(1)) : 0
      }))
    };

    const systemPrompt = `You are a Senior Fiscal Policy Analyst for Nigeria. Analyze this budget data: ${JSON.stringify(contextData)}.`;
    const userPrompt = aiMode === 'explanation'
      ? "Provide an objective, clear, 3-paragraph explanation of this budget. Focus on revenue vs expenditure, deficit/surplus, IGR vs FAAC resilience, and capital vs recurrent ratios."
      : "Draft a strong 3-paragraph advocacy brief highlighting areas where performance is lagging or allocations are skewed. Recommend actionable policy steps.";

    try {
      const payload = {
        contents: [{ parts: [{ text: userPrompt }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] }
      };

      let attempt = 0;
      let success = false;
      let data;
      const delays = [1000, 2000, 4000];

      while (attempt < 3 && !success) {
        try {
          const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${effectiveApiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          data = await response.json();
          success = true;
        } catch (err) {
          attempt++;
          if (attempt >= 3) throw err;
          await new Promise(resolve => setTimeout(resolve, delays[attempt - 1]));
        }
      }

      setAiResponse(data.candidates?.[0]?.content?.parts?.[0]?.text || "No analysis generated.");
    } catch {
      const fallback = generateDeterministicAnalysis({
        state: activeState,
        year: activeYear,
        totals,
        budget: budgetData,
        mdas,
        mode: aiMode
      });
      setAiResponse(`[Offline Diagnostics Fallback — Gemini API unreachable]\n\n${fallback}`);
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

  const isWorkspaceReady = activeState !== '' && activeYear !== '';

  const TrendAnalysisBlock = ({ title, subtitle }) => {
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
          <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-xl border border-slate-100">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-2">Range:</span>
            <select
              value={trendStartYear}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                setTrendStartYear(val);
                if (trendEndYear && val > trendEndYear) setTrendEndYear(val);
              }}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="" disabled>Start Year</option>
              {FISCAL_YEARS.map(y => <option key={`start-${y}`} value={y}>{y}</option>)}
            </select>
            <span className="text-slate-300 font-bold">-</span>
            <select
              value={trendEndYear}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                setTrendEndYear(val);
                if (trendStartYear && val < trendStartYear) setTrendStartYear(val);
              }}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="" disabled>End Year</option>
              {FISCAL_YEARS.map(y => <option key={`end-${y}`} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <div className="h-80 w-full mt-2">
          {chartSeries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400 font-medium text-center px-4 border-2 border-dashed border-slate-100 rounded-2xl">
              Please select a start and end year range above to visualize fiscal trends.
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
                    name === 'Execution Rate' ? [`${value}%`, name] : [formatCurrency(value), name]
                  }
                  contentStyle={{ borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700, paddingTop: '8px' }} />
                <Bar yAxisId="left" dataKey="approved" name="Approved Budget" fill="#0d9488" radius={[8, 8, 0, 0]} maxBarSize={42} />
                <Bar yAxisId="left" dataKey="performance" name="Full Year Performance" fill="#0f172a" radius={[8, 8, 0, 0]} maxBarSize={42} />
                <Line yAxisId="right" type="monotone" dataKey="execRate" name="Execution Rate" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4, fill: '#4f46e5' }} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>

        {isDataEntryMode && displayedTrendYears.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-6">
            <h4 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2"><TrendingUp size={16} /> Enter Historical Data for Analysis</h4>
            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full text-left text-sm border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-4 py-3 text-slate-500 font-bold uppercase border-b border-slate-200 w-24">Year</th>
                    <th className="px-4 py-3 text-teal-700 font-bold uppercase border-b border-slate-200">Approved Budget</th>
                    <th className="px-4 py-3 text-slate-800 font-bold uppercase border-b border-slate-200">Full Year Performance</th>
                    <th className="px-4 py-3 text-indigo-700 font-bold uppercase border-b border-slate-200 text-right w-28">Exec. %</th>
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
      {statusToast && (
        <div className="fixed top-24 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 border border-slate-700">
          <CheckCircle2 size={15} className="text-teal-400" />
          {statusToast}
        </div>
      )}

      {/* HIDDEN JSON IMPORT */}
      <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportJSON} className="hidden" />

      {/* GLOBAL TOP NAVIGATION */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm print:hidden">
        <div className="max-w-7xl mx-auto px-4 md:px-6 min-h-[80px] py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-slate-900 text-white p-2.5 rounded-xl">
              <TrendingUp size={24} className="text-teal-400" />
            </div>
            <div>
              <h1 className="font-black text-2xl tracking-tight text-slate-900 leading-none">NaijaBudget</h1>
              <p className="text-xs font-bold text-slate-400 tracking-wider uppercase mt-1">Enterprise Fiscal Suite</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
              <div className="relative flex items-center bg-white rounded-xl shadow-sm px-3 py-1.5 border border-slate-100">
                <MapPin size={18} className="text-slate-400 mr-2" />
                <select
                  value={activeState}
                  onChange={(e) => setActiveState(e.target.value)}
                  className="bg-transparent font-bold text-slate-700 outline-none appearance-none pr-6 cursor-pointer text-sm"
                >
                  <option value="" disabled>Select State</option>
                  {STATES.map(s => <option key={s} value={s}>{s} State</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 text-slate-400 pointer-events-none" />
              </div>
              <div className="relative flex items-center bg-white rounded-xl shadow-sm px-3 py-1.5 border border-slate-100">
                <Calendar size={18} className="text-slate-400 mr-2" />
                <select
                  value={activeYear}
                  onChange={(e) => setActiveYear(e.target.value)}
                  className="bg-transparent font-bold text-slate-700 outline-none appearance-none pr-6 cursor-pointer text-sm"
                >
                  <option value="" disabled>Select Year</option>
                  {FISCAL_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 text-slate-400 pointer-events-none" />
              </div>
            </div>

            <div className="hidden xl:flex items-center gap-1.5">
              <button
                onClick={() => loadSampleDataset('kaduna_2025')}
                className="text-xs font-bold px-3 py-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-colors"
              >
                Kaduna 2025 Demo
              </button>
              <button
                onClick={() => loadSampleDataset('lagos_2025')}
                className="text-xs font-bold px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
              >
                Lagos 2025 Demo
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      {!isWorkspaceReady ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
            <Database size={40} className="text-teal-500" />
          </div>
          <h2 className="text-3xl font-black text-slate-800 mb-3 text-center">Welcome to NaijaBudget Pro</h2>
          <p className="text-slate-500 max-w-lg text-center text-base mb-8">
            Select a <span className="font-bold text-slate-700">State</span> and <span className="font-bold text-slate-700">Fiscal Year</span> from the top menu to build from scratch, or launch an interactive demo dataset below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => loadSampleDataset('kaduna_2025')}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-sm shadow-lg transition-all flex items-center gap-2"
            >
              <Sparkles size={16} className="text-teal-400" /> Load Kaduna State 2025 Sample
            </button>
            <button
              onClick={() => loadSampleDataset('lagos_2025')}
              className="px-6 py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-2xl font-bold text-sm shadow-sm transition-all flex items-center gap-2"
            >
              <BarChart3 size={16} className="text-indigo-600" /> Load Lagos State 2025 Sample
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-2xl font-bold text-sm shadow-sm transition-all flex items-center gap-2"
            >
              <Upload size={16} /> Import JSON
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
                className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${currentTab === 'state_summary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <LayoutDashboard size={18} /> State Summary
              </button>
              <button
                onClick={() => setCurrentTab('mda_tracker')}
                className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${currentTab === 'mda_tracker' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <Database size={18} /> MDA Budgets
              </button>
              <button
                onClick={() => setCurrentTab('chart_analytics')}
                className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${currentTab === 'chart_analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <PieChart size={18} /> Chart Analytics
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={exportCSV}
                title="Export CSV Report"
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Download size={15} /> CSV
              </button>
              <button
                onClick={exportJSON}
                title="Export Full Workspace JSON"
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Download size={15} /> JSON
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                title="Import Workspace JSON"
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Upload size={15} /> Import
              </button>
              <button
                onClick={resetWorkspace}
                title="Reset Workspace"
                className="p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 rounded-xl transition-all shadow-sm"
              >
                <RotateCcw size={16} />
              </button>
              <button
                onClick={() => window.print()}
                title="Print Executive Report"
                className="p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300 rounded-xl transition-all shadow-sm"
              >
                <Printer size={16} />
              </button>
              <button
                onClick={() => setIsDataEntryMode(!isDataEntryMode)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${isDataEntryMode ? 'bg-teal-50 border border-teal-200 text-teal-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                {isDataEntryMode ? <><Save size={16} /> Edit Mode</> : <><PieChart size={16} /> View Mode</>}
              </button>
            </div>
          </div>

          {/* VIEW: STATE SUMMARY */}
          {currentTab === 'state_summary' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4">
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <FigureDisplay
                    label="Total Revenue"
                    value={totals.approved.totalRevenue}
                    subLabel={`IGR Share: ${fiscalDiagnostics.igrDependency.toFixed(1)}% of Rec. Rev.`}
                  />
                </div>
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <FigureDisplay
                    label="Total Expenditure"
                    value={totals.approved.totalExpenditure}
                    subLabel={`Draft → Approved: ${fiscalDiagnostics.draftToApprovedDrift >= 0 ? '+' : ''}${fiscalDiagnostics.draftToApprovedDrift.toFixed(1)}%`}
                  />
                </div>
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <FigureDisplay
                    label="Fiscal Balance"
                    value={totals.approved.closingBalance}
                    colorClass={totals.approved.closingBalance < 0 ? "text-red-500" : "text-teal-600"}
                    subLabel={`Debt Service: ${fiscalDiagnostics.debtServiceRatio.toFixed(1)}% of Rec. Rev.`}
                  />
                </div>
                <div className="bg-slate-900 p-5 rounded-3xl shadow-sm text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10"><PieChart size={64} /></div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest relative z-10">CAPEX vs REC Ratio</p>
                  <div className="mt-2 text-2xl font-bold text-teal-400 relative z-10 tracking-tight">
                    {totals.approved.totalExpenditure > 0
                      ? `${Math.round((budgetData.approved.capitalExpenditure / totals.approved.totalExpenditure) * 100)}% : ${Math.round((totals.approved.recurrentExpenditure / totals.approved.totalExpenditure) * 100)}%`
                      : '0% : 0%'}
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 mt-2 relative z-10">
                    {activeState} State • FY {activeYear}
                  </p>
                </div>
              </div>

              {/* AUTOMATED FISCAL DIAGNOSTICS & ANOMALY ALERTS */}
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
                        <p className="text-xs font-black uppercase tracking-wider">{alert.title}</p>
                        <p className="text-xs opacity-85 mt-0.5 leading-relaxed">{alert.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* BUDGET SUMMARY TABLE */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none">
                <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div>
                    <h3 className="font-bold text-lg text-slate-800">Budget Summary — {activeState} State ({activeYear})</h3>
                    <p className="text-xs text-slate-500">Compare Draft, Proposed, and Approved estimates across revenue and expenditure lines.</p>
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
                      <tr className="bg-slate-50/80"><td colSpan={4} className="px-6 py-3 text-xs font-black text-slate-500 uppercase tracking-widest">Opening & Revenue</td></tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Opening Balance</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].openingBalance} onChange={(v) => handleBudgetChange(stage, 'openingBalance', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Govt. Share of FAAC</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].faac} onChange={(v) => handleBudgetChange(stage, 'faac', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Independent Revenue (IGR)</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].igr} onChange={(v) => handleBudgetChange(stage, 'igr', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-slate-50/80"><td colSpan={4} className="px-6 py-3 text-xs font-black text-slate-500 uppercase tracking-widest">Expenditure</td></tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Personnel Cost</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].personnel} onChange={(v) => handleBudgetChange(stage, 'personnel', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-500 pl-10">Other Non-Debt Recurrent</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].otherNonDebt} onChange={(v) => handleBudgetChange(stage, 'otherNonDebt', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-500 pl-10">Debt Service</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].debtService} onChange={(v) => handleBudgetChange(stage, 'debtService', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-slate-50/50">
                        <td className="px-6 py-4 font-bold text-slate-500 italic">Transfer to Capital Account</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className="px-6 py-2 text-right font-bold text-slate-500">
                            {formatCurrency(totals[stage].transferToCapital)}
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-slate-50/80"><td colSpan={4} className="px-6 py-3 text-xs font-black text-slate-500 uppercase tracking-widest">Capital Receipts & Expenditure</td></tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">Aid and Grants</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].aidsAndGrants} onChange={(v) => handleBudgetChange(stage, 'aidsAndGrants', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-6 py-4 font-semibold text-slate-700">CDF Receipts</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].cdfReceipts} onChange={(v) => handleBudgetChange(stage, 'cdfReceipts', v)} readOnly={!isDataEntryMode} />
                          </td>
                        ))}
                      </tr>
                      <tr className="border-t border-slate-200">
                        <td className="px-6 py-5 font-black text-slate-800 text-base">Capital Expenditure</td>
                        {['draft', 'proposed', 'approved'].map(stage => (
                          <td key={stage} className={`px-4 py-2 ${stage === 'approved' ? 'bg-teal-50/10' : ''}`}>
                            <CurrencyInput value={budgetData[stage].capitalExpenditure} onChange={(v) => handleBudgetChange(stage, 'capitalExpenditure', v)} readOnly={!isDataEntryMode} className="font-bold border-slate-300" />
                          </td>
                        ))}
                      </tr>

                      {/* FINAL TOTALS */}
                      <tr className="bg-slate-800 text-white shadow-inner">
                        <td className="px-6 py-5 font-black text-lg">Total Revenue</td>
                        <td className="px-6 py-5 text-right font-bold">{formatCurrency(totals.draft.totalRevenue)}</td>
                        <td className="px-6 py-5 text-right font-bold">{formatCurrency(totals.proposed.totalRevenue)}</td>
                        <td className="px-6 py-5 text-right font-black text-teal-400 bg-slate-900/50">{formatCurrency(totals.approved.totalRevenue)}</td>
                      </tr>
                      <tr className="bg-slate-700 text-white">
                        <td className="px-6 py-5 font-black text-lg">Total Expenditure</td>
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
                title="State Fiscal Trend Analysis"
                subtitle="Interactive multi-year Approved Budget vs. Full Year Performance with execution rate overlay."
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
                    label="Total MDA Allocations"
                    value={mdas.reduce((acc, curr) => acc + (curr.topAllocation || 0), 0)}
                    subLabel={manualStateBudget > 0 ? `${((mdas.reduce((a, c) => a + (c.topAllocation || 0), 0) / manualStateBudget) * 100).toFixed(1)}% of State Budget` : ''}
                  />
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-5"><TrendingUp size={48} /></div>
                  <FigureDisplay
                    label="Total Released"
                    value={mdas.reduce((acc, curr) => acc + (curr.topReleased || 0), 0)}
                    colorClass="text-teal-600"
                  />
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm flex flex-col justify-center relative overflow-hidden">
                  <div className="flex justify-between items-end mb-2 relative z-10">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Overall Performance</p>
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
                <h3 className="text-xl font-black text-slate-800">Hierarchical Ministry & Agency Builder</h3>
                <button onClick={addMDA} className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm">
                  <PlusCircle size={18} /> New MDA
                </button>
              </div>

              {mdas.length === 0 ? (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                  <Database size={48} className="mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-500 font-medium text-lg">No Ministries, Departments, or Agencies configured yet.</p>
                  <p className="text-slate-400 text-sm mt-1">Click &quot;New MDA&quot; to begin building your budgets.</p>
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
                                  <option value="" disabled>Select Ministry, Dept, or Agency...</option>
                                  {KADUNA_MDAS.map(name => <option key={name} value={name}>{name}</option>)}
                                </select>
                              ) : (
                                <h4 className="text-xl font-black text-slate-800">{mda.name || "Unnamed MDA"}</h4>
                              )}

                              <div className="flex flex-wrap items-center gap-2 mt-4">
                                <button onClick={() => toggleSection(mda.id, 'eco')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-eco`] ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
                                  {expandedSections[`${mda.id}-eco`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Economic Classification
                                </button>
                                <button onClick={() => toggleSection(mda.id, 'func')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-func`] ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-indigo-100'}`}>
                                  {expandedSections[`${mda.id}-func`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} By Function
                                </button>
                                <button onClick={() => toggleSection(mda.id, 'progList')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-progList`] ? 'bg-teal-700 text-white border-teal-700' : 'bg-teal-50 text-teal-700 border-teal-100 hover:bg-teal-100'}`}>
                                  {expandedSections[`${mda.id}-progList`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} By Programme
                                </button>
                                <button onClick={() => toggleSection(mda.id, 'cap')} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${expandedSections[`${mda.id}-cap`] ? 'bg-amber-700 text-white border-amber-700' : 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100'}`}>
                                  {expandedSections[`${mda.id}-cap`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Sector Capital (Admin)
                                </button>
                                {isDataEntryMode && (
                                  <button onClick={() => addProgramme(mda.id)} className="text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 bg-slate-900 text-white border-slate-900 hover:bg-slate-800 ml-auto shadow-sm">
                                    <PlusCircle size={14} /> Add Dept/Agency
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 lg:w-[55%]">
                            <div className="flex-1 min-w-[160px]">
                              <div className="flex justify-between items-end mb-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Approved Allocation</label>
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${manualStateBudget > 0 ? 'text-teal-700 bg-teal-50 border-teal-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`} title="% of State Approved Budget">
                                  {manualStateBudget > 0 ? ((mda.topAllocation / manualStateBudget) * 100).toFixed(1) : '0.0'}% of State
                                </span>
                              </div>
                              <CurrencyInput value={mda.topAllocation} onChange={(v) => updateMDA(mda.id, 'topAllocation', v)} readOnly={!isDataEntryMode} className="!py-2.5 text-base" />
                            </div>
                            <div className="flex-1 min-w-[160px]">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Actual Released</label>
                              <CurrencyInput value={mda.topReleased} onChange={(v) => updateMDA(mda.id, 'topReleased', v)} readOnly={!isDataEntryMode} className="!py-2.5 text-base" />
                            </div>
                            <div className="w-16 text-right shrink-0 pt-4">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Perf.</label>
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
                                title="Expenditure by Function"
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
                                title="Expenditure by Programme"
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
                                title="Sector Capital Expenditure (Admin)"
                                items={mda.sectorCapital}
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
                              <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">Departments & Agencies</h5>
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
                                          <span className="flex-1 text-sm font-bold text-slate-700">{prog.name || "Unnamed Dept/Agency"}</span>
                                        )}
                                        <button onClick={() => toggleProg(prog.id)} className={`ml-2 flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-md transition-colors shadow-sm shrink-0 ${expandedProgs[prog.id] ? 'bg-slate-800 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                                          {expandedProgs[prog.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Eco. Breakdown
                                        </button>
                                      </div>
                                      <div className="flex items-end gap-3 w-full lg:w-auto mt-3 lg:mt-0">
                                        <div className="w-36 flex flex-col gap-1">
                                          <div className="flex justify-between items-end">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest hidden lg:block">Alloc.</label>
                                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${mda.topAllocation > 0 ? 'text-indigo-700 bg-indigo-50 border-indigo-100' : 'text-slate-400 bg-slate-50 border-slate-200'}`} title="% of Parent MDA Allocation">
                                              {mda.topAllocation > 0 ? ((prog.topAllocation / mda.topAllocation) * 100).toFixed(1) : '0.0'}% of MDA
                                            </span>
                                          </div>
                                          <CurrencyInput value={prog.topAllocation} onChange={(v) => updateProgramme(mda.id, prog.id, 'topAllocation', v)} readOnly={!isDataEntryMode} className="text-sm py-1.5 rounded-lg" />
                                        </div>
                                        <div className="w-36 flex flex-col gap-1">
                                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest hidden lg:block">Released</label>
                                          <CurrencyInput value={prog.topReleased} onChange={(v) => updateProgramme(mda.id, prog.id, 'topReleased', v)} readOnly={!isDataEntryMode} className="text-sm py-1.5 rounded-lg" />
                                        </div>
                                        <div className="w-16 text-right pb-1.5">
                                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Perf.</span>
                                          <span className="text-xs font-black text-slate-500">
                                            {Math.round(progPerf)}%
                                          </span>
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
                title="MDA Contextual Trend Analysis"
                subtitle="Visualize fiscal trends specifically related to the MDA Budgets context."
              />
            </div>
          )}

          {/* VIEW: CHART ANALYTICS */}
          {currentTab === 'chart_analytics' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div>
                  <h3 className="text-xl font-black text-slate-800">Advanced Visual Analytics Canvas</h3>
                  <p className="text-sm text-slate-500">Build interactive Bar, Area, Line, Donut, Composed, and MDA comparison charts.</p>
                </div>
                <button
                  onClick={() => setShowChartModal(true)}
                  className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl shrink-0"
                >
                  <PlusCircle size={20} className="text-teal-400" /> New Chart
                </button>
              </div>

              {analyticsCharts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border-2 border-dashed border-slate-200 rounded-[40px] text-center px-12">
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                    <BarChart3 size={40} className="text-slate-300" />
                  </div>
                  <h4 className="text-lg font-black text-slate-800">Canvas is empty</h4>
                  <p className="text-slate-500 max-w-sm mt-2">Click &quot;New Chart&quot; to start visualizing comparisons between years, MDAs, and revenue streams.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
                  {analyticsCharts.map(chart => (
                    <AnalyticsChartCard
                      key={chart.id}
                      chart={chart}
                      trendData={trendData}
                      onRemove={() => removeAnalyticsChart(chart.id)}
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

          <div className="h-32"></div>

          {showChartModal && (
            <ChartConfigModal
              onClose={() => setShowChartModal(false)}
              onAdd={addAnalyticsChart}
            />
          )}

          {fullscreenChart && (
            <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[70] flex items-center justify-center p-4 md:p-10">
              <div className="bg-white w-full max-w-5xl rounded-[32px] shadow-2xl p-6 md:p-8 flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <span className="px-2.5 py-1 bg-slate-100 text-[10px] font-black text-slate-500 rounded-lg uppercase tracking-widest">
                      {fullscreenChart.type} • {fullscreenChart.metric.replace(/_/g, ' ')}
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

          <button
            onClick={() => setAiPanelOpen(true)}
            title="Open Fiscal Copilot"
            className="fixed bottom-8 right-8 bg-slate-900 text-white p-4 rounded-full shadow-2xl hover:scale-105 transition-transform flex items-center justify-center group z-40 print:hidden border-4 border-white"
          >
            <Sparkles size={24} className="text-teal-400 group-hover:rotate-12 transition-transform" />
          </button>
        </main>
      )}

      {/* AI ADVOCACY ASSISTANT PANEL */}
      {aiPanelOpen && (
        <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50 flex justify-end">
          <aside className="w-full md:w-[480px] bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
            <div className="bg-slate-900 text-white p-6 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-slate-800 rounded-xl"><Sparkles size={22} className="text-teal-400" /></div>
                <div>
                  <h3 className="font-black text-lg leading-tight">Fiscal Copilot</h3>
                  <p className="text-slate-400 text-xs uppercase tracking-wider font-bold mt-1">
                    {effectiveApiKey ? "Gemini AI + Local Engine" : "Offline Diagnostics Engine"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowKeyInput(!showKeyInput)}
                  title="Configure Gemini API Key"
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
                  Optional Gemini API Key (saved locally in browser)
                </label>
                <input
                  type="password"
                  value={userApiKey}
                  onChange={(e) => saveApiKey(e.target.value)}
                  placeholder="AIzaSy... (leave blank to use built-in fiscal engine)"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white outline-none focus:border-teal-400"
                />
              </div>
            )}

            <div className="p-6 border-b border-slate-100 bg-slate-50 shrink-0">
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Analysis Persona</p>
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
              {aiResponse ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm leading-relaxed whitespace-pre-wrap text-sm text-slate-700">
                  {aiResponse}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center px-8 opacity-60">
                  <FileText size={48} className="text-slate-300 mb-4" />
                  <p className="text-slate-500 font-medium">Ready to analyze {activeState ? `${activeState} State` : 'workspace'} data.</p>
                </div>
              )}
            </div>

            <div className="p-6 bg-white border-t border-slate-200 shrink-0">
              <button
                onClick={invokeGeminiAI}
                disabled={aiLoading}
                className="w-full py-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white rounded-2xl font-black flex items-center justify-center gap-2 transition-colors shadow-xl"
              >
                {aiLoading ? (
                  <><Activity size={20} className="animate-spin text-teal-400" /> Processing Analysis...</>
                ) : (
                  <><Sparkles size={20} className="text-teal-400" /> Generate {aiMode === 'explanation' ? 'Explanation' : 'Brief'}</>
                )}
              </button>
              {!effectiveApiKey && (
                <div className="mt-3 flex items-start gap-2 text-[11px] text-teal-800 bg-teal-50 p-3 rounded-xl border border-teal-200">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-teal-600" />
                  <span>Running in Instant Offline Diagnostics Mode. Click the key icon above to connect a live Gemini API key.</span>
                </div>
              )}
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
    type: 'bar',
    metric: 'budget_vs_actual',
    selectedMdaId: ''
  });

  const CHART_TYPES = [
    { id: 'bar', label: 'Bar Chart', icon: BarChart3 },
    { id: 'area', label: 'Area Chart', icon: AreaChart },
    { id: 'line', label: 'Line Trend', icon: LineChart },
    { id: 'pie', label: 'Donut / Pie', icon: PieChart },
    { id: 'composed', label: 'Composed', icon: TrendingUp },
    { id: 'comparison', label: 'Comparison', icon: Layers }
  ];

  const METRICS = [
    { id: 'budget_vs_actual', label: 'Budget vs Performance (Multi-Year)' },
    { id: 'total_revenue', label: 'Aggregate Approved Trend' },
    { id: 'total_expenditure', label: 'Full Year Performance Trend' },
    { id: 'revenue_mix', label: 'Revenue Mix (FAAC / IGR / Grants / CDF)' },
    { id: 'expenditure_split', label: 'Expenditure Split (Recurrent vs CAPEX)' },
    { id: 'stage_variance', label: 'Stage Variance (Draft / Proposed / Approved)' },
    { id: 'mda_comparison', label: 'MDA Allocation vs Released' },
    { id: 'mda_execution', label: 'MDA Execution % Leaderboard' }
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[60] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 p-6 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <PieChart className="text-teal-400" size={24} />
            <h3 className="font-black text-xl">Configure Analytics Chart</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X /></button>
        </div>

        <div className="p-6 md:p-8 space-y-6 overflow-y-auto">
          <div>
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">Chart Title</label>
            <input
              type="text"
              placeholder="e.g. Health Sector vs Total Budget"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none font-bold"
              value={config.title}
              onChange={e => setConfig({ ...config, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">Visualization Type</label>
              <div className="grid grid-cols-2 gap-2">
                {CHART_TYPES.map(t => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setConfig({ ...config, type: t.id })}
                      className={`px-3 py-2.5 text-xs font-bold rounded-xl border text-left flex items-center justify-between transition-all ${config.type === t.id ? 'bg-teal-50 border-teal-500 text-teal-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                    >
                      <span>{t.label}</span>
                      <Icon size={14} />
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">Core Metric</label>
              <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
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
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Deploy Chart to Workspace
          </button>
        </div>
      </div>
    </div>
  );
}

function AnalyticsChartVisual({ chart, trendData, displayedYears, mdas, budgetData, totals, height = 260 }) {
  // 1. Revenue Mix
  if (chart.metric === 'revenue_mix') {
    const app = budgetData.approved;
    const data = [
      { name: 'FAAC', value: app.faac || 0 },
      { name: 'IGR', value: app.igr || 0 },
      { name: 'Aids & Grants', value: app.aidsAndGrants || 0 },
      { name: 'CDF Receipts', value: app.cdfReceipts || 0 },
      { name: 'Opening Bal.', value: app.openingBalance || 0 }
    ].filter(d => d.value > 0);

    if (data.length === 0) {
      return <EmptyChartState message="Enter Approved Revenue figures in State Summary to populate this chart." />;
    }

    if (chart.type === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <RechartsPieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="52%" outerRadius="82%" paddingAngle={3}>
              {data.map((_, i) => <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />)}
            </Pie>
            <Tooltip formatter={(v) => formatCurrency(v)} />
            <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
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
          <Bar dataKey="value" name="Approved Amount" fill="#0d9488" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 2. Expenditure Split
  if (chart.metric === 'expenditure_split') {
    const app = budgetData.approved;
    const data = [
      { name: 'Capital Exp.', value: app.capitalExpenditure || 0 },
      { name: 'Personnel', value: app.personnel || 0 },
      { name: 'Non-Debt Rec.', value: app.otherNonDebt || 0 },
      { name: 'Debt Service', value: app.debtService || 0 }
    ].filter(d => d.value > 0);

    if (data.length === 0) {
      return <EmptyChartState message="Enter Approved Expenditure figures in State Summary to populate this chart." />;
    }

    if (chart.type === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <RechartsPieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="52%" outerRadius="82%" paddingAngle={3}>
              {data.map((_, i) => <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />)}
            </Pie>
            <Tooltip formatter={(v) => formatCurrency(v)} />
            <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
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
          <Bar dataKey="value" name="Approved Amount" fill="#4f46e5" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 3. Stage Variance (Draft vs Proposed vs Approved)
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
          <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
          <Bar dataKey="revenue" name="Total Revenue" fill="#0d9488" radius={[6, 6, 0, 0]} />
          <Bar dataKey="expenditure" name="Total Expenditure" fill="#0f172a" radius={[6, 6, 0, 0]} />
          <Bar dataKey="capex" name="Capital Exp." fill="#4f46e5" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 4. MDA Comparison (Allocation vs Released)
  if (chart.metric === 'mda_comparison') {
    const data = mdas.slice(0, 8).map(m => ({
      name: (m.name || `MDA ${m.code}`).slice(0, 18),
      fullName: m.name || `MDA ${m.code}`,
      allocation: m.topAllocation || 0,
      released: m.topReleased || 0
    }));

    if (data.length === 0) {
      return <EmptyChartState message="Add MDAs in the MDA Budgets tab to compare sectoral allocations." />;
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
                  <span className="text-slate-700 truncate max-w-[60%]">{m.fullName}</span>
                  <span className="text-slate-900">
                    {formatShortCurrency(m.released)} / {formatShortCurrency(m.allocation)} ({Math.round(relPct)}%)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${allocPct}%` }}
                  />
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
          <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
          <Bar dataKey="allocation" name="Approved" fill="#4f46e5" radius={[6, 6, 0, 0]} />
          <Bar dataKey="released" name="Released" fill="#0d9488" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 5. MDA Execution Leaderboard (%)
  if (chart.metric === 'mda_execution') {
    const data = mdas
      .filter(m => m.topAllocation > 0)
      .map(m => ({
        name: (m.name || `MDA ${m.code}`).slice(0, 18),
        execution: Number(((m.topReleased / m.topAllocation) * 100).toFixed(1))
      }))
      .sort((a, b) => b.execution - a.execution);

    if (data.length === 0) {
      return <EmptyChartState message="Enter MDA allocations and releases to view the Execution Leaderboard." />;
    }

    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 20, left: 16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: '#334155' }} width={115} />
          <Tooltip formatter={(v) => [`${v}%`, 'Execution Rate']} />
          <Bar dataKey="execution" name="Execution %" fill="#0d9488" radius={[0, 8, 8, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 6. Multi-Year Time Series (budget_vs_actual, total_revenue, total_expenditure)
  if (displayedYears.length === 0) {
    return <EmptyChartState message="No years selected in range. Update fiscal range in State Summary tab." />;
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
          <Tooltip formatter={(v, name) => name === 'Exec. %' ? [`${v}%`, name] : [formatCurrency(v), name]} />
          <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
          <Bar yAxisId="left" dataKey="approved" name="Approved" fill="#0d9488" radius={[6, 6, 0, 0]} />
          <Bar yAxisId="left" dataKey="performance" name="Performance" fill="#0f172a" radius={[6, 6, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey="execRate" name="Exec. %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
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

function AnalyticsChartCard({ chart, trendData, onRemove, onExpand, displayedYears, mdas, budgetData, totals }) {
  return (
    <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm p-6 flex flex-col hover:shadow-md transition-shadow group relative overflow-hidden">
      <div className="flex justify-between items-start mb-3 relative z-10">
        <div>
          <span className="px-2 py-1 bg-slate-100 text-[10px] font-black text-slate-500 rounded-lg uppercase tracking-widest mb-2 inline-block">
            {chart.type} • {chart.metric.replace(/_/g, ' ')}
          </span>
          <h4 className="text-lg font-black text-slate-800 leading-tight">{chart.title}</h4>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onExpand} title="Expand Chart" className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-colors">
            <Maximize2 size={16} />
          </button>
          <button onClick={onRemove} title="Remove Chart" className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 relative min-h-[260px]">
        <AnalyticsChartVisual
          chart={chart}
          trendData={trendData}
          displayedYears={displayedYears}
          mdas={mdas}
          budgetData={budgetData}
          totals={totals}
          height={260}
        />
      </div>

      <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        <span>Analysis Ready</span>
        <span className="flex items-center gap-1"><Activity size={12} className="text-teal-500" /> Live Workspace</span>
      </div>
    </div>
  );
}
