import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Navigation,
  Send,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { getTrackingLinkByToken, submitFieldReport } from './lib/supabaseClient';
import { STATES, formatShortCurrency } from './sample-data';

const STATUS_OPTIONS = [
  { value: 'ongoing', label: 'Ongoing / Work in Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'stalled', label: 'Stalled / No Activity' },
  { value: 'abandoned', label: 'Abandoned' },
  { value: 'planned', label: 'Not Started Yet' },
  { value: 'unverified', label: 'Location / Project Not Found' }
];

export default function PublicFieldTracker({ token }) {
  const [linkInfo, setLinkInfo] = useState(null);
  const [loadingLink, setLoadingLink] = useState(true);
  const [linkError, setLinkError] = useState('');

  const [form, setForm] = useState({
    project_title: '',
    state: '',
    lga: '',
    ward: '',
    sector: 'Other',
    lat: '',
    lng: '',
    gps_accuracy_m: '',
    reported_status: 'ongoing',
    reporter_name: '',
    reporter_org: '',
    reporter_phone: '',
    observed_at: new Date().toISOString().slice(0, 16),
    observation_notes: ''
  });
  const [gpsSource, setGpsSource] = useState('Not captured yet');
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedDone, setSubmittedDone] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!token) {
        setLoadingLink(false);
        return;
      }
      try {
        const info = await getTrackingLinkByToken(token);
        if (!active) return;
        if (!info) {
          setLinkError('This tracking link is invalid, paused, or expired. Please request a fresh link.');
        } else {
          setLinkInfo(info);
          setForm((prev) => ({
            ...prev,
            project_title: info.project_title || '',
            state: info.state || '',
            lga: info.lga || '',
            ward: info.ward || '',
            sector: info.sector || 'Other',
            lat: info.expected_lat != null ? String(info.expected_lat) : '',
            lng: info.expected_lng != null ? String(info.expected_lng) : ''
          }));
          if (info.expected_lat != null && info.expected_lng != null) {
            setGpsSource('Expected pin (please confirm at site)');
          }
        }
      } catch {
        if (active) setLinkError('Could not load tracking link details. Check your internet connection.');
      } finally {
        if (active) setLoadingLink(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const useDeviceGps = () => {
    if (!navigator.geolocation) {
      setGpsSource('GPS not supported on this device');
      return;
    }
    setGpsSource('Getting GPS lock...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = pos.coords;
        setForm((prev) => ({
          ...prev,
          lat: c.latitude.toFixed(6),
          lng: c.longitude.toFixed(6),
          gps_accuracy_m: String(Math.round(c.accuracy))
        }));
        setGpsSource(`Device GPS (±${Math.round(c.accuracy)}m)`);
      },
      () => {
        setGpsSource('GPS denied or unavailable. Enter coordinates manually.');
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const handlePhotos = async (e) => {
    const selected = Array.from(e.target.files || []).slice(0, 6);
    if (selected.length === 0) return;

    setPhotoFiles(selected);
    const previews = selected.map((f) => URL.createObjectURL(f));
    setPhotoPreviews(previews);

    // Attempt to read EXIF GPS from the first photo if coordinates aren't locked yet
    try {
      const exifr = await import('exifr');
      const meta = await exifr.default.parse(selected[0], { reviveValues: false });
      if (Number.isFinite(meta?.latitude) && Number.isFinite(meta?.longitude)) {
        setForm((prev) => ({
          ...prev,
          lat: prev.lat || meta.latitude.toFixed(6),
          lng: prev.lng || meta.longitude.toFixed(6)
        }));
        setGpsSource('Photo EXIF GPS detected');
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!(lat >= 4 && lat <= 14.5 && lng >= 2 && lng <= 15)) {
      setSubmitError('Please capture or enter valid Nigerian GPS coordinates (Lat 4 to 14.5, Lng 2 to 15).');
      return;
    }
    if (!form.state) {
      setSubmitError('Please select a State.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFieldReport(
        {
          ...form,
          tracking_link_id: linkInfo?.id || null,
          link_token: linkInfo?.token || token || null,
          lat,
          lng
        },
        photoFiles
      );
      setSubmittedDone(true);
    } catch (err) {
      setSubmitError(err.message || 'Submission failed. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingLink) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-teal-300">
          <Loader2 className="animate-spin" size={18} /> Loading field verification form...
        </div>
      </div>
    );
  }

  if (linkError) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-amber-500/40 rounded-3xl p-7 text-center space-y-3">
          <AlertTriangle size={34} className="text-amber-400 mx-auto" />
          <h1 className="font-black text-lg">Link Unavailable</h1>
          <p className="text-sm text-slate-300">{linkError}</p>
        </div>
      </div>
    );
  }

  if (submittedDone) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-emerald-500/40 rounded-3xl p-8 text-center space-y-4">
          <CheckCircle2 size={46} className="text-emerald-400 mx-auto" />
          <h1 className="font-black text-2xl">Field Report Submitted</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Thank you, <strong>{form.reporter_name}</strong>. Your report and {photoFiles.length} site photo(s) for{' '}
            <strong>{form.project_title}</strong> have been uploaded directly to the NaijaBudget Pro Admin Dashboard for review.
          </p>
          <a
            href={window.location.origin}
            className="inline-block px-5 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-black text-xs"
          >
            Open NaijaBudget Pro
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Header Card */}
        <div className="bg-slate-900 border border-teal-500/30 rounded-3xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-teal-400 font-mono text-[11px] font-bold uppercase tracking-widest">
            <ShieldCheck size={15} /> Civic Field Verification Form
          </div>
          <h1 className="font-black text-xl leading-snug text-white">
            {linkInfo?.project_title || 'Submit Public Project Evidence'}
          </h1>
          {linkInfo && (
            <p className="text-xs text-slate-300">
              {linkInfo.state}{linkInfo.lga ? ` · ${linkInfo.lga} LGA` : ''}{linkInfo.ward ? ` · ${linkInfo.ward} Ward` : ''}
              {Number(linkInfo.approved_budget) > 0 ? ` · Approved: ${formatShortCurrency(Number(linkInfo.approved_budget))}` : ''}
            </p>
          )}
          {linkInfo?.instructions && (
            <div className="mt-2 p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs text-teal-200 leading-relaxed">
              <strong>Instructions:</strong> {linkInfo.instructions}
            </div>
          )}
        </div>

        {/* Submission Form */}
        <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Project Name</label>
            <input
              type="text"
              required
              value={form.project_title}
              onChange={(e) => setForm({ ...form, project_title: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-teal-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">State</label>
              <select
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-2.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
              >
                <option value="">Select State</option>
                {STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">LGA</label>
              <input
                type="text"
                value={form.lga}
                onChange={(e) => setForm({ ...form, lga: e.target.value })}
                placeholder="e.g. Chikun"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Ward</label>
              <input
                type="text"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                placeholder="e.g. Rido"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
              />
            </div>
          </div>

          {/* GPS Capture */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                <MapPin size={14} /> Project Site Coordinates (GPS)
              </span>
              <button
                type="button"
                onClick={useDeviceGps}
                className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-1"
              >
                <Navigation size={12} /> Use My GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                step="any"
                required
                placeholder="Latitude (e.g. 10.4563)"
                value={form.lat}
                onChange={(e) => {
                  setForm({ ...form, lat: e.target.value });
                  setGpsSource('Manual entry');
                }}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white"
              />
              <input
                type="number"
                step="any"
                required
                placeholder="Longitude (e.g. 7.5251)"
                value={form.lng}
                onChange={(e) => {
                  setForm({ ...form, lng: e.target.value });
                  setGpsSource('Manual entry');
                }}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white"
              />
            </div>
            <p className="text-[11px] text-slate-400">{gpsSource}</p>
          </div>

          {/* Site Photos */}
          <div>
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-1.5">
              <Camera size={14} className="text-teal-400" /> Upload Site Photos (up to 6 images)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              required
              onChange={handlePhotos}
              className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-teal-500 file:text-slate-950 file:font-black"
            />
            {photoPreviews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-2.5">
                {photoPreviews.map((src, idx) => (
                  <img key={idx} src={src} alt={`Site preview ${idx + 1}`} className="w-full h-20 object-cover rounded-xl border border-slate-700" />
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Observed Project Status</label>
            <select
              value={form.reported_status}
              onChange={(e) => setForm({ ...form, reported_status: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs font-bold text-white"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Your Name</label>
              <input
                type="text"
                required
                value={form.reporter_name}
                onChange={(e) => setForm({ ...form, reporter_name: e.target.value })}
                placeholder="Full name"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Organization / Community</label>
              <input
                type="text"
                value={form.reporter_org}
                onChange={(e) => setForm({ ...form, reporter_org: e.target.value })}
                placeholder="CSO / Ward Committee"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Phone (optional)</label>
              <input
                type="tel"
                value={form.reporter_phone}
                onChange={(e) => setForm({ ...form, reporter_phone: e.target.value })}
                placeholder="+234..."
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Date &amp; Time Observed (WAT)</label>
              <input
                type="datetime-local"
                required
                value={form.observed_at}
                onChange={(e) => setForm({ ...form, observed_at: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Field Observation Notes</label>
            <textarea
              rows={4}
              required
              value={form.observation_notes}
              onChange={(e) => setForm({ ...form, observation_notes: e.target.value })}
              placeholder="Describe what you saw on site (foundation, roofing, signboard, equipment, quality of work, or community feedback)."
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none focus:border-teal-400"
            />
          </div>

          {submitError && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-xs text-red-200">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg"
          >
            {submitting ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Uploading Photos &amp; Report...
              </>
            ) : (
              <>
                <Send size={16} /> Submit Report Directly to Dashboard
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
