import React, { useState, useEffect, Suspense, lazy } from 'react';
import { LayoutDashboard, FileSpreadsheet, Satellite, ShieldCheck } from 'lucide-react';
import SignInScreen from './SignInScreen';

const BudgetAnalyzerApp = lazy(() => import('./budget-analyzer'));
const QuarterlyBPR = lazy(() => import('./QuarterlyBPR'));

const ProjectTracker = lazy(() => import('./EagleEye'));
const AdminDashboard = lazy(() => import('./AdminDashboard'));

const USER_STORAGE_KEY = 'naijabudget_user_v2';
export default function App() {
  const [sample, setSample] = useState(false);
  const [inspection, setInspection] = useState(null);
  const openInspection = entry => { setInspection(entry); setActiveSuite('eagle_eye'); };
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
        setSample(false);
        setInspection(null);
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
    } catch {
      // ignore
    }
    setUser(profile);
  };

  if (!user) {
    return <SignInScreen onSignIn={handleSignIn} onSample={() => { setSample(true); setActiveSuite('analyzer'); setUser({ name: 'Sample workspace' }); }} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <nav aria-label="Budget tools" className="bg-slate-950 text-white border-b border-slate-800 print:hidden">
        <div className="max-w-7xl mx-auto px-3 md:px-6 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-current={activeSuite === 'analyzer' ? 'page' : undefined}
              onClick={() => setActiveSuite('analyzer')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeSuite === 'analyzer'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <LayoutDashboard size={14} /> Overview
            </button>
            <button
              type="button"
              disabled={sample} aria-current={activeSuite === 'bpr' ? 'page' : undefined}
              onClick={() => setActiveSuite('bpr')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeSuite === 'bpr'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <FileSpreadsheet size={14} /> Quarterly performance
            </button>
            <button
              type="button"
              disabled={sample} aria-current={activeSuite === 'eagle_eye' ? 'page' : undefined}
              onClick={() => setActiveSuite('eagle_eye')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeSuite === 'eagle_eye'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Satellite size={14} /> Eagle Eye 3D Watch
            </button>
            <button
              type="button"
              disabled={sample} aria-current={activeSuite === 'admin' ? 'page' : undefined}
              onClick={() => setActiveSuite('admin')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeSuite === 'admin'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <ShieldCheck size={14} /> Admin Console
            </button>
          </div>
          {sample && <button type="button" onClick={() => { setSample(false); setUser(null); }} className="shrink-0 rounded-lg px-3 py-2 text-sm text-white">Exit sample</button>}
          <span className="hidden md:inline-block text-[11px] font-semibold text-slate-400 shrink-0">
            {user.organization ? `${user.organization} (${user.name})` : user.name}
          </span>
        </div>
      </nav>

      <main className="flex-1">
        <Suspense fallback={<p role="status" className="p-8 text-center">Loading workspace…</p>}>
          {activeSuite === 'analyzer' && <BudgetAnalyzerApp sample={sample} onInspect={openInspection} />}
          {activeSuite === 'bpr' && <QuarterlyBPR />}
          {activeSuite === 'eagle_eye' && <ProjectTracker inspection={inspection} />}
          {activeSuite === 'admin' && <AdminDashboard onInspectSite={openInspection} />}
        </Suspense>
      </main>
    </div>
  );
}
