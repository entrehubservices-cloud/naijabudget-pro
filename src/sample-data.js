// Constants, Nigerian State / Kaduna NCOA structures, and safe formatting helpers for NaijaBudget Pro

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

export const NIGERIA_STATE_CENTERS = {
  Abia: [5.4527, 7.5248],
  Adamawa: [9.3265, 12.3984],
  "Akwa Ibom": [4.9057, 7.8537],
  Anambra: [6.2209, 6.937],
  Bauchi: [10.3158, 9.8442],
  Bayelsa: [4.7719, 6.0699],
  Benue: [7.3369, 8.7404],
  Borno: [11.8846, 13.152],
  "Cross River": [5.8702, 8.5988],
  Delta: [5.704, 5.9339],
  Ebonyi: [6.2649, 8.0137],
  Edo: [6.6342, 5.9304],
  Ekiti: [7.719, 5.311],
  Enugu: [6.5364, 7.4356],
  FCT: [9.0765, 7.3986],
  Gombe: [10.3638, 11.1928],
  Imo: [5.572, 7.0588],
  Jigawa: [12.228, 9.5616],
  Kaduna: [10.5105, 7.4165],
  Kano: [12.0022, 8.592],
  Katsina: [12.9908, 7.6018],
  Kebbi: [12.4539, 4.1975],
  Kogi: [7.7337, 6.6906],
  Kwara: [8.9669, 4.3874],
  Lagos: [6.5244, 3.3792],
  Nasarawa: [8.538, 8.322],
  Niger: [9.9309, 5.5983],
  Ogun: [6.998, 3.4737],
  Ondo: [7.0885, 4.8417],
  Osun: [7.5629, 4.52],
  Oyo: [8.1574, 3.6147],
  Plateau: [9.2182, 9.5179],
  Rivers: [4.8396, 6.9112],
  Sokoto: [13.0533, 5.2476],
  Taraba: [7.9994, 10.774],
  Yobe: [12.2939, 11.439],
  Zamfara: [12.1222, 6.2236]
};

export const KADUNA_LGAS = [
  "Birnin Gwari", "Chikun", "Giwa", "Igabi", "Ikara", "Jaba", "Jema'a", "Kachia",
  "Kaduna North", "Kaduna South", "Kagarko", "Kajuru", "Kaura", "Kauru", "Kubau",
  "Kudan", "Lere", "Makarfi", "Sabon Gari", "Sanga", "Soba", "Zangon Kataf", "Zaria"
];

export const FISCAL_YEARS = Array.from({ length: 21 }, (_, i) => 2020 + i);

export const REPORTING_PERIODS = [
  { id: "Q1", label: "Q1 (Jan - Mar)", proRataPct: 25 },
  { id: "Q2", label: "Q2 (Jan - Jun)", proRataPct: 50 },
  { id: "Q3", label: "Q3 (Jan - Sep)", proRataPct: 75 },
  { id: "Q4", label: "Q4 / Full Year (Jan - Dec)", proRataPct: 100 }
];

// Official Kaduna State MDAs including Education Sector NCOA sub-agencies (Sector 0517)
export const KADUNA_MDAS = [
  "Ministry of Education (051700100100)",
  "Kaduna State Universal Basic Education Board - KADSUBEB (051700300100)",
  "Kaduna State University - KASU (051702100100)",
  "Nuhu Bamalli Polytechnic, Zaria (051701800100)",
  "College of Education, Gidan Waya (051701900100)",
  "Kaduna State Schools Quality Assurance Authority - KSSQAA (051701000100)",
  "Kaduna State Teachers Service Board - TSB (051705400100)",
  "Kaduna State Scholarship and Loans Board (051705600100)",
  "Kaduna State Library Board (051700800100)",
  "Ministry of Health (052100100100)",
  "Ministry of Public Works and Infrastructure (023400100100)",
  "Ministry of Agriculture (021500100100)",
  "Ministry of Finance (022000100100)",
  "Planning and Budget Commission (023800100100)",
  "Ministry of Justice / Attorney General (032600100100)",
  "Ministry for Local Government Affairs (055100100100)",
  "Ministry of Housing and Urban Development (025300100100)",
  "Ministry of Human Services and Social Development (051400100100)",
  "Ministry of Environment and Natural Resources (053500100100)",
  "Ministry of Business, Innovation and Technology (022200100100)",
  "Ministry of Internal Security and Home Affairs (012400100100)",
  "Ministry of Sports Development (053900100100)",
  "Ministry of Youth Development (051300100100)"
];

export const EDUCATION_NCOA_MDAS = [
  { code: "051700100100", name: "Ministry of Education (HQ & Secondary Schools)" },
  { code: "051700300100", name: "Kaduna State Universal Basic Education Board (KADSUBEB)" },
  { code: "051702100100", name: "Kaduna State University (KASU)" },
  { code: "051701800100", name: "Nuhu Bamalli Polytechnic, Zaria" },
  { code: "051701900100", name: "College of Education, Gidan Waya" },
  { code: "051701000100", name: "Kaduna State Schools Quality Assurance Authority (KSSQAA)" },
  { code: "051705400100", name: "Kaduna State Teachers Service Board (TSB)" },
  { code: "051705600100", name: "Kaduna State Scholarship and Loans Board" },
  { code: "051700800100", name: "Kaduna State Library Board" }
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
