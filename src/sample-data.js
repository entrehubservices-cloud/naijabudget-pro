// Constants and safe formatting helpers for NaijaBudget Pro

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
