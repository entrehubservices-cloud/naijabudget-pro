import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  FileText,
  Upload,
  Trash2,
  Link2,
  Copy,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  LogOut,
  MapPin,
  Download,
  ExternalLink,
  Search,
  RefreshCw,
  Satellite,
  MessageSquare,
  Plus,
  Lock
} from 'lucide-react';
import { STATES, formatShortCurrency } from './sample-data';
import {
  refreshSessionIfNeeded,
  signInAdmin,
  signOutAdmin,
  checkIsAdmin,
  listPolicyDocuments,
  createPolicyDocument,
  deletePolicyDocument,
  getPublicFileUrl,
  listTrackingLinks,
  createTrackingLink,
  toggleTrackingLinkActive,
  deleteTrackingLink,
  listFieldSubmissions,
  updateSubmissionReview
} from './lib/supabaseClient';

const DOC_TYPES = [
  'State Budget',
  'State Development Plan',
  'PFM Policy',
  'Procurement Policy',
  'Citizens Budget',
  'Quarterly BPR',
  'Audit Report',
  'Other'
];

const SECTORS = [
  'All Sectors',
  'Education',
  'Health',
  'Roads & Infrastructure',
  'Water / WASH',
  'Agriculture',
  'Social Protection',
  'Governance & Finance'
];

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function AdminDashboard({ onInspectSite }) {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState('docs'); // 'docs' | 'links' | 'submissions'
  const [docs, setDocs] = useState([]);
  const [links, setLinks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState('');

  // Upload Document form state
  const [docSearch, setDocSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('All');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docFile, setDocFile] = useState(null);
  const [docDraft, setDocDraft] = useState({
    title: '',
    doc_type: 'State Budget',
    state: 'Kaduna',
    fiscal_year: '2026',
    sector: 'All Sectors',
    summary: '',
    tagsText: ''
  });

  // Tracking Link form state
  const [creatingLink, setCreatingLink] = useState(false);
  const [linkDraft, setLinkDraft] = useState({
    project_title: '',
    sector: 'Education',
    state: 'Kaduna',
    lga: '',
    ward: '',
    approved_budget: '',
    expected_lat: '',
    expected_lng: '',
    instructions: '',
    linked_document_id: '',
    expires_at: ''
  });

  // Review modal state
  const [reviewFilter, setReviewFilter] = useState('all');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = async (activeSession) => {
    if (!activeSession?.access_token) return;
    setLoadingData(true);
    try {
      const [d, l, s] = await Promise.all([
        listPolicyDocuments(activeSession.access_token),
        listTrackingLinks(activeSession.access_token),
        listFieldSubmissions(activeSession.access_token)
      ]);
      setDocs(d || []);
      setLinks(l || []);
      setSubmissions(s || []);
    } catch (e) {
      notify(e.message || 'Could not load admin records.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await refreshSessionIfNeeded();
        if (!active) return;
        if (s) {
          const ok = await checkIsAdmin(s);
          setSession(s);
          setIsAdmin(ok);
          if (ok) await loadAll(s);
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const s = await signInAdmin(authEmail, authPassword);
      const ok = await checkIsAdmin(s);
      setSession(s);
      setIsAdmin(ok);
      if (ok) {
        await loadAll(s);
        notify('Signed in to Admin Console.');
      } else {
        setAuthError(
          'Your account signed in, but is not yet listed in the admin_users table. Add your user ID in Supabase to grant admin access.'
        );
      }
    } catch (err) {
      setAuthError(err.message || 'Sign in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setSession(null);
    setIsAdmin(false);
    setDocs([]);
    setLinks([]);
    setSubmissions([]);
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docFile || !docDraft.title.trim()) {
      notify('Please choose a file and enter a document title.');
      return;
    }
    setUploadingDoc(true);
    try {
      const tags = docDraft.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const created = await createPolicyDocument(
        {
          ...docDraft,
          policy_linkage_tags: tags
        },
        docFile,
        session
      );
      setDocs((prev) => [created, ...prev]);
      setDocDraft({
        title: '',
        doc_type: 'State Budget',
        state: docDraft.state,
        fiscal_year: docDraft.fiscal_year,
        sector: 'All Sectors',
        summary: '',
        tagsText: ''
      });
      setDocFile(null);
      notify('Government document uploaded to cloud library.');
    } catch (err) {
      notify(err.message || 'Upload failed.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDoc = async (doc) => {
    if (!confirm(`Delete "${doc.title}"?`)) return;
    try {
      await deletePolicyDocument(doc, session.access_token);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      notify('Document deleted.');
    } catch (err) {
      notify(err.message || 'Could not delete document.');
    }
  };

  const handleCreateLink = async (e) => {
    e.preventDefault();
    if (!linkDraft.project_title.trim() || !linkDraft.state) return;
    setCreatingLink(true);
    try {
      const created = await createTrackingLink(linkDraft, session);
      setLinks((prev) => [created, ...prev]);
      setLinkDraft({
        project_title: '',
        sector: 'Education',
        state: linkDraft.state,
        lga: '',
        ward: '',
        approved_budget: '',
        expected_lat: '',
        expected_lng: '',
        instructions: '',
        linked_document_id: '',
        expires_at: ''
      });
      const url = `${window.location.origin}/#track=${created.token}`;
      try {
        await navigator.clipboard.writeText(url);
        notify('Custom tracking link created & copied to clipboard!');
      } catch {
        notify('Custom tracking link created.');
      }
    } catch (err) {
      notify(err.message || 'Could not create tracking link.');
    } finally {
      setCreatingLink(false);
    }
  };

  const copyTrackingUrl = async (token) => {
    const url = `${window.location.origin}/#track=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      notify('Field tracking link copied.');
    } catch {
      notify(url);
    }
  };

  const handleToggleLink = async (link) => {
    try {
      const updated = await toggleTrackingLinkActive(link.id, !link.is_active, session.access_token);
      setLinks((prev) => prev.map((l) => (l.id === link.id ? updated : l)));
      notify(updated.is_active ? 'Tracking link activated.' : 'Tracking link paused.');
    } catch (err) {
      notify(err.message || 'Could not update link.');
    }
  };

  const handleDeleteLink = async (link) => {
    if (!confirm(`Delete tracking link for "${link.project_title}"?`)) return;
    try {
      await deleteTrackingLink(link.id, session.access_token);
      setLinks((prev) => prev.filter((l) => l.id !== link.id));
      notify('Tracking link removed.');
    } catch (err) {
      notify(err.message || 'Could not remove link.');
    }
  };

  const handleReview = async (sub, status) => {
    try {
      const updated = await updateSubmissionReview(sub.id, status, sub.reviewer_notes || '', session.access_token);
      setSubmissions((prev) => prev.map((x) => (x.id === sub.id ? updated : x)));
      notify(`Submission marked as ${status}.`);
    } catch (err) {
      notify(err.message || 'Could not update submission.');
    }
  };

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return docs.filter((d) => {
      const matchType = docTypeFilter === 'All' || d.doc_type === docTypeFilter;
      const matchQ =
        !q ||
        d.title.toLowerCase().includes(q) ||
        (d.state || '').toLowerCase().includes(q) ||
        (d.summary || '').toLowerCase().includes(q);
      return matchType && matchQ;
    });
  }, [docs, docSearch, docTypeFilter]);

  const filteredSubmissions = useMemo(() => {
    if (reviewFilter === 'all') return submissions;
    return submissions.filter((s) => s.review_status === reviewFilter);
  }, [submissions, reviewFilter]);

  if (checkingAuth) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-600 text-sm font-semibold">
        <RefreshCw className="animate-spin mr-2" size={16} /> Checking admin session...
      </div>
    );
  }

  // Admin Login Gate
  if (!session || !isAdmin) {
    return (
      <div className="max-w-md mx-auto my-12 px-4">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-slate-950 text-teal-400">
              <Lock size={22} />
            </div>
            <div>
              <h2 className="font-black text-xl text-slate-900">Admin Console</h2>
              <p className="text-xs text-slate-500">Policy Documents · Tracking Links · Field Reviews</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="admin@organization.org"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Password</label>
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-black text-sm transition-colors"
            >
              {signingIn ? 'Signing in...' : 'Sign In to Admin Dashboard'}
            </button>

            {session && !isAdmin && (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Sign out ({session.user?.email})
              </button>
            )}
          </form>

          <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-100 pt-3">
            Access is restricted to authorized administrator accounts managed via Supabase Auth and the{' '}
            <code className="font-mono text-slate-700">admin_users</code> table.
          </p>
        </div>
      </div>
    );
  }

  const pendingCount = submissions.filter((s) => s.review_status === 'pending').length;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-950 text-teal-300 px-4 py-3 rounded-xl shadow-2xl border border-teal-500/40 text-xs font-bold">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-slate-950 text-white rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-teal-500/20 border border-teal-400/30 text-teal-300">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 className="font-black text-lg md:text-xl">Admin Backend Dashboard</h1>
            <p className="text-xs text-slate-400">
              Signed in as {session.user?.email} · Manage government policy documents, ward tracking links &amp; live submissions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadAll(session)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
          >
            <RefreshCw size={13} className={loadingData ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/30 text-red-200 text-xs font-bold"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Policy &amp; Budget Docs</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{docs.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Active Tracking Links</p>
          <p className="text-2xl font-black text-teal-600 mt-1">{links.filter((l) => l.is_active).length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Field Submissions</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{submissions.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pending Review</p>
          <p className={`text-2xl font-black mt-1 ${pendingCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {pendingCount}
          </p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'docs', label: 'Government Documents', icon: FileText, count: docs.length },
          { id: 'links', label: 'Custom Tracking Links', icon: Link2, count: links.length },
          { id: 'submissions', label: 'Field Submissions', icon: MapPin, count: pendingCount || submissions.length }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black border transition-all ${
                tab === t.id
                  ? 'bg-slate-950 text-teal-300 border-slate-950 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Icon size={14} /> {t.label}
              <span className="px-1.5 py-0.5 rounded-md bg-teal-500/20 text-[10px]">{t.count}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: GOVERNMENT DOCUMENTS ==================== */}
      {tab === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Upload Form */}
          <form
            onSubmit={handleUploadDoc}
            className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-3.5 h-fit"
          >
            <h2 className="font-black text-base text-slate-900 flex items-center gap-2">
              <Upload size={17} className="text-teal-600" /> Upload Government Document
            </h2>
            <p className="text-xs text-slate-500">
              Upload State Budgets, Development Plans, PFM Policies, or Procurement Laws for policy-to-budget linkage.
            </p>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Document Title</label>
              <input
                type="text"
                required
                value={docDraft.title}
                onChange={(e) => setDocDraft({ ...docDraft, title: e.target.value })}
                placeholder="e.g. Kaduna State 2026 Approved Budget"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Document Type</label>
                <select
                  value={docDraft.doc_type}
                  onChange={(e) => setDocDraft({ ...docDraft, doc_type: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt} value={dt}>{dt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">State</label>
                <select
                  value={docDraft.state}
                  onChange={(e) => setDocDraft({ ...docDraft, state: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  <option value="Federal / National">Federal / National</option>
                  {STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Fiscal Year / Period</label>
                <input
                  type="text"
                  required
                  value={docDraft.fiscal_year}
                  onChange={(e) => setDocDraft({ ...docDraft, fiscal_year: e.target.value })}
                  placeholder="2026 or 2021-2025"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Primary Sector</label>
                <select
                  value={docDraft.sector}
                  onChange={(e) => setDocDraft({ ...docDraft, sector: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  {SECTORS.map((sec) => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Policy-Budget Linkage Tags (comma-separated)</label>
              <input
                type="text"
                value={docDraft.tagsText}
                onChange={(e) => setDocDraft({ ...docDraft, tagsText: e.target.value })}
                placeholder="e.g. OGP, Public Procurement, UBE, PHC"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Summary / Key Highlights</label>
              <textarea
                rows={3}
                value={docDraft.summary}
                onChange={(e) => setDocDraft({ ...docDraft, summary: e.target.value })}
                placeholder="Brief summary of the document and how it links to budget priorities..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Attach File (PDF, DOCX, XLSX, CSV)</label>
              <input
                type="file"
                required
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white file:font-bold"
              />
            </div>

            <button
              type="submit"
              disabled={uploadingDoc}
              className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs shadow-sm"
            >
              {uploadingDoc ? 'Uploading to Supabase...' : 'Publish Document'}
            </button>
          </form>

          {/* Documents List */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-black text-base text-slate-900">Document Library ({filteredDocs.length})</h2>
              <div className="flex items-center gap-2">
                <select
                  value={docTypeFilter}
                  onChange={(e) => setDocTypeFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  <option value="All">All Types</option>
                  {DOC_TYPES.map((dt) => (
                    <option key={dt} value={dt}>{dt}</option>
                  ))}
                </select>
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Search..."
                    className="pl-7 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none w-36"
                  />
                </div>
              </div>
            </div>

            {filteredDocs.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400">
                No government documents uploaded yet. Use the form on the left to publish your first State Budget or Policy document.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => (
                  <div key={doc.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase tracking-wider mb-1">
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                          {doc.doc_type}
                        </span>
                        <span className="text-slate-500">{doc.state} · {doc.fiscal_year}</span>
                        <span className="text-slate-400">{formatBytes(doc.file_size)}</span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 truncate">{doc.title}</h3>
                      {doc.summary && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{doc.summary}</p>}
                      {Array.isArray(doc.policy_linkage_tags) && doc.policy_linkage_tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {doc.policy_linkage_tags.map((tag) => (
                            <span key={tag} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={getPublicFileUrl('policy-documents', doc.file_path)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Download size={13} /> Open
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc)}
                        className="p-2 rounded-xl text-red-500 hover:bg-red-50"
                        title="Delete document"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: CUSTOM TRACKING LINKS ==================== */}
      {tab === 'links' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Create Link Form */}
          <form
            onSubmit={handleCreateLink}
            className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-3.5 h-fit"
          >
            <h2 className="font-black text-base text-slate-900 flex items-center gap-2">
              <Plus size={17} className="text-teal-600" /> Generate Field-Tracking Link
            </h2>
            <p className="text-xs text-slate-500">
              Create a shareable link for CSO representatives in any ward or LGA to upload live project photos, GPS coordinates, and status updates directly into this dashboard.
            </p>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Project Name</label>
              <input
                type="text"
                required
                value={linkDraft.project_title}
                onChange={(e) => setLinkDraft({ ...linkDraft, project_title: e.target.value })}
                placeholder="e.g. Rehabilitation of Rido PHC Maternity Block"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">State</label>
                <select
                  value={linkDraft.state}
                  onChange={(e) => setLinkDraft({ ...linkDraft, state: e.target.value })}
                  className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  {STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">LGA</label>
                <input
                  type="text"
                  value={linkDraft.lga}
                  onChange={(e) => setLinkDraft({ ...linkDraft, lga: e.target.value })}
                  placeholder="Chikun"
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Ward</label>
                <input
                  type="text"
                  value={linkDraft.ward}
                  onChange={(e) => setLinkDraft({ ...linkDraft, ward: e.target.value })}
                  placeholder="Rido"
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Sector</label>
                <select
                  value={linkDraft.sector}
                  onChange={(e) => setLinkDraft({ ...linkDraft, sector: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  {SECTORS.filter((s) => s !== 'All Sectors').map((sec) => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Approved Budget (₦)</label>
                <input
                  type="number"
                  min="0"
                  value={linkDraft.approved_budget}
                  onChange={(e) => setLinkDraft({ ...linkDraft, approved_budget: e.target.value })}
                  placeholder="25000000"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Expected Lat (optional)</label>
                <input
                  type="number"
                  step="any"
                  value={linkDraft.expected_lat}
                  onChange={(e) => setLinkDraft({ ...linkDraft, expected_lat: e.target.value })}
                  placeholder="10.4563"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Expected Lng (optional)</label>
                <input
                  type="number"
                  step="any"
                  value={linkDraft.expected_lng}
                  onChange={(e) => setLinkDraft({ ...linkDraft, expected_lng: e.target.value })}
                  placeholder="7.5251"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Link to Government Policy / Budget Document</label>
              <select
                value={linkDraft.linked_document_id}
                onChange={(e) => setLinkDraft({ ...linkDraft, linked_document_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="">None (standalone tracking link)</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    [{d.doc_type}] {d.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Instructions for Field Rep</label>
              <textarea
                rows={2}
                value={linkDraft.instructions}
                onChange={(e) => setLinkDraft({ ...linkDraft, instructions: e.target.value })}
                placeholder="Take wide shots of the building, roof, signboard, and stand at the site when tapping Use My GPS."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={creatingLink}
              className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs shadow-sm"
            >
              {creatingLink ? 'Generating...' : 'Generate & Copy Shareable Link'}
            </button>
          </form>

          {/* Existing Links */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-black text-base text-slate-900">Generated Links ({links.length})</h2>
            {links.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400">
                No custom tracking links yet. Create one on the left and share it via WhatsApp with your ward representative.
              </div>
            ) : (
              <div className="space-y-3">
                {links.map((l) => {
                  const fullUrl = `${window.location.origin}/#track=${l.token}`;
                  const waText = encodeURIComponent(
                    `Please help verify this public project (${l.project_title} - ${l.ward ? l.ward + ', ' : ''}${l.lga ? l.lga + ', ' : ''}${l.state}). Open the link at the project site to submit photos and GPS: ${fullUrl}`
                  );
                  return (
                    <div key={l.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                l.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {l.is_active ? 'Active' : 'Paused'}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {l.state}{l.lga ? ` · ${l.lga}` : ''}{l.ward ? ` · ${l.ward}` : ''}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-slate-900 mt-1">{l.project_title}</h3>
                          {Number(l.approved_budget) > 0 && (
                            <p className="text-[11px] text-slate-500">Approved: {formatShortCurrency(Number(l.approved_budget))}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleLink(l)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                          >
                            {l.is_active ? 'Pause' : 'Resume'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLink(l)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <code className="flex-1 min-w-[200px] truncate px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-mono text-slate-700">
                          {fullUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyTrackingUrl(l.token)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Copy size={12} /> Copy
                        </button>
                        <a
                          href={`https://wa.me/?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <MessageSquare size={12} /> WhatsApp
                        </a>
                        <a
                          href={fullUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          Open <ExternalLink size={11} />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: FIELD SUBMISSIONS ==================== */}
      {tab === 'submissions' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-base text-slate-900">Incoming CSO Field Submissions ({filteredSubmissions.length})</h2>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'pending', 'verified', 'flagged', 'rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setReviewFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black capitalize border ${
                    reviewFilter === st
                      ? 'bg-slate-950 text-teal-300 border-slate-950'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-400">
              No field submissions yet. Share a custom tracking link with a ward or LGA representative to receive photos and GPS reports here in real time.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSubmissions.map((sub) => (
                <div key={sub.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            sub.review_status === 'verified'
                              ? 'bg-emerald-100 text-emerald-700'
                              : sub.review_status === 'flagged'
                              ? 'bg-amber-100 text-amber-800'
                              : sub.review_status === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {sub.review_status}
                        </span>
                        <span className="text-[11px] font-bold text-slate-600 uppercase">
                          Reported: {sub.reported_status}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {new Date(sub.observed_at || sub.created_at).toLocaleDateString('en-NG')}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900">{sub.project_title}</h3>
                      <p className="text-xs text-slate-600">
                        {sub.state}{sub.lga ? `, ${sub.lga}` : ''}{sub.ward ? ` (${sub.ward})` : ''} · GPS:{' '}
                        <code className="font-mono">{Number(sub.lat).toFixed(5)}, {Number(sub.lng).toFixed(5)}</code>
                        {sub.gps_accuracy_m ? ` (±${Math.round(sub.gps_accuracy_m)}m)` : ''}
                      </p>
                      <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{sub.observation_notes}</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Submitted by <strong>{sub.reporter_name}</strong>
                        {sub.reporter_org ? ` (${sub.reporter_org})` : ''}
                        {sub.reporter_phone ? ` · ${sub.reporter_phone}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleReview(sub, 'verified')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 size={12} /> Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(sub, 'flagged')}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <AlertTriangle size={12} /> Flag
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(sub, 'rejected')}
                        className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <XCircle size={12} /> Reject
                      </button>
                      {onInspectSite && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectSite({
                              title: sub.project_title,
                              location: `${sub.lat}, ${sub.lng}`,
                              state: sub.state,
                              amount: 0
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-teal-300 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Satellite size={12} /> Open in Eagle Eye
                        </button>
                      )}
                    </div>
                  </div>

                  {Array.isArray(sub.photo_urls) && sub.photo_urls.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
                      {sub.photo_urls.map((ph, idx) => (
                        <a
                          key={idx}
                          href={ph.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-xl overflow-hidden border border-slate-200 hover:ring-2 hover:ring-teal-500"
                        >
                          <img src={ph.url} alt={ph.name || 'Field evidence'} className="w-24 h-20 object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
