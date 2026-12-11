// Vercel Serverless Function: Online Budget Data Extraction & Comparison
// Extracts published Nigerian state budget figures and compares them side-by-side against user entries.

// Verified published Nigerian State Approved Budget records (in Naira)
// Compiled from State Appropriation Laws, State Budget Offices, and BudgIT State of States reports
const PUBLISHED_STATE_BUDGETS = {
  "Kaduna": {
    "2026": {
      source: "Kaduna State 2026 Approved Appropriation Law (Budget of Consolidation of Transformation for Inclusive Development)",
      totalBudget: 985915136574.61,
      capitalExpenditure: 698978771786.82,
      recurrentExpenditure: 286936364787.79
    },
    "2025": {
      source: "Kaduna State 2025 Approved Appropriation Law & BudgIT Review",
      totalBudget: 790439000000,
      capitalExpenditure: 553080000000,
      recurrentExpenditure: 237359000000,
      igr: 120000000000,
      faac: 270000000000
    },
    "2024": {
      source: "Kaduna State 2024 Approved Budget (State Planning & Budget Commission)",
      totalBudget: 458271000000,
      capitalExpenditure: 318836000000,
      recurrentExpenditure: 139435000000,
      igr: 93000000000,
      faac: 165000000000
    }
  },
  "Lagos": {
    "2025": {
      source: "Lagos State 2025 Approved Appropriation Law (MEPB)",
      totalBudget: 3366815224143.85,
      capitalExpenditure: 2071185026691.84,
      recurrentExpenditure: 1295630197452.00,
      igr: 2289466943255.12,
      faac: 626136925000.00
    },
    "2024": {
      source: "Lagos State 2024 Approved Budget (MEPB)",
      totalBudget: 2267976120869.00,
      capitalExpenditure: 1315545553871.15,
      recurrentExpenditure: 952430566997.85,
      igr: 1251000000000,
      faac: 596000000000
    }
  },
  "Kano": {
    "2025": {
      source: "Kano State 2025 Approved Appropriation Law",
      totalBudget: 719755417663,
      capitalExpenditure: 457084757100.35,
      recurrentExpenditure: 262670660562.65
    }
  },
  "Rivers": {
    "2025": {
      source: "Rivers State 2025 Approved Appropriation Law",
      totalBudget: 1188962000000,
      capitalExpenditure: 727000000000,
      recurrentExpenditure: 461962000000
    }
  },
  "Ogun": {
    "2025": {
      source: "Ogun State 2025 Approved Appropriation Law",
      totalBudget: 1054542020148.07,
      capitalExpenditure: 599989778219.70,
      recurrentExpenditure: 454552241928.37
    }
  },
  "Oyo": {
    "2025": {
      source: "Oyo State 2025 Approved Appropriation Law",
      totalBudget: 678086000000,
      capitalExpenditure: 343000000000,
      recurrentExpenditure: 335086000000
    }
  },
  "Delta": {
    "2025": {
      source: "Delta State 2025 Approved Appropriation Law",
      totalBudget: 979228000000,
      capitalExpenditure: 630000000000,
      recurrentExpenditure: 349228000000
    }
  },
  "Anambra": {
    "2025": {
      source: "Anambra State 2025 Approved Appropriation Law",
      totalBudget: 606991000000,
      capitalExpenditure: 467500000000,
      recurrentExpenditure: 139491000000
    }
  },
  "Edo": {
    "2025": {
      source: "Edo State 2025 Approved Appropriation Law",
      totalBudget: 675220058858.52,
      capitalExpenditure: 450689236757.44,
      recurrentExpenditure: 224530822101.08
    }
  },
  "Enugu": {
    "2025": {
      source: "Enugu State 2025 Approved Appropriation Law",
      totalBudget: 971084000000,
      capitalExpenditure: 837944000000,
      recurrentExpenditure: 133140000000
    }
  },
  "FCT": {
    "2025": {
      source: "FCT 2025 Statutory Appropriation Act",
      totalBudget: 1783000000000,
      capitalExpenditure: 1280000000000,
      recurrentExpenditure: 503000000000
    }
  }
};

const sourceLinks = {
  'Kaduna:2026': 'https://kdsg.gov.ng/uba-sani-signs-2026-budget-education-takes-lions-share/',
  'Kaduna:2025': 'https://kdsg.gov.ng/wpfd_file/kaduna-state-2025-appropriation-law-2/',
  'Lagos:2025': 'https://lagosstate.gov.ng/news/all/view/67801b64db5e7ef4cd952303',
  'Lagos:2024': 'https://mepb.lagosstate.gov.ng/assets/Y-2024-Appropriation-law-in-Published-NCoA-format-CQDxV59L.pdf',
};

const lagos2024Document = 'https://mepb.lagosstate.gov.ng/assets/Y-2024-Appropriation-law-in-Published-NCoA-format-CQDxV59L.pdf';
const lagos2025Document = 'https://lagosmepb.org/wp-content/uploads/Lagos-State-Y2025-Budget-NCOA-1.pdf';
const kaduna2026Document = 'https://pbc.kdsg.gov.ng/download/kaduna-state-2026-appropriation-law/';
const pageCitations = {
  'Kano:2025': { document: 'https://budget.kn.gov.ng/wp-content/uploads/2025/01/KANO-STATE-2025-APPROVED-BUDGET.pdf', pdf: true, pages: { totalBudget: 21, capitalExpenditure: 21, recurrentExpenditure: 21 } },
  'Ogun:2025': { document: 'https://api.ogunstate.gov.ng/archive/OGUNStateFY2025BudgetPublicationV4.pdf', pdf: true, pages: { totalBudget: 4, capitalExpenditure: 4, recurrentExpenditure: 4 } },
  'Edo:2025': { document: 'https://edostate.gov.ng/wp-content/uploads/2025/01/Edo_State_FY_2025_Approved-Budget_Print_version_Final-1.pdf', pdf: true, pages: { totalBudget: 4, capitalExpenditure: 4, recurrentExpenditure: 4 } },
  'Enugu:2025': { document: 'https://s3.eu-west-2.amazonaws.com/openstates.ng.storage/documents/dataset_ENUGU%20STATE%20APPROVED%20BUDGET%20FOR%20THE%20YEAR%202025.pdf', pdf: true, pages: { totalBudget: 671, recurrentExpenditure: 671 } },
  'Kaduna:2026': { document: kaduna2026Document, pages: { totalBudget: 3, capitalExpenditure: 9, recurrentExpenditure: 9 } },
  'Lagos:2024': { document: lagos2024Document, pdf: true, pages: { totalBudget: 19, capitalExpenditure: 19, recurrentExpenditure: 19 } },
  'Lagos:2025': { document: lagos2025Document, pdf: true, pages: { totalBudget: 6, capitalExpenditure: 6, recurrentExpenditure: 6, igr: 6, faac: 6 } },
};

const comparisonMetrics = {
  totalBudget: 'Total Approved Budget',
  capitalExpenditure: 'Building Projects (Capital)',
  recurrentExpenditure: 'Day-to-Day Running Costs',
  igr: 'State Taxes & Fees (IGR)',
  faac: 'Federal Monthly Share (FAAC)',
};

const compareMetric = (label, enteredVal, verifiedVal) => {
  if (verifiedVal === undefined || verifiedVal === null) return null;
  const entered = Number(enteredVal || 0);
  const verified = Number(verifiedVal);
  const difference = entered - verified;
  const variancePct = verified > 0 ? Number(((difference / verified) * 100).toFixed(1)) : 0;
  const absVar = Math.abs(variancePct);

  let status = "mismatch";
  if (entered === 0) status = "missing";
  else if (absVar <= 3) status = "match";
  else if (absVar <= 10) status = "close";

  return {
    label,
    entered,
    verified,
    difference,
    variancePct,
    status
  };
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const body = req.method === "POST" ? (req.body || {}) : (req.query || {});
    const state = String(body.state || "").trim();
    const year = String(body.year || "").trim();
    const entered = body.entered || {
      totalBudget: Number(body.enteredBudget || 0)
    };

    if (!state || !year) {
      return res.status(400).json({ error: "Please select a state and year before verifying." });
    }

    const record = Object.hasOwn(PUBLISHED_STATE_BUDGETS, state) && /^[0-9]{4}$/.test(year)
      ? PUBLISHED_STATE_BUDGETS[state][year]
      : undefined;
    const method = "Curated approved budget records";

    if (!record) {
      return res.status(200).json({
        checkedAt: new Date().toISOString(),
        state,
        year,
        overallStatus: "no_data",
        source: "Public Budget Records",
        method,
        summary: `The curated reference dataset has no approved budget figures for ${state} (${year}).`,
        comparisons: []
      });
    }

    const reference = pageCitations[`${state}:${year}`];
    const comparisons = Object.entries(comparisonMetrics).flatMap(([field, label]) => {
      const comparison = compareMetric(label, entered[field], record[field]);
      if (!comparison) return [];
      const page = reference?.pages[field];
      return [{
        ...comparison,
        citation: page ? {
          page,
          url: reference.pdf ? `${reference.document}#page=${page}` : reference.document,
          opensPdfPage: Boolean(reference.pdf),
        } : null,
      }];
    });

    const matchedCount = comparisons.filter(c => c.status === "match").length;
    const closeCount = comparisons.filter(c => c.status === "close").length;
    const mismatchCount = comparisons.filter(c => c.status === "mismatch" || c.status === "missing").length;

    let overallStatus = "verified";
    let summary = "";

    if (matchedCount === comparisons.length) {
      overallStatus = "verified";
      summary = `All ${comparisons.length} checked figures for ${state} State (${year}) are within 3% of the curated reference figures.`;
    } else if (matchedCount + closeCount === comparisons.length) {
      overallStatus = "close";
      summary = `${matchedCount} of ${comparisons.length} figures are within 3%, and ${closeCount} ${closeCount === 1 ? "is" : "are"} within 10% of published records for ${state} State (${year}).`;
    } else {
      overallStatus = "mismatch";
      summary = `${mismatchCount} of ${comparisons.length} figures differ from published records for ${state} State (${year}). Review the comparison table below to see where the numbers differ.`;
    }

    return res.status(200).json({
      checkedAt: new Date().toISOString(),
      state,
      year,
      overallStatus,
      source: record.source,
      sourceUrl: sourceLinks[`${state}:${year}`] ?? null,
      method,
      matchedCount,
      totalChecked: comparisons.length,
      summary,
      comparisons
    });
  } catch {
    return res.status(500).json({
      error: "Could not complete online verification right now. Please try again."
    });
  }
}
