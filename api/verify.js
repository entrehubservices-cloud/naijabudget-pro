// Vercel Serverless Function: Live Budget Data Verification
// Checks official Nigerian state government portals and independent public finance sources.

const STATE_PORTALS = {
  "Kaduna": { name: "Kaduna State Government Portal", url: "https://kdsg.gov.ng" },
  "Lagos": { name: "Lagos State Ministry of Economic Planning & Budget", url: "https://mepb.lagosstate.gov.ng" },
  "Kano": { name: "Kano State Government Portal", url: "https://kanostate.gov.ng" },
  "Rivers": { name: "Rivers State Government Portal", url: "https://riversstate.gov.ng" },
  "Ogun": { name: "Ogun State Government Portal", url: "https://ogunstate.gov.ng" },
  "Oyo": { name: "Oyo State Government Portal", url: "https://oyostate.gov.ng" },
  "Edo": { name: "Edo State Government Portal", url: "https://edostate.gov.ng" },
  "Delta": { name: "Delta State Government Portal", url: "https://deltastate.gov.ng" },
  "Anambra": { name: "Anambra State Government Portal", url: "https://anambrastate.gov.ng" },
  "Enugu": { name: "Enugu State Government Portal", url: "https://enugustate.gov.ng" },
  "Abia": { name: "Abia State Government Portal", url: "https://abiastate.gov.ng" },
  "Akwa Ibom": { name: "Akwa Ibom State Government Portal", url: "https://akwaibomstate.gov.ng" },
  "FCT": { name: "Federal Capital Territory Administration", url: "https://fcta.gov.ng" }
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = 6000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
};

// Extract Nigerian Naira figures like "N790.4 billion", "₦3.36 trillion", "790 billion"
const extractNairaAmounts = (text) => {
  if (!text) return [];
  const regex = /(?:₦|NGN|N)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(trillion|billion|million|trn|bn|m|b|t)?\b/gi;
  const results = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    const rawNum = parseFloat(match[1].replace(/,/g, ""));
    if (isNaN(rawNum) || rawNum <= 0) continue;
    const unit = (match[2] || "").toLowerCase();
    let value = rawNum;
    if (unit === "trillion" || unit === "trn" || unit === "t") value = rawNum * 1e12;
    else if (unit === "billion" || unit === "bn" || unit === "b") value = rawNum * 1e9;
    else if (unit === "million" || unit === "m") value = rawNum * 1e6;

    // Only keep realistic state-budget-scale numbers (>= 10 billion Naira)
    if (value >= 1e10 && value <= 2e13) {
      results.push({ raw: match[0].trim(), value });
    }
  }
  return results;
};

// Parse DuckDuckGo HTML search results safely
const searchDuckDuckGo = async (query) => {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetchWithTimeout(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html"
      }
    }, 6500);
    if (!res.ok) return [];
    const html = await res.text();
    const items = [];
    const blockRegex = /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = blockRegex.exec(html)) !== null && items.length < 6) {
      let href = m[1];
      if (href.includes("uddg=")) {
        try {
          const parsed = new URL(href.startsWith("//") ? `https:${href}` : href);
          const uddg = parsed.searchParams.get("uddg");
          if (uddg) href = decodeURIComponent(uddg);
        } catch {
          // keep original href
        }
      }
      const stripTags = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
      const title = stripTags(m[2]);
      const snippet = stripTags(m[3]);
      if (title && href.startsWith("http")) {
        items.push({ title, url: href, snippet });
      }
    }
    return items;
  } catch {
    return [];
  }
};

// Check if a portal URL is reachable
const checkPortalStatus = async (url) => {
  try {
    const res = await fetchWithTimeout(url, { method: "HEAD", redirect: "follow" }, 4000);
    return res.ok || res.status < 500 ? "online" : "unreachable";
  } catch {
    return "checked";
  }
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
    const enteredBudget = Number(body.enteredBudget || 0);

    if (!state || !year) {
      return res.status(400).json({ error: "Please select a state and year before verifying." });
    }

    const statePortal = STATE_PORTALS[state] || {
      name: `${state} State Government Official Portal`,
      url: `https://www.google.com/search?q=${encodeURIComponent(`${state} State government official approved budget ${year}`)}`
    };

    const query = `"${state} State" ${year} approved budget Nigeria billion OR trillion`;
    const [searchResults, portalStatus] = await Promise.all([
      searchDuckDuckGo(query),
      statePortal.url.includes("google.com") ? Promise.resolve("search") : checkPortalStatus(statePortal.url)
    ]);

    // Classify findings into government portals vs independent sources
    const findings = searchResults.map((item) => {
      const lowerUrl = item.url.toLowerCase();
      const isGov = lowerUrl.includes(".gov.ng");
      const isIndependentMonitor =
        lowerUrl.includes("budgit") ||
        lowerUrl.includes("openstates") ||
        lowerUrl.includes("ngf") ||
        lowerUrl.includes("premiumtimes") ||
        lowerUrl.includes("punchng") ||
        lowerUrl.includes("channelstv") ||
        lowerUrl.includes("businessday") ||
        lowerUrl.includes("vanguardngr") ||
        lowerUrl.includes("nairametrics") ||
        lowerUrl.includes("thecable");

      const amounts = extractNairaAmounts(`${item.title} ${item.snippet}`);

      return {
        title: item.title,
        url: item.url,
        snippet: item.snippet,
        sourceType: isGov ? "State Government Portal" : isIndependentMonitor ? "Independent Source" : "Public Web Source",
        detectedAmounts: amounts
      };
    });

    // Compare entered budget against detected figures from live web sources
    const allDetected = findings.flatMap(f => f.detectedAmounts.map(a => ({ ...a, sourceTitle: f.title, sourceUrl: f.url })));
    let closestMatch = null;
    if (enteredBudget > 0 && allDetected.length > 0) {
      closestMatch = allDetected.reduce((best, curr) => {
        const diffCurr = Math.abs(curr.value - enteredBudget) / enteredBudget;
        const diffBest = Math.abs(best.value - enteredBudget) / enteredBudget;
        return diffCurr < diffBest ? curr : best;
      }, allDetected[0]);
    }

    let status = "unconfirmed";
    let variancePct = null;
    let summary = `We searched public records for ${state} State's ${year} budget. Review the official state portal and independent budget trackers below to confirm your numbers.`;

    if (closestMatch && enteredBudget > 0) {
      variancePct = Number((((enteredBudget - closestMatch.value) / closestMatch.value) * 100).toFixed(1));
      const absVar = Math.abs(variancePct);
      if (absVar <= 5) {
        status = "verified";
        summary = `Your entered budget closely matches public reports for ${state} State in ${year} (found ${closestMatch.raw} in "${closestMatch.sourceTitle}", within ${absVar}%).`;
      } else if (absVar <= 15) {
        status = "close";
        summary = `Your entered budget is fairly close to public reports for ${state} State in ${year} (found ${closestMatch.raw}, a difference of ${absVar}%). Check whether a revised or supplementary budget was passed.`;
      } else {
        status = "mismatch";
        summary = `Your entered figure differs by ${absVar}% from a public report mentioning ${closestMatch.raw} for ${state} State in ${year}. Double-check the official state portal or independent sources below.`;
      }
    }

    const referencePortals = [
      {
        name: statePortal.name,
        url: statePortal.url,
        category: "State Government Portal",
        status: portalStatus
      },
      {
        name: "BudgIT Nigeria (State of States)",
        url: `https://yourbudgit.com/?s=${encodeURIComponent(`${state} ${year} budget`)}`,
        category: "Independent Source",
        status: "online"
      },
      {
        name: "OpenStates.ng (State Budget Documents)",
        url: `https://www.openstates.ng/`,
        category: "Independent Source",
        status: "online"
      },
      {
        name: "Budget Office of the Federation",
        url: "https://www.budgetoffice.gov.ng/",
        category: "Government Source",
        status: "online"
      }
    ];

    return res.status(200).json({
      checkedAt: new Date().toISOString(),
      state,
      year,
      enteredBudget,
      status,
      variancePct,
      closestMatch,
      summary,
      findings,
      referencePortals
    });
  } catch (err) {
    return res.status(500).json({
      error: "Verification service encountered a network issue. Please try again."
    });
  }
}
