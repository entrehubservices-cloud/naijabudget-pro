# NaijaBudget Pro

Enterprise-grade fiscal analytics dashboard tailored for Nigerian state-level budget tracking, MDA allocation modeling, anomaly diagnostics, and interactive visual comparison analytics.

## Features

- **State Summary Dashboard**: Track Draft, Proposed, and Approved budgets across all 36 Nigerian States + FCT with real-time fiscal ratios (IGR Dependency, Debt Service Ratio, CAPEX vs Recurrent split), stage variance indicators, and automated fiscal risk alerts.
- **MDA Budget Tracker**: Hierarchical Ministry, Department, and Agency builder with collapsible Economic Classification, Functional, Programme, and Sector Capital breakdowns plus `% of MDA` and `% of State` share badges.
- **Interactive Chart Analytics Canvas**: Powered by Recharts with customizable Bar, Area, Line, Donut/Pie, Composed, and MDA Comparison charts, tooltips in Nigerian Naira (`₦`), and fullscreen inspection mode.
- **Fiscal AI Copilot**: Dual-persona assistant (**Objective Data** & **Advocacy Brief**) with Gemini API support plus a deterministic offline fiscal diagnostics engine.
- **Data Portability**: One-click sample datasets (Kaduna & Lagos State), CSV/JSON export, JSON import, and automatic `localStorage` persistence.

## Installed Data Analysis Agent Skills

This repository includes data analysis and visualization agent skills under `.agents/skills/`:
- `data-analysis-skills`
- `data-analysis-expert`
- `data-lens`
- `financial-kpi`
- `anomaly-analysis`
- `monthly-report`
- `antigravity-data-analysis`

## Local Development

```bash
npm install
npm run dev
```

## Deployment

Configured for zero-config deployment on Vercel (`vite` framework). Optional environment variable:
- `VITE_GEMINI_API_KEY`: Gemini API key for live AI Copilot narratives (also configurable directly in the Fiscal Copilot drawer).
