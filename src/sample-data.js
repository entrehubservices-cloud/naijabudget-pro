// Sample data, constants, and safe formatting helpers for NaijaBudget Pro

export const CHART_PALETTE = [
  "#0d9488", // teal-600
  "#4f46e5", // indigo-600
  "#0f172a", // slate-900
  "#f59e0b", // amber-500
  "#06b6d4", // cyan-500
  "#ec4899", // pink-500
  "#8b5cf6", // violet-500
  "#10b981"  // emerald-500
];

export const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River",
  "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano",
  "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun",
  "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
];

export const FISCAL_YEARS = Array.from({ length: 21 }, (_, i) => 2020 + i);

export const KADUNA_MDAS = [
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

export const INITIAL_BUDGET = {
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

export const INITIAL_ECO_CLASS = {
  personnel: 0,
  overhead: 0,
  otherRecurrent: 0,
  capital: 0
};

export const SAMPLE_DATASETS = {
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
      { id: 101, title: "Where the State's Money Comes From", type: "pie", metric: "revenue_mix", showLegend: false, selectedMdaId: "" },
      { id: 102, title: "How the State Plans to Spend Its Money", type: "pie", metric: "expenditure_split", showLegend: false, selectedMdaId: "" },
      { id: 103, title: "Multi-Year Budget vs Actual Spending", type: "composed", metric: "budget_vs_actual", showLegend: true, selectedMdaId: "" },
      { id: 104, title: "Ministry Budgets vs Money Released", type: "comparison", metric: "mda_comparison", showLegend: false, selectedMdaId: "" }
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
      { id: 201, title: "Where Lagos Gets Its Money", type: "pie", metric: "revenue_mix", showLegend: false, selectedMdaId: "" },
      { id: 202, title: "Where the Money Goes", type: "pie", metric: "expenditure_split", showLegend: false, selectedMdaId: "" },
      { id: 203, title: "Lagos 5-Year Budget Growth", type: "composed", metric: "budget_vs_actual", showLegend: true, selectedMdaId: "" },
      { id: 204, title: "Ministry Release Leaderboard (%)", type: "bar", metric: "mda_execution", showLegend: false, selectedMdaId: "" }
    ]
  }
};

export const parseCurrency = (val) => {
  if (typeof val === 'number') return val;
  const clean = val.toString().replace(/[^0-9.-]/g, '');
  return clean === "" ? 0 : parseFloat(clean);
};

export const formatCurrency = (val) => {
  if (val === undefined || isNaN(val)) return "₦0.00";
  return "₦" + Number(val).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const formatShortCurrency = (val) => {
  if (val === undefined || isNaN(val)) return "₦0";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1000000000000) return sign + '₦' + (abs / 1000000000000).toFixed(2) + 'T';
  if (abs >= 1000000000) return sign + '₦' + (abs / 1000000000).toFixed(1) + 'B';
  if (abs >= 1000000) return sign + '₦' + (abs / 1000000).toFixed(1) + 'M';
  if (abs >= 1000) return sign + '₦' + (abs / 1000).toFixed(1) + 'K';
  return sign + '₦' + abs.toFixed(0);
};

export const sumEco = (eco) => {
  if (typeof eco === 'number') return eco;
  if (!eco) return 0;
  return (eco.personnel || 0) + (eco.overhead || 0) + (eco.otherRecurrent || 0) + (eco.capital || 0);
};

export const sumRecurrent = (eco) => {
  if (!eco || typeof eco === 'number') return 0;
  return (eco.personnel || 0) + (eco.overhead || 0) + (eco.otherRecurrent || 0);
};

export const calculateBudgetTotals = (data) => {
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
