import type {
  AuthUser,
  ClientSummaryMetrics,
  DinasDashboardSummary,
  DocType,
  FiscalYear,
  Jenjang,
  RekapResponse,
  SchoolBudgetDoc,
  SchoolRecord,
  StatusSekolah,
} from '../shared/types.ts';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data?.error === 'string' ? data.error : `Permintaan gagal (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function loginApi(
  username: string,
  password: string,
  fiscalYear?: FiscalYear,
  portal?: 'dinas' | 'sekolah'
): Promise<{ token: string; user: AuthUser }> {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password, fiscalYear, portal }),
  });
}

export async function changePasswordApi(currentPassword: string, newPassword: string): Promise<void> {
  await apiFetch('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// Dinas Server APIs
export async function fetchDinasDashboard(): Promise<DinasDashboardSummary> {
  return apiFetch('/api/dinas/dashboard');
}

export async function fetchDinasRekap(params: {
  module: 'rka' | 'lra';
  subType: 'total' | DocType;
  jenjang: Jenjang;
  status: StatusSekolah;
}): Promise<RekapResponse> {
  const qs = new URLSearchParams({
    module: params.module,
    subType: params.subType,
    jenjang: params.jenjang,
    status: params.status,
  });
  return apiFetch(`/api/dinas/rekap?${qs.toString()}`);
}

export interface DinasSchoolListItem extends SchoolRecord {
  hasPassword: boolean;
  syncedDocs: DocType[];
}

export async function fetchDinasSchools(): Promise<{ schools: DinasSchoolListItem[] }> {
  return apiFetch('/api/dinas/schools');
}

export async function createDinasSchool(payload: {
  name: string;
  jenjang: Jenjang;
  status: StatusSekolah;
  kodeUrut: number;
  username: string;
  password?: string;
  active: boolean;
  npsn?: string;
  kecamatan?: string;
  kepalaSekolah?: string;
  komiteSekolah?: string;
  pengawas?: string;
}): Promise<{ school: DinasSchoolListItem }> {
  return apiFetch('/api/dinas/schools', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateDinasSchool(
  id: string,
  payload: Partial<{
    name: string;
    jenjang: Jenjang;
    status: StatusSekolah;
    kodeUrut: number;
    username: string;
    password: string;
    active: boolean;
    npsn: string;
    kecamatan: string;
    kepalaSekolah: string;
    komiteSekolah: string;
    pengawas: string;
  }>
): Promise<{ school: DinasSchoolListItem }> {
  return apiFetch(`/api/dinas/schools/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteDinasSchool(id: string): Promise<void> {
  await apiFetch(`/api/dinas/schools/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function activateAllSchoolsApi(payload: {
  mode: 'random' | 'custom';
  customPassword?: string;
  resetExisting?: boolean;
}): Promise<{
  ok: boolean;
  activatedCount: number;
  schools: DinasSchoolListItem[];
  generatedCredentials: Array<{ id: string; username: string; password: string }>;
}> {
  return apiFetch('/api/dinas/schools/activate-all', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Sekolah Client APIs
export interface ClientDashboardDocItem {
  docType: DocType;
  draftUpdatedAt: string | null;
  syncedAt: string | null;
  draftSummary: ClientSummaryMetrics;
  syncedSummary: ClientSummaryMetrics;
  hasPendingChanges: boolean;
}

export interface ClientDashboardResponse {
  school: SchoolRecord;
  rkaDraftSummary: ClientSummaryMetrics;
  rkaSyncedSummary: ClientSummaryMetrics;
  lraDraftSummary: ClientSummaryMetrics;
  lraSyncedSummary: ClientSummaryMetrics;
  docs: ClientDashboardDocItem[];
}

export async function fetchClientDashboard(): Promise<ClientDashboardResponse> {
  return apiFetch('/api/client/dashboard');
}

export async function fetchClientBudget(docType: DocType): Promise<{
  school: SchoolRecord;
  docType: DocType;
  doc: SchoolBudgetDoc;
  computedDraft: Record<string, number>;
  computedSynced: Record<string, number>;
}> {
  return apiFetch(`/api/client/budget/${encodeURIComponent(docType)}`);
}

export async function saveClientBudget(
  docType: DocType,
  values: Record<string, number>,
  signatures?: {
    kepalaSekolah?: string;
    komiteSekolah?: string;
    pengawas?: string;
  }
): Promise<{
  school: SchoolRecord;
  docType: DocType;
  doc: SchoolBudgetDoc;
  computedDraft: Record<string, number>;
}> {
  return apiFetch(`/api/client/budget/${encodeURIComponent(docType)}`, {
    method: 'PUT',
    body: JSON.stringify({ values, ...signatures }),
  });
}

export async function syncClientBudget(
  docType: DocType,
  values: Record<string, number>,
  signatures?: {
    kepalaSekolah?: string;
    komiteSekolah?: string;
    pengawas?: string;
  }
): Promise<{
  ok: boolean;
  syncedAt: string;
  school: SchoolRecord;
  docType: DocType;
  doc: SchoolBudgetDoc;
  computedSynced: Record<string, number>;
}> {
  return apiFetch(`/api/client/sync/${encodeURIComponent(docType)}`, {
    method: 'POST',
    body: JSON.stringify({ values, ...signatures }),
  });
}
