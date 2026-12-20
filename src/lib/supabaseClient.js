const SUPABASE_URL = (import.meta.env?.VITE_SUPABASE_URL || 'https://vkagazrkpqtswsocnivc.supabase.co').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_4WjzEnqiFTiYc3EDHMWUYA_abocpcQ3';
const SESSION_KEY = 'naijabudget_supabase_session_v1';

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.access_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function saveSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}

function authHeaders(accessToken, extra = {}) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${accessToken || SUPABASE_ANON_KEY}`,
    ...extra
  };
}

export async function signInAdmin(email, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email: email.trim(), password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error_description || data.msg || 'Invalid email or password.');
  }
  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in || 3600) * 1000,
    user: data.user
  };
  saveSession(session);
  return session;
}

export async function refreshSessionIfNeeded() {
  const session = getStoredSession();
  if (!session) return null;
  if (session.expires_at && session.expires_at > Date.now() + 60_000) return session;
  if (!session.refresh_token) return null;

  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ refresh_token: session.refresh_token })
  });
  if (!res.ok) {
    clearStoredSession();
    return null;
  }
  const data = await res.json();
  const next = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in || 3600) * 1000,
    user: data.user
  };
  saveSession(next);
  return next;
}

export async function signOutAdmin() {
  const session = getStoredSession();
  if (session?.access_token) {
    fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: authHeaders(session.access_token)
    }).catch(() => {});
  }
  clearStoredSession();
}

export async function checkIsAdmin(session) {
  if (!session?.access_token || !session?.user?.id) return false;
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(session.user.id)}&select=user_id,email,role`,
    { headers: authHeaders(session.access_token) }
  );
  if (!res.ok) return false;
  const rows = await res.json().catch(() => []);
  return Array.isArray(rows) && rows.length > 0;
}

export function getPublicFileUrl(bucket, filePath) {
  const encoded = String(filePath || '')
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${encoded}`;
}

export async function uploadStorageFile(bucket, filePath, file, accessToken) {
  const encoded = filePath
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/${encoded}`, {
    method: 'POST',
    headers: authHeaders(accessToken, {
      'Content-Type': file.type || 'application/octet-stream',
      'x-upsert': 'true'
    }),
    body: file
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Upload failed (${res.status}): ${errText || 'Check storage permissions.'}`);
  }
  return getPublicFileUrl(bucket, filePath);
}

export async function deleteStorageFile(bucket, filePath, accessToken) {
  const encoded = filePath
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  await fetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/${encoded}`, {
    method: 'DELETE',
    headers: authHeaders(accessToken)
  }).catch(() => {});
}

// ---------- Policy & Government Documents ----------
export async function listPolicyDocuments(accessToken) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/policy_documents?select=*&order=created_at.desc`,
    { headers: authHeaders(accessToken) }
  );
  if (!res.ok) throw new Error('Could not load policy documents.');
  return res.json();
}

export async function createPolicyDocument(meta, file, session) {
  const safeName = (file.name || 'document.pdf').replace(/[^a-zA-Z0-9._-]+/g, '_');
  const filePath = `${meta.state || 'general'}/${meta.fiscal_year || 'all'}/${Date.now()}_${safeName}`;
  await uploadStorageFile('policy-documents', filePath, file, session.access_token);

  const payload = {
    title: meta.title.trim(),
    doc_type: meta.doc_type,
    state: meta.state,
    fiscal_year: meta.fiscal_year,
    sector: meta.sector || 'All Sectors',
    summary: meta.summary?.trim() || '',
    policy_linkage_tags: meta.policy_linkage_tags || [],
    file_path: filePath,
    file_name: file.name,
    file_size: file.size || 0,
    mime_type: file.type || 'application/pdf',
    is_public: meta.is_public !== false,
    uploaded_by: session.user?.id || null
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/policy_documents`, {
    method: 'POST',
    headers: authHeaders(session.access_token, {
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    }),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    await deleteStorageFile('policy-documents', filePath, session.access_token);
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Could not save document metadata.');
  }
  const rows = await res.json();
  return rows[0];
}

export async function deletePolicyDocument(doc, accessToken) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/policy_documents?id=eq.${encodeURIComponent(doc.id)}`,
    {
      method: 'DELETE',
      headers: authHeaders(accessToken)
    }
  );
  if (!res.ok) throw new Error('Could not delete document record.');
  if (doc.file_path) {
    await deleteStorageFile('policy-documents', doc.file_path, accessToken);
  }
}

// ---------- Shareable Custom Tracking Links ----------
export function generateLinkToken() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join('');
}

export async function listTrackingLinks(accessToken) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/tracking_links?select=*&order=created_at.desc`,
    { headers: authHeaders(accessToken) }
  );
  if (!res.ok) throw new Error('Could not load tracking links.');
  return res.json();
}

export async function getTrackingLinkByToken(token) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/tracking_links?token=eq.${encodeURIComponent(token)}&select=*&limit=1`,
    { headers: authHeaders(null) }
  );
  if (!res.ok) throw new Error('Could not verify tracking link.');
  const rows = await res.json();
  return rows[0] || null;
}

export async function createTrackingLink(draft, session) {
  const token = generateLinkToken();
  const payload = {
    token,
    project_title: draft.project_title.trim(),
    sector: draft.sector || 'Education',
    state: draft.state,
    lga: draft.lga?.trim() || '',
    ward: draft.ward?.trim() || '',
    approved_budget: Number(draft.approved_budget || 0),
    expected_lat: draft.expected_lat !== '' && draft.expected_lat != null ? Number(draft.expected_lat) : null,
    expected_lng: draft.expected_lng !== '' && draft.expected_lng != null ? Number(draft.expected_lng) : null,
    instructions: draft.instructions?.trim() || '',
    linked_document_id: draft.linked_document_id || null,
    is_active: true,
    created_by: session.user?.id || null,
    expires_at: draft.expires_at ? new Date(draft.expires_at).toISOString() : null
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/tracking_links`, {
    method: 'POST',
    headers: authHeaders(session.access_token, {
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    }),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Could not create tracking link.');
  }
  const rows = await res.json();
  return rows[0];
}

export async function toggleTrackingLinkActive(id, isActive, accessToken) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/tracking_links?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: authHeaders(accessToken, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }),
      body: JSON.stringify({ is_active: isActive })
    }
  );
  if (!res.ok) throw new Error('Could not update tracking link status.');
  const rows = await res.json();
  return rows[0];
}

export async function deleteTrackingLink(id, accessToken) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/tracking_links?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: authHeaders(accessToken)
    }
  );
  if (!res.ok) throw new Error('Could not delete tracking link.');
}

// ---------- Direct Cloud Field Submissions ----------
export async function submitFieldReport(payload, photoFiles = []) {
  const uploadedPhotos = [];
  for (const file of photoFiles) {
    const safeName = (file.name || 'photo.jpg').replace(/[^a-zA-Z0-9._-]+/g, '_');
    const folder = payload.link_token || 'general';
    const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${safeName}`;
    const url = await uploadStorageFile('field-evidence', filePath, file, null);
    uploadedPhotos.push({ url, name: file.name, path: filePath, type: file.type });
  }

  const row = {
    tracking_link_id: payload.tracking_link_id || null,
    link_token: payload.link_token || null,
    project_title: payload.project_title.trim(),
    state: payload.state,
    lga: payload.lga?.trim() || '',
    ward: payload.ward?.trim() || '',
    sector: payload.sector || 'Other',
    lat: Number(payload.lat),
    lng: Number(payload.lng),
    gps_accuracy_m: payload.gps_accuracy_m != null && payload.gps_accuracy_m !== '' ? Number(payload.gps_accuracy_m) : null,
    reported_status: payload.reported_status || 'ongoing',
    reporter_name: payload.reporter_name.trim(),
    reporter_org: payload.reporter_org?.trim() || '',
    reporter_phone: payload.reporter_phone?.trim() || '',
    observed_at: payload.observed_at ? new Date(payload.observed_at).toISOString() : new Date().toISOString(),
    observation_notes: payload.observation_notes.trim(),
    photo_urls: uploadedPhotos,
    review_status: 'pending'
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/field_submissions`, {
    method: 'POST',
    headers: authHeaders(null, {
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    }),
    body: JSON.stringify(row)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Could not submit field report.');
  }
  return { uploadedPhotosCount: uploadedPhotos.length };
}

export async function listFieldSubmissions(accessToken) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/field_submissions?select=*&order=created_at.desc`,
    { headers: authHeaders(accessToken) }
  );
  if (!res.ok) throw new Error('Could not load field submissions.');
  return res.json();
}

export async function listVerifiedFieldSubmissions() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/field_submissions?review_status=eq.verified&select=*&order=created_at.desc`,
    { headers: authHeaders(null) }
  );
  if (!res.ok) return [];
  return res.json();
}

export async function updateSubmissionReview(id, reviewStatus, reviewerNotes, accessToken) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/field_submissions?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: authHeaders(accessToken, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }),
      body: JSON.stringify({ review_status: reviewStatus, reviewer_notes: reviewerNotes || '' })
    }
  );
  if (!res.ok) throw new Error('Could not update review status.');
  const rows = await res.json();
  return rows[0];
}
