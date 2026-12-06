import React, { useState, useEffect, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  RotateCcw,
  FileDown,
  MapPin,
  Calendar,
  Layers
} from 'lucide-react';
import {
  STATES,
  FISCAL_YEARS,
  REPORTING_PERIODS,
  NCOA_SECTORS,
  getStateNcoaMdas,
  formatCurrency,
  formatShortCurrency,
  parseCurrency
} from './sample-data';

const BPR_STORAGE_KEY = 'naijabudget_bpr_v2';

function buildMdaRowsForState(stateName) {
  return getStateNcoaMdas(stateName).map((m, idx) => ({
    id: `${stateName.toLowerCase().replace(/\s+/g, '-')}-mda-${idx + 1}`,
    code: m.code,
    sector: m.sector,
    label: m.name,
    original: 0,
    revised: 0,
    qActual: 0,
    ytdActual: 0
  }));
}

function getFinalBudget(row) {
  return row.revised > 0 ? row.revised : row.original;
}

function getPerformancePct(row) {
  const finalB = getFinalBudget(row);
  if (!finalB || finalB <= 0) return 0;
  return (row.ytdActual / finalB) * 100;
}

function NumInput({ value, onChange }) {
  const [text, setText] = useState(value ? Number(value).toLocaleString('en-NG') : '');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(value ? Number(value).toLocaleString('en-NG') : '');
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      value={text}
      placeholder="0"
      onFocus={() => {
        setFocused(true);
        setText(value ? String(value) : '');
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseCurrency(text);
        onChange(parsed);
        setText(parsed ? Number(parsed).toLocaleString('en-NG') : '');
      }}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parseCurrency(e.target.value));
      }}
      className="w-full min-w-[112px] px-2.5 py-1.5 text-right bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold tabular-nums"
    />
  );
}

export default function QuarterlyBPR() {
  // No default state or year: user selects explicitly
  const [stateName, setStateName] = useState('');
  const [fiscalYear, setFiscalYear] = useState('');
  const [quarter, setQuarter] = useState('Q3');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [savedWorkbooks, setSavedWorkbooks] = useState({});
  const [mdaRows, setMdaRows] = useState([]);
  const [toast, setToast] = useState('');

  // Load saved workbooks keyed by `${state}_${year}`
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BPR_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setSavedWorkbooks(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const workbookKey = stateName && fiscalYear ? `${stateName}_${fiscalYear}` : '';

  // Load or initialize state-peculiar all-sector NCOA rows whenever State + Year changes
  useEffect(() => {
    if (!workbookKey) {
      setMdaRows([]);
      return;
    }
    const existing = savedWorkbooks[workbookKey];
    if (existing && Array.isArray(existing.mdaRows) && existing.mdaRows.length > 0) {
      setMdaRows(existing.mdaRows);
    } else {
      setMdaRows(buildMdaRowsForState(stateName));
    }
    setSectorFilter('ALL');
  }, [workbookKey]);

  // Persist current workbook
  const persistRows = (nextRows) => {
    setMdaRows(nextRows);
    if (!workbookKey) return;
    const nextStore = {
      ...savedWorkbooks,
      [workbookKey]: { stateName, fiscalYear, quarter, mdaRows: nextRows, updatedAt: new Date().toISOString() }
    };
    setSavedWorkbooks(nextStore);
    try {
      localStorage.setItem(BPR_STORAGE_KEY, JSON.stringify(nextStore));
    } catch {
      // ignore
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const activePeriod = REPORTING_PERIODS.find((p) => p.id === quarter) || REPORTING_PERIODS[2];
  const proRata = activePeriod.proRataPct;

  const filteredRows = useMemo(() => {
    if (sectorFilter === 'ALL') return mdaRows;
    return mdaRows.filter((r) => r.sector === sectorFilter);
  }, [mdaRows, sectorFilter]);

  const computeTotals = (rows) =>
    rows.reduce(
      (acc, r) => {
        const fin = getFinalBudget(r);
        acc.original += r.original || 0;
        acc.revised += r.revised || 0;
        acc.final += fin;
        acc.qActual += r.qActual || 0;
        acc.ytdActual += r.ytdActual || 0;
        acc.balance += fin - (r.ytdActual || 0);
        return acc;
      },
      { original: 0, revised: 0, final: 0, qActual: 0, ytdActual: 0, balance: 0 }
    );

  const allTotals = useMemo(() => computeTotals(mdaRows), [mdaRows]);
  const visibleTotals = useMemo(() => computeTotals(filteredRows), [filteredRows]);

  const sectorBreakdowns = useMemo(() => {
    return NCOA_SECTORS.map((sec) => {
      const rows = mdaRows.filter((r) => r.sector === sec.id);
      const t = computeTotals(rows);
      const pct = t.final > 0 ? (t.ytdActual / t.final) * 100 : 0;
      return { ...sec, count: rows.length, ...t, pct };
    });
  }, [mdaRows]);

  const updateRow = (id, field, value) => {
    const next = mdaRows.map((r) => (r.id === id ? { ...r, [field]: value } : r));
    persistRows(next);
  };

  const addAgencyRow = () => {
    const targetSector = sectorFilter === 'ALL' ? '05' : sectorFilter;
    const next = [
      ...mdaRows,
      {
        id: `custom-${Date.now()}`,
        code: `${targetSector}0000000000`,
        sector: targetSector,
        label: `New ${stateName} Agency / MDA`,
        original: 0,
        revised: 0,
        qActual: 0,
        ytdActual: 0
      }
    ];
    persistRows(next);
  };

  const removeAgencyRow = (id) => {
    persistRows(mdaRows.filter((r) => r.id !== id));
  };

  const resetCurrentWorkbook = () => {
    if (!stateName) return;
    persistRows(buildMdaRowsForState(stateName));
    showToast(`Reset ${stateName} ${fiscalYear} NCOA figures to blank`);
  };

  const statusBadge = (pct, hasBudget) => {
    if (!hasBudget) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">No Budget</span>;
    }
    if (pct >= proRata - 10) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
          <CheckCircle2 size={11} /> On Pace
        </span>
      );
    }
    if (pct >= proRata * 0.55) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle size={11} /> Slow
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
        <ShieldAlert size={11} /> Lagging
      </span>
    );
  };

  const exportCsv = () => {
    const lines = [
      ['Sector', 'NCOA Code', 'MDA / Agency', 'Original Budget', 'Revised Budget', 'Final Budget', `${quarter} Actual`, 'YTD Actual', 'Performance %', 'Unspent Balance']
    ];
    filteredRows.forEach((r) => {
      const fin = getFinalBudget(r);
      const secName = NCOA_SECTORS.find((s) => s.id === r.sector)?.name || r.sector;
      lines.push([
        `"${secName}"`,
        r.code,
        `"${(r.label || '').replace(/"/g, '""')}"`,
        r.original,
        r.revised,
        fin,
        r.qActual,
        r.ytdActual,
        `${getPerformancePct(r).toFixed(1)}%`,
        fin - r.ytdActual
      ]);
    });
    const csv = lines.map((l) => l.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${stateName}_${fiscalYear}_${quarter}_NCOA_Execution.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Quarterly NCOA CSV exported');
  };

  const exportHtmlReport = () => {
    const overallPct = allTotals.final > 0 ? ((allTotals.ytdActual / allTotals.final) * 100).toFixed(1) : '0.0';
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${stateName} State ${fiscalYear} ${quarter} NCOA Budget Execution Report</title>
<style>
  body { font-family: Inter, Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; line-height: 1.6; }
  .sheet { max-width: 1040px; margin: 0 auto; background: #fff; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0; }
  h1 { margin: 0 0 6px; font-size: 22px; }
  .sub { color: #475569; font-size: 13px; margin-bottom: 20px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 24px; }
  .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; }
  .card label { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 800; }
  .card strong { display: block; font-size: 18px; margin-top: 4px; color: #0f172a; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  tr.total td { font-weight: 800; background: #0f172a; color: #fff; }
</style>
</head>
<body>
  <div class="sheet">
    <h1>${stateName} State ${fiscalYear} ${activePeriod.label} All-Sector Budget Execution Report</h1>
    <div class="sub">Prepared with NaijaBudget Pro (NCOA Standard). Expected pro-rata pace at ${quarter} is ${proRata}%. Overall execution: ${overallPct}%.</div>
    <div class="grid">
      ${sectorBreakdowns
        .map(
          (s) =>
            `<div class="card"><label>${s.id} - ${s.name}</label><strong>${formatShortCurrency(s.ytdActual)} (${s.pct.toFixed(1)}%)</strong><small>of ${formatShortCurrency(s.final)}</small></div>`
        )
        .join('')}
    </div>
    <table>
      <thead>
        <tr><th>NCOA Code</th><th>Sector</th><th>Agency / MDA</th><th class="num">Final Budget</th><th class="num">${quarter} Actual</th><th class="num">YTD Actual</th><th class="num">Perf. %</th><th class="num">Unspent</th></tr>
      </thead>
      <tbody>
        ${filteredRows
          .map((r) => {
            const fin = getFinalBudget(r);
            const secName = NCOA_SECTORS.find((s) => s.id === r.sector)?.name || r.sector;
            return `<tr>
              <td>${r.code || ''}</td>
              <td>${secName}</td>
              <td>${r.label}</td>
              <td class="num">${formatCurrency(fin)}</td>
              <td class="num">${formatCurrency(r.qActual)}</td>
              <td class="num">${formatCurrency(r.ytdActual)}</td>
              <td class="num">${getPerformancePct(r).toFixed(1)}%</td>
              <td class="num">${formatCurrency(fin - r.ytdActual)}</td>
            </tr>`;
          })
          .join('')}
        <tr class="total">
          <td colspan="3">TOTAL (${sectorFilter === 'ALL' ? 'All 4 NCOA Sectors' : NCOA_SECTORS.find((s) => s.id === sectorFilter)?.name})</td>
          <td class="num">${formatCurrency(visibleTotals.final)}</td>
          <td class="num">${formatCurrency(visibleTotals.qActual)}</td>
          <td class="num">${formatCurrency(visibleTotals.ytdActual)}</td>
          <td class="num">${visibleTotals.final > 0 ? ((visibleTotals.ytdActual / visibleTotals.final) * 100).toFixed(1) : '0.0'}%</td>
          <td class="num">${formatCurrency(visibleTotals.balance)}</td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${stateName}_${fiscalYear}_${quarter}_NCOA_Report.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('All-Sector Quarterly NCOA Report downloaded');
  };

  const isReady = Boolean(stateName && fiscalYear);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
      {toast && (
        <div className="fixed top-24 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold">
          {toast}
        </div>
      )}

      {/* HEADER & STATE / YEAR / QUARTER SELECTORS */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 md:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-black uppercase tracking-wider mb-2">
            <FileSpreadsheet size={13} /> In-Year Quarterly Execution (All 4 NCOA Sectors)
          </div>
          <h2 className="text-xl md:text-2xl font-black text-slate-900">
            Quarterly Budget Performance Audit (NCOA)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Tracks in-year Q1 to Q4 cash execution across Administrative, Economic, Law &amp; Justice, and Social sectors tailored to each state (complements annual formulation in Budget Analyzer).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <MapPin size={14} className="text-teal-600" />
            <select
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
            >
              <option value="" disabled>Choose State</option>
              {STATES.map((s) => (
                <option key={s} value={s}>{s} State</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Calendar size={14} className="text-indigo-600" />
            <select
              value={fiscalYear}
              onChange={(e) => setFiscalYear(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
            >
              <option value="" disabled>Choose Year</option>
              {FISCAL_YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
            className="px-3 py-2 bg-teal-50 border border-teal-200 rounded-xl text-xs font-black text-teal-800 outline-none cursor-pointer"
          >
            {REPORTING_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>

          {isReady && (
            <>
              <button
                type="button"
                onClick={exportHtmlReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-sm"
              >
                <FileDown size={14} /> Report
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
              >
                <Download size={14} /> CSV
              </button>
              <button
                type="button"
                onClick={resetCurrentWorkbook}
                title="Clear figures for this state and year"
                className="p-2 bg-white border border-slate-200 hover:text-red-600 text-slate-500 rounded-xl"
              >
                <RotateCcw size={14} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* CLEAN EMPTY GATE UNTIL USER PICKS STATE AND YEAR */}
      {!isReady ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 md:p-14 text-center shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-teal-50 border border-teal-200 text-teal-600 flex items-center justify-center mx-auto mb-4">
            <Layers size={30} />
          </div>
          <h3 className="text-xl font-black text-slate-900">Select a State and Fiscal Year to Begin</h3>
          <p className="text-sm text-slate-500 max-w-lg mx-auto mt-2 leading-relaxed">
            Pick any Nigerian state and budget year above to load its state-specific agencies across all four National Chart of Accounts (NCOA) sectors: Administrative, Economic, Law &amp; Justice, and Social.
          </p>
        </div>
      ) : (
        <>
          {/* 4 BROAD NCOA SECTOR SCORECARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sectorBreakdowns.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSectorFilter(sectorFilter === sec.id ? 'ALL' : sec.id)}
                className={`text-left p-5 rounded-3xl border transition-all shadow-sm ${
                  sectorFilter === sec.id
                    ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-teal-400'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-teal-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-black uppercase tracking-widest ${sectorFilter === sec.id ? 'text-teal-400' : 'text-slate-400'}`}>
                    Sector {sec.id} ({sec.count} MDAs)
                  </span>
                  <span className={`text-xs font-black ${sectorFilter === sec.id ? 'text-teal-300' : 'text-teal-600'}`}>
                    {sec.pct.toFixed(1)}%
                  </span>
                </div>
                <p className="font-black text-sm mt-1">{sec.name}</p>
                <p className="text-xl font-black mt-2 tabular-nums">{formatShortCurrency(sec.ytdActual)}</p>
                <p className={`text-[11px] mt-0.5 ${sectorFilter === sec.id ? 'text-slate-300' : 'text-slate-500'}`}>
                  of {formatShortCurrency(sec.final)} final budget
                </p>
              </button>
            ))}
          </div>

          {/* SECTOR FILTER BAR + ADD AGENCY BUTTON */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSectorFilter('ALL')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-colors ${
                  sectorFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                All Sectors ({mdaRows.length})
              </button>
              {NCOA_SECTORS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSectorFilter(sec.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    sectorFilter === sec.id
                      ? 'bg-teal-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {sec.id} {sec.name.replace(' Sector', '')}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={addAgencyRow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-sm"
            >
              <Plus size={14} /> Add {stateName} Agency
            </button>
          </div>

          {/* ALL-SECTOR NCOA AGENCY EXECUTION TABLE */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-base text-slate-900">
                  {stateName} State {fiscalYear} ({activePeriod.label}) Agency Execution
                </h3>
                <p className="text-xs text-slate-500">
                  Target execution pace at {quarter} is {proRata}%. Enter actual figures directly from the state Quarterly Budget Performance Report.
                </p>
              </div>
              <div className="text-xs font-black text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-xl">
                Overall {quarter} Pace: {allTotals.final > 0 ? ((allTotals.ytdActual / allTotals.final) * 100).toFixed(1) : '0.0'}% / {proRata}% Target
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3 px-3 w-32">NCOA Code</th>
                    <th className="py-3 px-2 w-28">Sector</th>
                    <th className="py-3 px-3 min-w-[210px]">Ministry / State Agency</th>
                    <th className="py-3 px-2 text-right">Original Budget</th>
                    <th className="py-3 px-2 text-right">Revised Budget</th>
                    <th className="py-3 px-2 text-right">{quarter} Actual</th>
                    <th className="py-3 px-2 text-right">YTD Actual</th>
                    <th className="py-3 px-3 text-right">Perf. %</th>
                    <th className="py-3 px-3 text-right">Pace</th>
                    <th className="py-3 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredRows.map((row) => {
                    const fin = getFinalBudget(row);
                    const pct = getPerformancePct(row);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={row.code}
                            onChange={(e) => updateRow(row.id, 'code', e.target.value)}
                            className="w-28 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={row.sector}
                            onChange={(e) => updateRow(row.id, 'sector', e.target.value)}
                            className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 outline-none cursor-pointer"
                          >
                            {NCOA_SECTORS.map((s) => (
                              <option key={s.id} value={s.id}>{s.id} {s.name.split(' ')[0]}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => updateRow(row.id, 'label', e.target.value)}
                            className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <NumInput value={row.original} onChange={(v) => updateRow(row.id, 'original', v)} />
                        </td>
                        <td className="py-2 px-2">
                          <NumInput value={row.revised} onChange={(v) => updateRow(row.id, 'revised', v)} />
                        </td>
                        <td className="py-2 px-2">
                          <NumInput value={row.qActual} onChange={(v) => updateRow(row.id, 'qActual', v)} />
                        </td>
                        <td className="py-2 px-2">
                          <NumInput value={row.ytdActual} onChange={(v) => updateRow(row.id, 'ytdActual', v)} />
                        </td>
                        <td className="py-2 px-3 text-right font-black text-slate-800 tabular-nums">
                          {pct.toFixed(1)}%
                        </td>
                        <td className="py-2 px-3 text-right">{statusBadge(pct, fin > 0)}</td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeAgencyRow(row.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                            title="Remove agency"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-900 text-white font-black text-xs">
                    <td colSpan={3} className="py-3 px-3">
                      TOTAL ({sectorFilter === 'ALL' ? `All ${stateName} Sectors` : NCOA_SECTORS.find((s) => s.id === sectorFilter)?.name})
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums">{formatShortCurrency(visibleTotals.original)}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{formatShortCurrency(visibleTotals.revised)}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{formatShortCurrency(visibleTotals.qActual)}</td>
                    <td className="py-3 px-2 text-right tabular-nums text-teal-400">{formatShortCurrency(visibleTotals.ytdActual)}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-teal-300">
                      {visibleTotals.final > 0 ? ((visibleTotals.ytdActual / visibleTotals.final) * 100).toFixed(1) : '0.0'}%
                    </td>
                    <td colSpan={2} className="py-3 px-3 text-right text-[11px] text-slate-300">
                      Unspent: {formatShortCurrency(visibleTotals.balance)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
