// Constants, All-State Nigerian NCOA Sector Templates, and safe formatting helpers for NaijaBudget Pro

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

// Official Nigerian National Chart of Accounts (NCOA) 4 Broad Sectors
export const NCOA_SECTORS = [
  { id: "01", name: "Administrative Sector", color: "#475569" },
  { id: "02", name: "Economic Sector", color: "#4f46e5" },
  { id: "03", name: "Law and Justice Sector", color: "#f59e0b" },
  { id: "05", name: "Social Sector", color: "#0d9488" }
];

// Universal Nigerian State NCOA MDA baseline (applies to every state, customized with state-peculiar agencies below)
const UNIVERSAL_STATE_NCOA_MDAS = (state) => [
  // 01 Administrative Sector
  { code: "011100100100", sector: "01", name: "Government House / Office of the Governor" },
  { code: "011200300100", sector: "01", name: `${state} State House of Assembly` },
  { code: "012300100100", sector: "01", name: "Ministry of Information & Communication" },
  { code: "012400100100", sector: "01", name: "Ministry of Internal Security & Home Affairs" },
  { code: "012500100100", sector: "01", name: "Office of the Head of Civil Service" },
  // 02 Economic Sector
  { code: "021500100100", sector: "02", name: "Ministry of Agriculture & Food Security" },
  { code: "022000100100", sector: "02", name: "Ministry of Finance" },
  { code: "022000800100", sector: "02", name: `${state} Internal Revenue Service (IRS)` },
  { code: "022200100100", sector: "02", name: "Ministry of Commerce, Industry & Investment" },
  { code: "023400100100", sector: "02", name: "Ministry of Public Works & Infrastructure" },
  { code: "023800100100", sector: "02", name: "Ministry of Budget & Economic Planning" },
  { code: "025200100100", sector: "02", name: "Ministry of Water Resources" },
  { code: "025300100100", sector: "02", name: "Ministry of Housing & Urban Development" },
  // 03 Law and Justice Sector
  { code: "031800100100", sector: "03", name: `${state} State Judiciary (High Court & Courts)` },
  { code: "032600100100", sector: "03", name: "Ministry of Justice / Attorney General" },
  // 05 Social Sector
  { code: "051300100100", sector: "05", name: "Ministry of Youth & Sports Development" },
  { code: "051400100100", sector: "05", name: "Ministry of Women Affairs & Social Development" },
  { code: "051700100100", sector: "05", name: "Ministry of Education" },
  { code: "051700300100", sector: "05", name: `${state} Universal Basic Education Board (SUBEB)` },
  { code: "052100100100", sector: "05", name: "Ministry of Health" },
  { code: "052100300100", sector: "05", name: `${state} Primary Health Care Development Agency` },
  { code: "053500100100", sector: "05", name: "Ministry of Environment & Natural Resources" },
  { code: "055100100100", sector: "05", name: "Ministry for Local Government & Chieftaincy Affairs" }
];

// State-peculiar NCOA agencies for states with distinct institutional structures
const STATE_PECULIAR_NCOA_OVERRIDES = {
  Kaduna: [
    { code: "011100100100", sector: "01", name: "Government House" },
    { code: "011200300100", sector: "01", name: "Kaduna State House of Assembly" },
    { code: "012400100100", sector: "01", name: "Ministry of Internal Security & Home Affairs" },
    { code: "016100100100", sector: "01", name: "Secretary to the State Government (SSG)" },
    { code: "021500100100", sector: "02", name: "Ministry of Agriculture" },
    { code: "022000100100", sector: "02", name: "Ministry of Finance" },
    { code: "022000800100", sector: "02", name: "Kaduna State Internal Revenue Service (KADIRS)" },
    { code: "022200100100", sector: "02", name: "Ministry of Business, Innovation & Technology" },
    { code: "023400100100", sector: "02", name: "Ministry of Public Works & Infrastructure" },
    { code: "023800100100", sector: "02", name: "Planning and Budget Commission (PBC)" },
    { code: "025210200100", sector: "02", name: "Kaduna State Water Corporation (KADSWAC)" },
    { code: "025300100100", sector: "02", name: "Ministry of Housing & Urban Development" },
    { code: "031800100100", sector: "03", name: "Kaduna State Judiciary (High Court & Sharia Court)" },
    { code: "032600100100", sector: "03", name: "Ministry of Justice / Attorney General" },
    { code: "051400100100", sector: "05", name: "Ministry of Human Services & Social Development" },
    { code: "051700100100", sector: "05", name: "Ministry of Education" },
    { code: "051700300100", sector: "05", name: "Kaduna State Universal Basic Education Board (KADSUBEB)" },
    { code: "051702100100", sector: "05", name: "Kaduna State University (KASU)" },
    { code: "051701800100", sector: "05", name: "Nuhu Bamalli Polytechnic, Zaria" },
    { code: "051701900100", sector: "05", name: "College of Education, Gidan Waya" },
    { code: "051701000100", sector: "05", name: "Kaduna State Schools Quality Assurance Authority (KSSQAA)" },
    { code: "052100100100", sector: "05", name: "Ministry of Health" },
    { code: "052100300100", sector: "05", name: "Kaduna State Primary Health Care Board (KSPHCB)" },
    { code: "053500100100", sector: "05", name: "Ministry of Environment & Natural Resources" },
    { code: "053900100100", sector: "05", name: "Ministry of Sports Development" },
    { code: "055100100100", sector: "05", name: "Ministry for Local Government Affairs" }
  ],
  Lagos: [
    { code: "011100100100", sector: "01", name: "Office of the Governor / Cabinet Office" },
    { code: "011200300100", sector: "01", name: "Lagos State House of Assembly" },
    { code: "012300100100", sector: "01", name: "Ministry of Information & Strategy" },
    { code: "021500100100", sector: "02", name: "Ministry of Agriculture & Food Systems" },
    { code: "022000100100", sector: "02", name: "Ministry of Finance" },
    { code: "022000800100", sector: "02", name: "Lagos Internal Revenue Service (LIRS)" },
    { code: "022900100100", sector: "02", name: "Ministry of Transportation & LAMATA" },
    { code: "023400100100", sector: "02", name: "Ministry of Works & Infrastructure" },
    { code: "023800100100", sector: "02", name: "Ministry of Economic Planning & Budget (MEPB)" },
    { code: "025300100100", sector: "02", name: "Ministry of Physical Planning, Housing & Waterfront" },
    { code: "031800100100", sector: "03", name: "Lagos State Judiciary" },
    { code: "032600100100", sector: "03", name: "Ministry of Justice" },
    { code: "051700100100", sector: "05", name: "Ministry of Basic & Secondary Education" },
    { code: "051700300100", sector: "05", name: "Lagos State Universal Basic Education Board (LASUBEB)" },
    { code: "051702100100", sector: "05", name: "Lagos State University (LASU) & Tertiary Education" },
    { code: "052100100100", sector: "05", name: "Ministry of Health & LASUTH" },
    { code: "053500100100", sector: "05", name: "Ministry of Environment & Water Resources (LAWMA)" },
    { code: "051400100100", sector: "05", name: "Ministry of Youth, Sports & Social Development" }
  ],
  FCT: [
    { code: "011100100100", sector: "01", name: "Office of the Honourable Minister (FCTA)" },
    { code: "012500100100", sector: "01", name: "Area Council Services Secretariat" },
    { code: "021500100100", sector: "02", name: "Agriculture & Rural Development Secretariat" },
    { code: "022000800100", sector: "02", name: "FCT Internal Revenue Service (FCT-IRS)" },
    { code: "022900100100", sector: "02", name: "Transportation Secretariat" },
    { code: "023400100100", sector: "02", name: "Federal Capital Development Authority (FCDA)" },
    { code: "023800100100", sector: "02", name: "Economic Planning, Revenue Generation & PPP Secretariat" },
    { code: "032600100100", sector: "03", name: "Legal Services Secretariat & FCT Courts" },
    { code: "051700100100", sector: "05", name: "Education Secretariat & FCT-UBEB" },
    { code: "052100100100", sector: "05", name: "Health & Human Services Secretariat" },
    { code: "051400100100", sector: "05", name: "Social Development Secretariat & Women Affairs" },
    { code: "053500100100", sector: "05", name: "Abuja Environmental Protection Board (AEPB)" }
  ],
  Kano: [
    { code: "011100100100", sector: "01", name: "Government House & SSG" },
    { code: "011200300100", sector: "01", name: "Kano State House of Assembly" },
    { code: "021500100100", sector: "02", name: "Ministry of Agriculture & Natural Resources" },
    { code: "022000100100", sector: "02", name: "Ministry of Finance & Kano IRS (KIRS)" },
    { code: "023400100100", sector: "02", name: "Ministry of Works & Infrastructure (KNUPDA)" },
    { code: "023800100100", sector: "02", name: "Ministry of Planning & Budget" },
    { code: "025200100100", sector: "02", name: "Ministry of Water Resources" },
    { code: "032600100100", sector: "03", name: "Ministry of Justice & Judiciary" },
    { code: "051700100100", sector: "05", name: "Ministry of Education & KSUBEB" },
    { code: "051702100100", sector: "05", name: "Ministry of Higher Education (ADUSTECH / YUMSUK)" },
    { code: "052100100100", sector: "05", name: "Ministry of Health & Primary Health Care" },
    { code: "053500100100", sector: "05", name: "Ministry of Environment & Climate Change" }
  ],
  Rivers: [
    { code: "011100100100", sector: "01", name: "Government House & SSG" },
    { code: "011200300100", sector: "01", name: "Rivers State House of Assembly" },
    { code: "021500100100", sector: "02", name: "Ministry of Agriculture" },
    { code: "022000100100", sector: "02", name: "Ministry of Finance & Rivers IRS (RIRS)" },
    { code: "023400100100", sector: "02", name: "Ministry of Works & Special Projects" },
    { code: "023800100100", sector: "02", name: "Ministry of Budget & Economic Planning" },
    { code: "025300100100", sector: "02", name: "Ministry of Housing & Urban Development" },
    { code: "032600100100", sector: "03", name: "Ministry of Justice & Rivers Judiciary" },
    { code: "051700100100", sector: "05", name: "Ministry of Education, RSSUBEB & RSU" },
    { code: "052100100100", sector: "05", name: "Ministry of Health & RSPHCMB" },
    { code: "053500100100", sector: "05", name: "Ministry of Environment" },
    { code: "051400100100", sector: "05", name: "Ministry of Social Welfare, Women & Youth" }
  ]
};

export const getStateNcoaMdas = (stateName) => {
  if (!stateName) return [];
  if (STATE_PECULIAR_NCOA_OVERRIDES[stateName]) {
    return STATE_PECULIAR_NCOA_OVERRIDES[stateName];
  }
  return UNIVERSAL_STATE_NCOA_MDAS(stateName);
};

// Preserved export for BudgetAnalyzerApp MDA dropdown compatibility
export const KADUNA_MDAS = [
  "Ministry of Education (051700100100)",
  "Kaduna State Universal Basic Education Board - KADSUBEB (051700300100)",
  "Kaduna State University - KASU (051702100100)",
  "Nuhu Bamalli Polytechnic, Zaria (051701800100)",
  "College of Education, Gidan Waya (051701900100)",
  "Kaduna State Schools Quality Assurance Authority - KSSQAA (051701000100)",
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
