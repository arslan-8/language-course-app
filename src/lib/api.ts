// src/lib/api.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { VITE_API_BASE } from './env';

let token: string | null = null;

// --- persist token in localStorage so refreshes keep you logged in ---
const LS_KEY = 'lc_token';
const saved = typeof window !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
if (saved) token = saved;

export function setToken(t: string | null) {
  token = t;
  if (typeof window !== 'undefined') {
    if (t) localStorage.setItem(LS_KEY, t);
    else localStorage.removeItem(LS_KEY);
  }
}
export function getToken() { return token; }
export function isAuthed() { return Boolean(token); }

// Allow runtime override if needed
let API_BASE = (VITE_API_BASE || '').replace(/\/$/, '');
export function setApiBase(url: string) { API_BASE = String(url || '').replace(/\/$/, ''); }
export function getApiBase() { return API_BASE; }

const VITE_API_TIMEOUT = Number((import.meta as any).env.VITE_API_TIMEOUT || 15000);

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = VITE_API_TIMEOUT) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

async function request(path: string, init: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as any || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetchWithTimeout(`${API_BASE}${path}`, { ...init, headers });
  let data: any = null;
  const text = await res.text();
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = (data && (data.error || data.message)) || `HTTP ${res.status}`;
    throw Object.assign(new Error(msg), { status: res.status, details: (data && data.details) || data });
  }
  return data;
}

// -----------------------------------------------------------------------------
// Health / bootstrap
// -----------------------------------------------------------------------------
export async function apiHealth() {
  const res = await fetchWithTimeout(`${API_BASE}/api/health`, { method: 'GET' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  try { return await res.json(); } catch { return {}; }
}

export async function waitForBackend(opts: { tries?: number; delayMs?: number } = {}) {
  const { tries = 20, delayMs = 1000 } = opts;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await apiHealth();
      if (r?.ok) return true;
    } catch {}
    await new Promise(r => setTimeout(r, delayMs));
  }
  return false;
}

// -----------------------------------------------------------------------------
// Auth
// -----------------------------------------------------------------------------
export async function apiLogin(email: string, password: string) {
  const res = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  if (res?.token) setToken(res.token);
  return res;
}

export function logout() {
  setToken(null);
}

// -----------------------------------------------------------------------------
// Students
// -----------------------------------------------------------------------------
export async function apiListStudents(skip = 0, take = 20) {
  return request(`/api/students?skip=${skip}&take=${take}`);
}
export async function apiFindStudent(q: { Nachname: string; Vorname: string; Geburtsdatum: string; }) {
  const p = new URLSearchParams(q as any).toString();
  return request(`/api/students/find?${p}`);
}
export async function apiUpsertStudent(payload: any) {
  return request('/api/students', { method: 'POST', body: JSON.stringify(payload) });
}
export async function apiDeleteStudent(id: number) {
  return request(`/api/students/${id}`, { method: 'DELETE' });
}
export async function apiGetStudent(id: number) {
  return request(`/api/students/${id}`);
}

// -----------------------------------------------------------------------------
// Options (public + admin)
// -----------------------------------------------------------------------------
export async function apiGetOptions(group: string) {
  return request(`/api/options/${encodeURIComponent(group)}`);
}
export async function apiProposeOption(group: string, value: string) {
  return request(`/api/options/${encodeURIComponent(group)}/propose`, { method: 'POST', body: JSON.stringify({ value }) });
}

// Correct admin option endpoints (per backend spec)
export async function apiAdminListPendingOptions() {
  return request('/api/options/admin/pending/all');
}
export async function apiAdminApproveOption(id: number) {
  return request(`/api/options/admin/approve/${id}`, { method: 'POST' });
}
export async function apiAdminDeleteOption(id: number) {
  return request(`/api/options/admin/${id}`, { method: 'DELETE' });
}

// Backward-compat aliases (if older components import these names)
export const apiAdminPendingOptions = apiAdminListPendingOptions;
export const apiAdminDeleteOptionOld = apiAdminDeleteOption;

// -----------------------------------------------------------------------------
// Dynamic Form Fields
// -----------------------------------------------------------------------------
export async function apiAdminFields() { return request('/api/admin/fields'); }

export async function apiAdminUpsertField(field: any) {
  return request('/api/admin/fields', { method: 'POST', body: JSON.stringify(field) });
}
export async function apiAdminDeleteField(key: string) {
  return request(`/api/admin/fields/${encodeURIComponent(key)}`, { method: 'DELETE' });
}

/**
 * Public active fields (preferred). Falls back to admin endpoint if user is logged in.
 * Finally returns a minimal local set so UI keeps working.
 */
export async function apiPublicFields() {
  try {
    const fields = await request('/api/fields');
    if (Array.isArray(fields)) return fields.filter((f: any) => f.active);
  } catch {}
  try {
    if (isAuthed()) {
      const fields = await apiAdminFields();
      if (Array.isArray(fields)) return fields.filter((f: any) => f.active);
    }
  } catch {}
  // Minimal fallback set (keeps UI functional)
  return [
    { key: 'Nachname', label: 'Nachname', type: 'text', required: true, order: 1, active: true },
    { key: 'Vorname', label: 'Vorname', type: 'text', required: true, order: 2, active: true },
    { key: 'Geburtsdatum', label: 'Geburtsdatum', type: 'date', required: true, order: 3, active: true },
    { key: 'Kontakt', label: 'Kontakt', type: 'select', required: false, order: 4, optionGroup: 'Kontakt', active: true },
    { key: 'Adresse', label: 'Adresse', type: 'text', required: false, order: 5, active: true },
    { key: 'Land', label: 'Land', type: 'select', required: true, order: 6, optionGroup: 'Land', active: true },
    { key: 'Etikett', label: 'Etikett', type: 'text', required: false, order: 7, active: true },
    { key: 'Email', label: 'E-Mail', type: 'text', required: false, order: 8, active: true },
    { key: 'Telefon', label: 'Telefon', type: 'tel', required: false, order: 9, active: true },
    { key: 'WhatsApp', label: 'WhatsApp', type: 'tel', required: false, order: 10, active: true },
    { key: 'VorherigerKurs', label: 'Vorheriger Kurs', type: 'select', required: false, order: 11, optionGroup: 'VorherigerKurs', active: true },
    { key: 'Kurs', label: 'Kurs', type: 'select', required: true, order: 12, optionGroup: 'Kurs', active: true },
    { key: 'FotoFehlt', label: 'Foto fehlt', type: 'checkbox', required: false, order: 13, active: true },
    { key: 'ErlaubnisDatum', label: 'Einwilligungsdatum', type: 'date', required: true, order: 14, active: true },
    { key: 'Bilderlaubnis', label: 'Bilderlaubnis', type: 'checkbox', required: true, order: 15, active: true },
    { key: 'DatenschutzErlaubnis', label: 'Datenschutzerlaubnis', type: 'checkbox', required: true, order: 16, active: true },
  ];
}

// Convenience alias used by components expecting this name
export const apiListActiveFields = apiPublicFields;