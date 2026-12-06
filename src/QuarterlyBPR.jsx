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
  FileDown
} from 'lucide-react';
import {
  STATES,
  FISCAL_YEARS,
  REPORTING_PERIODS,
  EDUCATION_NCOA_MDAS,
  formatCurrency,
  formatShortCurrency,
  parseCurrency
} from './sample-data';

const BPR_STORAGE_KEY = 'naijabudget_bpr_v1';

const DEFAULT_REVENUE_ROWS = [
  { id: 'rev-open', code: '11000001', label: 'Opening Balance (Brought Forward)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'rev-faac', code: '11010101', label: 'Government Share of FAAC (Statutory Allocation)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'rev-vat', code: '11010201', label: 'Share of Value Added Tax (VAT)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'rev-other-fed', code: '11010301', label: 'Other Federation Account Transfers', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'rev-igr', code: '12000000', label: 'Independent Revenue (IGR)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'rev-grants', code: '13000000', label: 'Aids and Grants (Domestic & Foreign)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'rev-cdf', code: '14000000', label: 'Capital Development Fund (CDF) Receipts & Loans', original: 0, revised: 0, qActual: 0, ytdActual: 0 }
];

const DEFAULT_EXPENDITURE_ROWS = [
  { id: 'exp-pers', code: '21000000', label: 'Personnel Cost (Salaries & Allowances)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'exp-over', code: '22020000', label: 'Overhead Cost (Running Costs & Services)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'exp-debt', code: '22060000', label: 'Public Debt Charges (Loan Repayments)', original: 0, revised: 0, qActual: 0, ytdActual: 0 },
  { id: 'exp-cap', code: '23000000', label: 'Capital Expenditure (Projects & Infrastructure)', original: 0, revised: 0, qActual: 0, ytdActual: 0 }
];

const DEFAULT_MDA_ROWS = EDUCATION_NCOA_MDAS.map((m, idx) => ({
  id: `mda-${idx + 1}`,
  code: m.code,
  label: m.name,
  original: 0,
  revised: 0,
  qActual: 0,
  ytdActual: 0
}));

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
      className="w-full min-w-[115px] px-2.5 py-1.5 text-right bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold tabular-nums"
    />
  );
}

export default function QuarterlyBPR() {
  const [stateName, setStateName] = useState('Kaduna');
  const [fiscalYear, setFiscalYear] = useState(2026);
  const [quarter, setQuarter] = useState('Q3');
  const [sectorTitle, setSectorTitle] = useState('Education Sector (Code 0517)');
  const [revenues, setRevenues] = useState(DEFAULT_REVENUE_ROWS);
  const [expenditures, setExpenditures] = useState(DEFAULT_EXPENDITURE_ROWS);
  const [mdaRows, setMdaRows] = useState(DEFAULT_MDA_ROWS);
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BPR_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.stateName) setStateName(parsed.stateName);
        if (parsed.fiscalYear) setFiscalYear(parsed.fiscalYear);
        if (parsed.quarter) setQuarter(parsed.quarter);
        if (parsed.sectorTitle) setSectorTitle(parsed.sectorTitle);
        if (Array.isArray(parsed.revenues)) setRevenues(parsed.revenues);
        if (Array.isArray(parsed.expenditures)) setExpenditures(parsed.expenditures);
        if (Array.isArray(parsed.mdaRows)) setMdaRows(parsed.mdaRows);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        BPR_STORAGE_KEY,
        JSON.stringify({ stateName, fiscalYear, quarter, sectorTitle, revenues, expenditures, mdaRows })
      );
    } catch {
      // ignore
    }
  }, [stateName, fiscalYear, quarter, sectorTitle, revenues, expenditures, mdaRows]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const activePeriod = REPORTING_PERIODS.find((p) => p.id === quarter) || REPORTING_PERIODS[2];
  const proRata = activePeriod.proRataPct;

  const sumRows = (rows) =>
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

  const revTotals = useMemo(() => sumRows(revenues), [revenues]);
  const expTotals = useMemo(() => sumRows(expenditures), [expenditures]);
  const mdaTotals = useMemo(() => sumRows(mdaRows), [mdaRows]);

  const overallExpPerf = expTotals.final > 0 ? (expTotals.ytdActual / expTotals.final) * 100 : 0;
  const overallRevPerf = revTotals.final > 0 ? (revTotals.ytdActual / revTotals.final) * 100 : 0;
  const sectorPerf = mdaTotals.final > 0 ? (mdaTotals.ytdActual / mdaTotals.final) * 100 : 0;

  const updateRow = (setter, id, field, value) => {
    setter((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addMdaRow = () => {
    setMdaRows((prev) => [
      ...prev,
      { id: `mda-${Date.now()}`, code: '', label: 'New Agency / Ministry', original: 0, revised: 0, qActual: 0, ytdActual: 0 }
    ]);
  };

  const removeMdaRow = (id) => {
    setMdaRows((prev) => prev.filter((r) => r.id !== id));
  };

  const clearAll = () => {
    setRevenues(DEFAULT_REVENUE_ROWS);
    setExpenditures(DEFAULT_EXPENDITURE_ROWS);
    setMdaRows(DEFAULT_MDA_ROWS);
    showToast('Quarterly BPR figures cleared');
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

  const exportBPRCsv = () => {
    const lines = [
      ['Section', 'NCOA Code', 'Line Item', 'Original Budget', 'Revised Budget', 'Final Budget', `${quarter} Actual`, 'YTD Actual', 'Performance %', 'Unspent Balance']
    ];
    const pushRows = (sec, rows) => {
      rows.forEach((r) => {
        const fin = getFinalBudget(r);
        const pct = getPerformancePct(r).toFixed(1) + '%';
        lines.push([sec, r.code, `"${(r.label || '').replace(/"/g, '""')}"`, r.original, r.revised, fin, r.qActual, r.ytdActual, pct, fin - r.ytdActual]);
      });
    };
    pushRows('Revenue', revenues);
    pushRows('Expenditure', expenditures);
    pushRows(sectorTitle, mdaRows);

    const csv = lines.map((l) => l.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${stateName}_${fiscalYear}_${quarter}_BPR.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('BPR CSV exported');
  };

  const exportBPRHtml = () => {
    const tableHtml = (title, rows, totals) => `
      <h2>${title}</h2>
      <table>
        <thead>
          <tr>
            <th>Code</th><th>Line Item</th><th class="num">Original Budget</th><th class="num">Final Budget</th>
            <th class="num">${quarter} Actual</th><th class="num">YTD Actual</th><th class="num">Perf. %</th><th class="num">Unspent</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((r) => {
              const fin = getFinalBudget(r);
              return `<tr>
                <td>${r.code || ''}</td>
                <td>${r.label}</td>
                <td class="num">${formatCurrency(r.original)}</td>
                <td class="num">${formatCurrency(fin)}</td>
                <td class="num">${formatCurrency(r.qActual)}</td>
                <td class="num">${formatCurrency(r.ytdActual)}</td>
                <td class="num">${getPerformancePct(r).toFixed(1)}%</td>
                <td class="num">${formatCurrency(fin - r.ytdActual)}</td>
              </tr>`;
            })
            .join('')}
          <tr class="total">
            <td></td><td>Total</td>
            <td class="num">${formatCurrency(totals.original)}</td>
            <td class="num">${formatCurrency(totals.final)}</td>
            <td class="num">${formatCurrency(totals.qActual)}</td>
            <td class="num">${formatCurrency(totals.ytdActual)}</td>
            <td class="num">${totals.final > 0 ? ((totals.ytdActual / totals.final) * 100).toFixed(1) : '0.0'}%</td>
            <td class="num">${formatCurrency(totals.balance)}</td>
          </tr>
        </tbody>
      </table>`;

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${stateName} State ${fiscalYear} ${quarter} Budget Performance Report</title>
<style>
  body { font-family: Inter, Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; line-height: 1.6; }
  .sheet { max-width: 1000px; margin: 0 auto; background: #fff; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0; }
  h1 { margin: 0 0 6px; font-size: 24px; }
  .sub { color: #475569; font-size: 13px; margin-bottom: 24px; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-bottom: 24px; }
  .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; }
  .kpi label { display: block; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; }
  .kpi strong { display: block; font-size: 19px; margin-top: 4px; color: #0f172a; }
  h2 { font-size: 16px; margin: 24px 0 10px; color: #0f172a; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 18px; }
  th, td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; color: #334155; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  tr.total td { font-weight: 800; background: #f8fafc; border-top: 2px solid #cbd5e1; }
</style>
</head>
<body>
  <div class="sheet">
    <h1>${stateName} State ${fiscalYear} ${activePeriod.label} Budget Performance Report</h1>
    <div class="sub">Prepared with NaijaBudget Pro. Benchmark target at ${quarter} is ${proRata}% of the annual budget.</div>
    <div class="kpis">
      <div class="kpi"><label>Revenue Collected (YTD)</label><strong>${formatShortCurrency(revTotals.ytdActual)} (${overallRevPerf.toFixed(1)}%)</strong></div>
      <div class="kpi"><label>Total Spent (YTD)</label><strong>${formatShortCurrency(expTotals.ytdActual)} (${overallExpPerf.toFixed(1)}%)</strong></div>
      <div class="kpi"><label>${sectorTitle} Spent</label><strong>${formatShortCurrency(mdaTotals.ytdActual)} (${sectorPerf.toFixed(1)}%)</strong></div>
      <div class="kpi"><label>${quarter} Pro-Rata Target</label><strong>${proRata}%</strong></div>
    </div>
    ${tableHtml('1. Revenue Performance (NCOA Standard)', revenues, revTotals)}
    ${tableHtml('2. Expenditure Performance by Economic Class', expenditures, expTotals)}
    ${tableHtml(`3. ${sectorTitle} Agency Breakdown`, mdaRows, mdaTotals)}
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${stateName}_${fiscalYear}_${quarter}_BPR_Report.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Plain-English BPR Report downloaded');
  };

  const renderBPRTable = (title, subtitle, rows, setter, totals, editableMeta = false) => (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-black text-base text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        {editableMeta && (
          <button
            type="button"
            onClick={addMdaRow}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
          >
            <Plus size={14} /> Add Agency
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <th className="py-3 px-3 w-32">NCOA Code</th>
              <th className="py-3 px-3 min-w-[200px]">Budget Line / Agency</th>
              <th className="py-3 px-3 text-right">Original Budget</th>
              <th className="py-3 px-3 text-right">Revised Budget</th>
              <th className="py-3 px-3 text-right">{quarter} Actual</th>
              <th className="py-3 px-3 text-right">YTD Actual</th>
              <th className="py-3 px-3 text-right">Perf. %</th>
              <th className="py-3 px-3 text-right">Status</th>
              {editableMeta && <th className="py-3 px-2 w-10"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {rows.map((row) => {
              const fin = getFinalBudget(row);
              const pct = getPerformancePct(row);
              return (
                <tr key={row.id} className="hover:bg-slate-50/60">
                  <td className="py-2 px-3">
                    {editableMeta ? (
                      <input
                        type="text"
                        value={row.code}
                        onChange={(e) => updateRow(setter, row.id, 'code', e.target.value)}
                        placeholder="051700..."
                        className="w-28 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
                      />
                    ) : (
                      <span className="font-mono text-[11px] text-slate-500">{row.code}</span>
                    )}
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-800">
                    {editableMeta ? (
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) => updateRow(setter, row.id, 'label', e.target.value)}
                        className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
                      />
                    ) : (
                      row.label
                    )}
                  </td>
                  <td className="py-2 px-2">
                    <NumInput value={row.original} onChange={(v) => updateRow(setter, row.id, 'original', v)} />
                  </td>
                  <td className="py-2 px-2">
                    <NumInput value={row.revised} onChange={(v) => updateRow(setter, row.id, 'revised', v)} />
                  </td>
                  <td className="py-2 px-2">
                    <NumInput value={row.qActual} onChange={(v) => updateRow(setter, row.id, 'qActual', v)} />
                  </td>
                  <td className="py-2 px-2">
                    <NumInput value={row.ytdActual} onChange={(v) => updateRow(setter, row.id, 'ytdActual', v)} />
                  </td>
                  <td className="py-2 px-3 text-right font-black text-slate-800 tabular-nums">
                    {pct.toFixed(1)}%
                  </td>
                  <td className="py-2 px-3 text-right">{statusBadge(pct, fin > 0)}</td>
                  {editableMeta && (
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => removeMdaRow(row.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                        title="Remove row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
            <tr className="bg-slate-900 text-white font-black text-xs">
              <td className="py-3 px-3">TOTAL</td>
              <td className="py-3 px-3">Combined {title}</td>
              <td className="py-3 px-3 text-right tabular-nums">{formatShortCurrency(totals.original)}</td>
              <td className="py-3 px-3 text-right tabular-nums">{formatShortCurrency(totals.revised)}</td>
              <td className="py-3 px-3 text-right tabular-nums">{formatShortCurrency(totals.qActual)}</td>
              <td className="py-3 px-3 text-right tabular-nums text-teal-400">{formatShortCurrency(totals.ytdActual)}</td>
              <td className="py-3 px-3 text-right tabular-nums text-teal-300">
                {totals.final > 0 ? ((totals.ytdActual / totals.final) * 100).toFixed(1) : '0.0'}%
              </td>
              <td className="py-3 px-3 text-right text-[11px] text-slate-300">
                Bal: {formatShortCurrency(totals.balance)}
              </td>
              {editableMeta && <td></td>}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
      {toast && (
        <div className="fixed top-24 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold">
          {toast}
        </div>
      )}

      {/* HEADER & CONTROLS */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 md:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-black uppercase tracking-wider mb-2">
            <FileSpreadsheet size={13} /> Official NCOA / Quarterly BPR Format
          </div>
          <h2 className="text-xl md:text-2xl font-black text-slate-900">
            Quarterly Budget Performance Report (BPR)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Matches official Nigerian State quarterly performance documents: Original Budget, Revised Budget, Quarter Actual, Year-to-Date Actual, and Performance % against the {quarter} target ({proRata}%).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none cursor-pointer"
          >
            {STATES.map((s) => (
              <option key={s} value={s}>{s} State</option>
            ))}
          </select>
          <select
            value={fiscalYear}
            onChange={(e) => setFiscalYear(Number(e.target.value))}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none cursor-pointer"
          >
            {FISCAL_YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
            className="px-3 py-2 bg-teal-50 border border-teal-200 rounded-xl text-xs font-black text-teal-800 outline-none cursor-pointer"
          >
            {REPORTING_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportBPRHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-sm transition-colors"
          >
            <FileDown size={14} /> Download Report
          </button>
          <button
            type="button"
            onClick={exportBPRCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors"
          >
            <Download size={14} /> CSV
          </button>
          <button
            type="button"
            onClick={clearAll}
            title="Clear BPR Figures"
            className="p-2 bg-white border border-slate-200 hover:text-red-600 text-slate-500 rounded-xl transition-colors"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* KPI SUMMARY STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Revenue Collected (YTD)</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{formatShortCurrency(revTotals.ytdActual)}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {overallRevPerf.toFixed(1)}% of {formatShortCurrency(revTotals.final)} final budget
          </p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Spent (YTD)</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{formatShortCurrency(expTotals.ytdActual)}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {overallExpPerf.toFixed(1)}% of {formatShortCurrency(expTotals.final)} final budget
          </p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{sectorTitle} Spent</p>
          <p className="text-2xl font-black text-teal-600 mt-1">{formatShortCurrency(mdaTotals.ytdActual)}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {sectorPerf.toFixed(1)}% of {formatShortCurrency(mdaTotals.final)} sector vote
          </p>
        </div>
        <div className="bg-slate-900 p-5 rounded-3xl text-white shadow-sm">
          <p className="text-[10px] font-black text-teal-400 uppercase tracking-widest">{quarter} Pro-Rata Benchmark</p>
          <p className="text-2xl font-black mt-1">{proRata}% Target</p>
          <p className="text-xs text-slate-300 mt-1">
            Unspent sector balance: {formatShortCurrency(mdaTotals.balance)}
          </p>
        </div>
      </div>

      {/* SECTION 1: REVENUE */}
      {renderBPRTable(
        'Revenue Performance',
        'Opening Balance, Government Share of FAAC, VAT, Independent Revenue (IGR), Grants, and Capital Development Fund Receipts.',
        revenues,
        setRevenues,
        revTotals,
        false
      )}

      {/* SECTION 2: EXPENDITURE */}
      {renderBPRTable(
        'Expenditure by Economic Class',
        'Personnel Cost, Overhead Cost, Public Debt Charges, and Capital Expenditure.',
        expenditures,
        setExpenditures,
        expTotals,
        false
      )}

      {/* SECTION 3: SECTOR / EDUCATION MDAs */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-bold text-slate-600">Sector Focus:</label>
          <input
            type="text"
            value={sectorTitle}
            onChange={(e) => setSectorTitle(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-teal-500 min-w-[240px]"
          />
        </div>
        {renderBPRTable(
          `${sectorTitle} Agency Performance`,
          'Enter figures directly from the state Quarterly Budget Implementation Report by NCOA Administrative Code.',
          mdaRows,
          setMdaRows,
          mdaTotals,
          true
        )}
      </div>
    </div>
  );
}
