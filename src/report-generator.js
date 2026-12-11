import { CHART_PALETTE, formatCurrency, formatShortCurrency } from './sample-data';

// Strip any accidental em dashes or double hyphens to keep copy 100% clean
export const sanitizeHumanText = (text) => {
  if (!text) return "";
  return text.replace(/—/g, ", ").replace(/–/g, "-").replace(/--/g, ", ");
};

// Plain, everyday human language summary (readable by teachers, doctors, and students)
export const generateHumanObjectiveReport = ({ state, year, totals, budget, mdas }) => {
  const stateLabel = state ? `${state} State` : "the state";
  const yearLabel = year || "this year";
  const rev = totals.approved.totalRevenue;
  const exp = totals.approved.totalExpenditure;
  const bal = totals.approved.closingBalance;
  const recRev = totals.approved.recurrentRevenue;

  const capex = budget.approved.capitalExpenditure;
  const runningCosts = totals.approved.recurrentExpenditure;
  const capexShare = exp > 0 ? Math.round((capex / exp) * 100) : 0;
  const runningShare = exp > 0 ? Math.round((runningCosts / exp) * 100) : 0;
  const igrShare = recRev > 0 ? Math.round((budget.approved.igr / recRev) * 100) : 0;
  const faacShare = recRev > 0 ? Math.max(0, 100 - igrShare) : 0;
  const debtShare = recRev > 0 ? Math.round((budget.approved.debtService / recRev) * 100) : 0;

  const totalMdaAlloc = mdas.reduce((a, m) => a + (m.topAllocation || 0), 0);
  const totalMdaRel = mdas.reduce((a, m) => a + (m.topReleased || 0), 0);
  const overallPerf = totalMdaAlloc > 0 ? Math.round((totalMdaRel / totalMdaAlloc) * 100) : 0;

  const rankedMdas = [...mdas]
    .filter(m => m.topAllocation > 0)
    .map(m => ({ ...m, perf: Math.round((m.topReleased / m.topAllocation) * 100) }))
    .sort((a, b) => b.perf - a.perf);

  const bestMda = rankedMdas[0];
  const slowestMda = rankedMdas[rankedMdas.length - 1];

  const balanceSentence = bal >= 0
    ? `At the end of the year, the plan leaves ${formatCurrency(bal)} in reserve, which means the state is living within its expected income.`
    : `Spending is ${formatCurrency(Math.abs(bal))} higher than expected income, so the state will need to borrow or find extra funds to cover the gap.`;

  const p1 = `Where the Money Comes From (${stateLabel}, ${yearLabel})\nFor ${yearLabel}, ${stateLabel} plans to bring in ${formatCurrency(rev)} and spend ${formatCurrency(exp)}. ${balanceSentence} Looking at regular income, ${igrShare}% (${formatCurrency(budget.approved.igr)}) comes from taxes, fees, and services inside the state, while ${faacShare}% (${formatCurrency(budget.approved.faac)}) comes from the monthly share sent by the federal government.`;

  const p2 = `What the Money Will Pay For\nOut of every ₦100 the state plans to spend, about ₦${capexShare} (${formatCurrency(capex)}) is set aside for long-term building projects like roads, classrooms, clinics, and water systems. The remaining ₦${runningShare} (${formatCurrency(runningCosts)}) pays for everyday running costs such as salaries for teachers, doctors, and civil servants (${formatCurrency(budget.approved.personnel)}), office supplies, and loan repayments. Repaying past loans takes up ${debtShare}% of the state's regular income (${formatCurrency(budget.approved.debtService)}).`;

  const p3 = mdas.length > 0
    ? `How Ministries Are Doing\nAcross the ${mdas.length} ministries and agencies tracked here, the state promised ${formatCurrency(totalMdaAlloc)} and has actually released ${formatCurrency(totalMdaRel)} so far. That means about ${overallPerf}% of the promised funds have reached the ground. ${bestMda ? `${bestMda.name || "The top ministry"} is leading with ${bestMda.perf}% of its budget released` : ""}${slowestMda && slowestMda !== bestMda ? `, while ${slowestMda.name || "the slowest ministry"} is furthest behind at ${slowestMda.perf}%.` : "."}`
    : `How Ministries Are Doing\nNo individual ministries or agencies have been entered yet. Once you add ministries like Health, Education, or Public Works, this section will clearly show how much money was promised to each one and how much was actually released.`;

  return sanitizeHumanText([p1, p2, p3].join("\n\n"));
};

export const generateHumanAdvocacyBrief = ({ state, year, totals, budget, mdas }) => {
  const stateLabel = state ? `${state} State` : "the state";
  const yearLabel = year || "this year";
  const exp = totals.approved.totalExpenditure;
  const bal = totals.approved.closingBalance;
  const recRev = totals.approved.recurrentRevenue;

  const capexShare = exp > 0 ? Math.round((budget.approved.capitalExpenditure / exp) * 100) : 0;
  const igrShare = recRev > 0 ? Math.round((budget.approved.igr / recRev) * 100) : 0;
  const debtShare = recRev > 0 ? Math.round((budget.approved.debtService / recRev) * 100) : 0;

  const laggingMdas = [...mdas]
    .filter(m => m.topAllocation > 0)
    .map(m => ({ ...m, perf: Math.round((m.topReleased / m.topAllocation) * 100) }))
    .sort((a, b) => a.perf - b.perf);

  const slowestMda = laggingMdas[0];

  const p1 = `What Citizens Should Watch Closely (${stateLabel}, ${yearLabel})\n${igrShare < 35 ? `Right now, ${stateLabel} raises only ${igrShare}% of its regular income inside the state. Relying heavily on federal monthly payouts makes local schools and hospitals vulnerable whenever national oil income drops.` : `${stateLabel} raises ${igrShare}% of its regular income locally, which is a healthy sign of self-reliance.`} ${debtShare > 20 ? `At the same time, loan repayments take up ${debtShare}% of regular income, leaving less cash for classrooms, medicines, and local roads.` : `Loan repayments are currently manageable at ${debtShare}% of regular income.`} ${bal < 0 ? `Because planned spending is higher than expected income by ${formatCurrency(Math.abs(bal))}, citizens deserve a clear explanation of how the shortfall will be paid.` : `The budget is balanced on paper, so the real test is making sure expected revenue actually arrives.`}`;

  const p2 = `Turning Budget Promises into Real Services\n${capexShare >= 40 ? `Setting aside ${capexShare}% of the budget for building projects is encouraging, but a number on paper does not fix a leaking school roof or stock a clinic until the cash is actually released.` : `Only ${capexShare}% of the budget is planned for building projects, which is below the 40% level usually needed to grow roads, schools, and hospitals.`} ${slowestMda ? `Right now, ${slowestMda.name || "one key ministry"} has received only ${slowestMda.perf}% of its promised money (${formatCurrency(slowestMda.topReleased)} out of ${formatCurrency(slowestMda.topAllocation)}). Communities and lawmakers should ask why those funds are delayed.` : `Adding ministry release numbers will help pinpoint which public services need urgent attention.`}`;

  const p3 = `Three Practical Steps Forward\n1. Share simple quarterly updates online showing exactly how much money was released to every ministry, so teachers, doctors, parents, and students can follow progress.\n2. Grow local state income fairly by making tax and fee payments easy, digital, and transparent rather than raising sudden charges on small businesses.\n3. Prioritize timely cash releases for essential public services${slowestMda ? `, starting with ${slowestMda.name},` : ""} so approved projects are finished before the end of the year.`;

  return sanitizeHumanText([p1, p2, p3].join("\n\n"));
};

// --- STANDALONE SVG CHART BUILDERS FOR DOWNLOADABLE REPORT ---

const escapeHtml = (str) =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const buildSvgPieChart = (title, items) => {
  const cleanItems = items.filter(d => d.value > 0);
  if (cleanItems.length === 0) {
    return `<div class="chart-card"><h3>${escapeHtml(title)}</h3><p class="empty">No figures entered yet for this chart.</p></div>`;
  }
  const total = cleanItems.reduce((a, b) => a + b.value, 0);
  const cx = 210;
  const cy = 145;
  const r = 82;
  const innerR = 44;

  let startAngle = -Math.PI / 2;
  const paths = [];
  const labels = [];

  cleanItems.forEach((item, idx) => {
    const pct = total > 0 ? (item.value / total) * 100 : 0;
    const angle = (item.value / total) * Math.PI * 2;
    const endAngle = startAngle + angle;
    const midAngle = startAngle + angle / 2;
    const color = CHART_PALETTE[idx % CHART_PALETTE.length];

    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const ix1 = cx + innerR * Math.cos(endAngle);
    const iy1 = cy + innerR * Math.sin(endAngle);
    const ix2 = cx + innerR * Math.cos(startAngle);
    const iy2 = cy + innerR * Math.sin(startAngle);
    const largeArc = angle > Math.PI ? 1 : 0;

    if (cleanItems.length === 1) {
      paths.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" />`);
      paths.push(`<circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#ffffff" />`);
    } else {
      paths.push(
        `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(1)} ${iy2.toFixed(1)} Z" fill="${color}" stroke="#ffffff" stroke-width="2" />`
      );
    }

    const lx1 = cx + (r + 4) * Math.cos(midAngle);
    const ly1 = cy + (r + 4) * Math.sin(midAngle);
    const lx2 = cx + (r + 22) * Math.cos(midAngle);
    const ly2 = cy + (r + 22) * Math.sin(midAngle);
    const isRight = Math.cos(midAngle) >= 0;
    const tx = isRight ? lx2 + 6 : lx2 - 6;
    const anchor = isRight ? "start" : "end";

    labels.push(
      `<line x1="${lx1.toFixed(1)}" y1="${ly1.toFixed(1)}" x2="${lx2.toFixed(1)}" y2="${ly2.toFixed(1)}" stroke="${color}" stroke-width="1.5" />` +
      `<text x="${tx.toFixed(1)}" y="${(ly2 + 4).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="#1e293b">${escapeHtml(item.name)} (${pct.toFixed(0)}%)</text>`
    );

    startAngle = endAngle;
  });

  return `
    <div class="chart-card">
      <h3>${escapeHtml(title)}</h3>
      <svg viewBox="0 0 420 290" width="100%" height="260" xmlns="http://www.w3.org/2000/svg">
        ${paths.join("")}
        ${labels.join("")}
      </svg>
    </div>
  `;
};

const buildSvgTrendChart = (title, years, trendData) => {
  if (!years || years.length === 0) {
    return `<div class="chart-card"><h3>${escapeHtml(title)}</h3><p class="empty">Select a year range to include multi-year trends.</p></div>`;
  }
  const rows = years.map(y => ({
    year: String(y),
    approved: trendData[y]?.approved || 0,
    performance: trendData[y]?.performance || 0
  }));
  const maxVal = Math.max(100, ...rows.flatMap(r => [r.approved, r.performance])) * 1.15;
  const chartW = 420;
  const chartH = 220;
  const padL = 56;
  const padB = 34;
  const padT = 22;
  const plotW = chartW - padL - 16;
  const plotH = chartH - padB - padT;
  const groupW = plotW / rows.length;
  const barW = Math.min(26, groupW * 0.34);

  const bars = rows.map((r, i) => {
    const gx = padL + i * groupW + groupW / 2;
    const h1 = (r.approved / maxVal) * plotH;
    const h2 = (r.performance / maxVal) * plotH;
    const y1 = padT + plotH - h1;
    const y2 = padT + plotH - h2;
    return `
      <rect x="${(gx - barW - 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${barW.toFixed(1)}" height="${h1.toFixed(1)}" rx="4" fill="#0d9488" />
      <rect x="${(gx + 2).toFixed(1)}" y="${y2.toFixed(1)}" width="${barW.toFixed(1)}" height="${h2.toFixed(1)}" rx="4" fill="#0f172a" />
      <text x="${gx.toFixed(1)}" y="${(padT + plotH + 18).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">${escapeHtml(r.year)}</text>
    `;
  }).join("");

  return `
    <div class="chart-card">
      <h3>${escapeHtml(title)}</h3>
      <svg viewBox="0 0 ${chartW} ${chartH}" width="100%" height="230" xmlns="http://www.w3.org/2000/svg">
        <line x1="${padL}" y1="${padT + plotH}" x2="${chartW - 12}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1" />
        <text x="${padL - 8}" y="${padT + 8}" text-anchor="end" font-size="10" fill="#64748b">${escapeHtml(formatShortCurrency(maxVal))}</text>
        <text x="${padL - 8}" y="${padT + plotH / 2 + 4}" text-anchor="end" font-size="10" fill="#64748b">${escapeHtml(formatShortCurrency(maxVal / 2))}</text>
        <text x="${padL - 8}" y="${padT + plotH + 4}" text-anchor="end" font-size="10" fill="#64748b">₦0</text>
        ${bars}
      </svg>
      <div class="mini-legend">
        <span><i style="background:#0d9488"></i> Approved Budget</span>
        <span><i style="background:#0f172a"></i> Actual Spending</span>
      </div>
    </div>
  `;
};

const buildSvgMdaChart = (title, mdas) => {
  const list = mdas.filter(m => m.topAllocation > 0).slice(0, 8);
  if (list.length === 0) {
    return `<div class="chart-card"><h3>${escapeHtml(title)}</h3><p class="empty">No ministry budgets entered yet.</p></div>`;
  }
  const barsHtml = list.map(m => {
    const pct = Math.min(100, Math.round((m.topReleased / m.topAllocation) * 100));
    const color = pct >= 70 ? "#0d9488" : pct >= 45 ? "#f59e0b" : "#ef4444";
    return `
      <div class="mda-row">
        <div class="mda-row-head">
          <span>${escapeHtml(m.name || `Ministry ${m.code}`)}</span>
          <strong>${escapeHtml(formatShortCurrency(m.topReleased))} / ${escapeHtml(formatShortCurrency(m.topAllocation))} (${pct}%)</strong>
        </div>
        <div class="mda-track"><div class="mda-fill" style="width:${pct}%;background:${color}"></div></div>
      </div>
    `;
  }).join("");

  return `<div class="chart-card"><h3>${escapeHtml(title)}</h3><div class="mda-bars">${barsHtml}</div></div>`;
};

export const buildDownloadableHtmlReport = ({
  reportType = "full", // "full" | "advocacy" | "analysis"
  orgName = "",
  orgLogo = "",
  state,
  year,
  user,
  budgetData,
  totals,
  mdas,
  displayedTrendYears,
  trendData,
  objectiveText,
  advocacyText
}) => {
  const stateLabel = state ? `${state} State` : "State";
  const yearLabel = year || "Current Year";
  const dateStr = new Date().toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' });
  const app = budgetData.approved;
  const appTot = totals.approved;
  const capexPct = appTot.totalExpenditure > 0 ? Math.round((app.capitalExpenditure / appTot.totalExpenditure) * 100) : 0;
  const recPct = appTot.totalExpenditure > 0 ? Math.round((appTot.recurrentExpenditure / appTot.totalExpenditure) * 100) : 0;

  const titleByType = {
    full: `${stateLabel} Full Budget Report (${yearLabel})`,
    advocacy: `${stateLabel} Advocacy Brief (${yearLabel})`,
    analysis: `${stateLabel} Data Analysis Report (${yearLabel})`
  };
  const reportTitle = titleByType[reportType] || titleByType.full;

  const revenuePie = buildSvgPieChart("Where the State's Money Comes From", [
    { name: "Federal Share", value: app.faac || 0 },
    { name: "State Taxes (IGR)", value: app.igr || 0 },
    { name: "Grants & Aid", value: app.aidsAndGrants || 0 },
    { name: "Capital Funds", value: app.cdfReceipts || 0 },
    { name: "Carried Over", value: app.openingBalance || 0 }
  ]);

  const spendingPie = buildSvgPieChart("How the State Plans to Spend Its Money", [
    { name: "Building Projects", value: app.capitalExpenditure || 0 },
    { name: "Staff Salaries", value: app.personnel || 0 },
    { name: "Daily Running", value: app.otherNonDebt || 0 },
    { name: "Loan Repayment", value: app.debtService || 0 }
  ]);

  const trendChart = buildSvgTrendChart("Budget Promise vs Actual Spending Over Time", displayedTrendYears, trendData);
  const mdaChart = buildSvgMdaChart("How Much Promised Money Reached Each Ministry", mdas);

  const formatParagraphs = (text) =>
    sanitizeHumanText(text)
      .split(/\n\n+/)
      .map(p => `<p>${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
      .join("");

  const mdaRows = mdas.map(m => {
    const pct = m.topAllocation > 0 ? Math.round((m.topReleased / m.topAllocation) * 100) : 0;
    return `
      <tr>
        <td>${escapeHtml(m.name || `Ministry ${m.code}`)}</td>
        <td class="num">${escapeHtml(formatCurrency(m.topAllocation))}</td>
        <td class="num">${escapeHtml(formatCurrency(m.topReleased))}</td>
        <td class="num"><strong>${pct}%</strong></td>
      </tr>
    `;
  }).join("");

  const includeObjective = reportType === "full" || reportType === "analysis";
  const includeAdvocacy = reportType === "full" || reportType === "advocacy";
  const includeTable = (reportType === "full" || reportType === "analysis") && mdas.length > 0;

  let sectionNum = 1;
  const sectionsHtml = [];

  if (includeObjective) {
    sectionsHtml.push(`
      <div class="section">
        <h2 class="section-title">${sectionNum++}. Clear Budget Overview</h2>
        <div class="story-box">${formatParagraphs(objectiveText)}</div>
      </div>
    `);
  }

  if (includeAdvocacy) {
    sectionsHtml.push(`
      <div class="section">
        <h2 class="section-title">${sectionNum++}. Citizen & Policy Advocacy Brief</h2>
        <div class="story-box advocacy">${formatParagraphs(advocacyText)}</div>
      </div>
    `);
  }

  sectionsHtml.push(`
    <div class="section">
      <h2 class="section-title">${sectionNum++}. Visual Charts</h2>
      <div class="chart-grid">
        ${revenuePie}
        ${spendingPie}
        ${trendChart}
        ${mdaChart}
      </div>
    </div>
  `);

  if (includeTable) {
    sectionsHtml.push(`
      <div class="section">
        <h2 class="section-title">${sectionNum++}. Ministry & Agency Summary Table</h2>
        <table>
          <thead>
            <tr>
              <th>Ministry / Agency</th>
              <th class="num">Approved Budget</th>
              <th class="num">Money Released</th>
              <th class="num">Released %</th>
            </tr>
          </thead>
          <tbody>${mdaRows}</tbody>
        </table>
      </div>
    `);
  }

  const brandHeaderHtml = (orgLogo || orgName)
    ? `<div class="brand-row">
        ${orgLogo ? `<img src="${orgLogo}" alt="Organization Logo" class="org-logo" />` : ""}
        ${orgName ? `<span class="org-name">${escapeHtml(orgName)}</span>` : ""}
      </div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(reportTitle)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; line-height: 1.65; }
  .page { max-width: 980px; margin: 32px auto; background: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 20px 50px -15px rgba(15,23,42,0.08); }
  .hero { background: linear-gradient(135deg, #0f172a 0%, #134e4a 100%); color: #ffffff; padding: 34px 40px; display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; flex-wrap: wrap; }
  .brand-row { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
  .org-logo { height: 46px; max-width: 160px; object-fit: contain; background: #ffffff; padding: 6px 10px; border-radius: 10px; }
  .org-name { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #5eead4; }
  .hero h1 { margin: 0 0 6px 0; font-size: 26px; font-weight: 900; letter-spacing: -0.02em; }
  .hero p { margin: 0; color: #cbd5e1; font-size: 13px; }
  .print-btn { background: #14b8a6; color: #0f172a; border: none; padding: 11px 20px; border-radius: 12px; font-weight: 800; font-size: 13px; cursor: pointer; }
  .print-btn:hover { background: #2dd4bf; }
  .content { padding: 36px 40px; }
  .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 32px; }
  .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 18px; }
  .kpi label { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 800; margin-bottom: 6px; }
  .kpi .val { font-size: 20px; font-weight: 900; color: #0f172a; }
  .kpi .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
  .section { margin-bottom: 34px; }
  .section:last-child { margin-bottom: 0; }
  .section-title { font-size: 18px; font-weight: 900; color: #0f172a; margin: 0 0 12px 0; padding-bottom: 8px; border-bottom: 2px solid #f1f5f9; }
  .story-box { background: #f8fafc; border-left: 4px solid #0d9488; padding: 20px 24px; border-radius: 0 16px 16px 0; font-size: 15px; color: #1e293b; }
  .story-box.advocacy { border-left-color: #4f46e5; background: #eef2ff55; }
  .story-box p { margin: 0 0 14px 0; }
  .story-box p:last-child { margin-bottom: 0; }
  .chart-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 20px; }
  .chart-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 20px; break-inside: avoid; }
  .chart-card h3 { margin: 0 0 12px 0; font-size: 14px; font-weight: 800; color: #1e293b; }
  .empty { font-size: 13px; color: #94a3b8; font-style: italic; }
  .mini-legend { display: flex; gap: 16px; justify-content: center; font-size: 12px; font-weight: 700; color: #475569; margin-top: 8px; }
  .mini-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; }
  .mda-bars { display: flex; flex-direction: column; gap: 12px; }
  .mda-row-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; color: #334155; }
  .mda-track { height: 10px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
  .mda-fill { height: 100%; border-radius: 999px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
  th, td { padding: 11px 14px; border-bottom: 1px solid #e2e8f0; text-align: left; }
  th { background: #f8fafc; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; }
  td.num, th.num { text-align: right; }
  @media print {
    body { background: #ffffff; }
    .page { margin: 0; border: none; box-shadow: none; }
    .print-btn { display: none; }
  }
</style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div>
        ${brandHeaderHtml}
        <h1>${escapeHtml(reportTitle)}</h1>
        <p>${user?.name ? `Prepared by ${escapeHtml(user.name)} (${escapeHtml(user.role || "Analyst")}) | ` : ""}${escapeHtml(dateStr)}</p>
      </div>
      <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </div>

    <div class="content">
      <div class="kpi-grid">
        <div class="kpi">
          <label>Total Expected Income</label>
          <div class="val">${escapeHtml(formatShortCurrency(appTot.totalRevenue))}</div>
          <div class="sub">${escapeHtml(formatCurrency(appTot.totalRevenue))}</div>
        </div>
        <div class="kpi">
          <label>Total Planned Spending</label>
          <div class="val">${escapeHtml(formatShortCurrency(appTot.totalExpenditure))}</div>
          <div class="sub">${escapeHtml(formatCurrency(appTot.totalExpenditure))}</div>
        </div>
        <div class="kpi">
          <label>Money Left Over / Gap</label>
          <div class="val" style="color:${appTot.closingBalance < 0 ? '#dc2626' : '#0d9488'}">${escapeHtml(formatShortCurrency(appTot.closingBalance))}</div>
          <div class="sub">${appTot.closingBalance < 0 ? "Spending is above expected income" : "Balanced budget plan"}</div>
        </div>
        <div class="kpi">
          <label>Projects vs Running Costs</label>
          <div class="val">${capexPct}% : ${recPct}%</div>
          <div class="sub">Building projects vs daily running</div>
        </div>
      </div>

      ${sectionsHtml.join("")}
    </div>
  </div>
</body>
</html>`;
};
