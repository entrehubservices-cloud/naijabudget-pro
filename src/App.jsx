import React, { useState, useEffect, Suspense, lazy } from 'react';
import { LayoutDashboard, FileSpreadsheet, Satellite } from 'lucide-react';
import BudgetAnalyzerApp from './budget-analyzer';
import SignInScreen from './SignInScreen';
import QuarterlyBPR from './QuarterlyBPR';

const ProjectTracker = lazy(() => import('./ProjectTracker'));

const USER_STORAGE_KEY = 'naijabudget_user_v2';
const WORKSPACE_STORAGE_KEY = 'naijabudget_pro_workspace_v3';

// Ensure fresh sessions always start with "Select State" and "Select Year" rather than restoring an old default
function clearSavedDefaultSelection() {
  try {
    if (sessionStorage.getItem('nbp_selection_cleared_v1')) return;
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.activeState || parsed.activeYear)) {
        parsed.activeState = '';
        parsed.activeYear = '';
        localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(parsed));
      }
    }
    sessionStorage.setItem('nbp_selection_cleared_v1', '1');
  } catch {
    // ignore
  }
}

clearSavedDefaultSelection();

export default function App() {
  const [activeSuite, setActiveSuite] = useState('analyzer');
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const origRemoveItem = localStorage.removeItem.bind(localStorage);
    localStorage.removeItem = (key) => {
      origRemoveItem(key);
      if (key === USER_STORAGE_KEY) {
        setUser(null);
      }
    };
    return () => {
      localStorage.removeItem = origRemoveItem;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const syncUiText = () => {
      document.querySelectorAll('select option[value=""]').forEach((opt) => {
        const txt = (opt.textContent || '').trim();
        if (txt === 'Choose State' || txt === 'Choose State (All Nigeria)') opt.textContent = 'Select State';
        if (txt === 'Year' || txt === 'Choose Year') opt.textContent = 'Select Year';
      });
      document.querySelectorAll('aside p').forEach((p) => {
        if ((p.textContent || '').includes('Plain everyday English for citizens, teachers, doctors, and students')) {
          p.remove();
        }
      });
    };
    syncUiText();
    const observer = new MutationObserver(syncUiText);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [user, activeSuite]);

  const handleSignIn = (profile) => {
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
      sessionStorage.removeItem('nbp_selection_cleared_v1');
      clearSavedDefaultSelection();
    } catch {
      // ignore
    }
    setUser(profile);
  };

  if (!user) {
    return <SignInScreen onSignIn={handleSignIn} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <nav className="bg-slate-950 text-white border-b border-slate-800 print:hidden">
        <div className="max-w-7xl mx-auto px-3 md:px-6 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSuite('analyzer')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeSuite === 'analyzer'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <LayoutDashboard size={14} /> Budget Analyzer
            </button>
            <button
              type="button"
              onClick={() => setActiveSuite('bpr')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeSuite === 'bpr'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <FileSpreadsheet size={14} /> Quarterly Execution (NCOA)
            </button>
            <button
              type="button"
              onClick={() => setActiveSuite('eagle_eye')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeSuite === 'eagle_eye'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Satellite size={14} /> Eagle Eye 3D Watch
            </button>
          </div>
          <span className="hidden md:inline-block text-[11px] font-semibold text-slate-400 shrink-0">
            {user.organization ? `${user.organization} (${user.name})` : user.name}
          </span>
        </div>
      </nav>

      <div className="flex-1">
        {activeSuite === 'analyzer' && <BudgetAnalyzerApp />}
        {activeSuite === 'bpr' && <QuarterlyBPR />}
        {activeSuite === 'eagle_eye' && (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center bg-slate-950 text-teal-400 text-sm font-bold">
                Loading Eagle Eye 3D Satellite Map...
              </div>
            }
          >
            <ProjectTracker />
          </Suspense>
        )}
      </div>
    </div>
  );
}
