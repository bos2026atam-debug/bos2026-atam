import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeAllAccountValues,
  extractSummaryMetrics,
  mergeLeafMaps,
  sanitizeLeafValues,
} from '../src/shared/accounts.ts';
import { SEED_SCHOOLS } from '../src/shared/schools.ts';
import {
  DEFAULT_FISCAL_YEAR,
  FISCAL_YEARS,
  LRA_DOC_TYPES,
  RKA_DOC_TYPES,
  RKA_REKAP_DOC_TYPES,
  type DinasDashboardSummary,
  type DocType,
  type FiscalYear,
  type Jenjang,
  type RekapResponse,
  type RekapSchoolColumn,
  type SchoolBudgetDoc,
  type SchoolRecord,
  type StatusSekolah,
} from '../src/shared/types.ts';

export interface AdminAccount {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  updatedAt: string;
}

export interface StoredSchool extends SchoolRecord {
  passwordHash: string | null;
}

export type SchoolBudgetsMap = Record<DocType, SchoolBudgetDoc>;

export interface DatabaseState {
  version: number;
  admin: AdminAccount;
  schools: StoredSchool[];
  budgets: Record<string, SchoolBudgetsMap>;
  budgetsByYear?: Record<string, Record<string, SchoolBudgetsMap>>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');
const SECRET_FILE = path.join(DATA_DIR, '.session_secret');

// Precomputed scrypt hash for initial admin bootstrap when ADMIN_INITIAL_PASSWORD is not set
const INITIAL_ADMIN_SCRYPT =
  'a1b2c3d4e5f60718293a4b5c6d7e8f90:bb9538121271ebbebb3252b1b70e8580a4f497b924eead851fb7408f23d3821a35943372322e4702e2278724a6facc642683c09e2d0719801a90081ea9592b1c';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function getOrCreateSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    return process.env.SESSION_SECRET;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

export function createEmptyBudgetsMap(): SchoolBudgetsMap {
  const emptyDoc = (): SchoolBudgetDoc => ({
    values: {},
    draftUpdatedAt: null,
    syncedAt: null,
    syncedValues: {},
  });
  return {
    rka_murni: emptyDoc(),
    rka_perubahan: emptyDoc(),
    rka_kinerja: emptyDoc(),
    lra_sem1: emptyDoc(),
    lra_sem2: emptyDoc(),
    lra_kinerja: emptyDoc(),
  };
}

function makeDefaultUsername(jenjang: Jenjang, status: StatusSekolah, kodeUrut: number): string {
  const prefix =
    jenjang === 'SD'
      ? status === 'NEGERI'
        ? 'sdn'
        : 'sds'
      : status === 'NEGERI'
        ? 'smpn'
        : 'smps';
  return `${prefix}_${String(kodeUrut).padStart(3, '0')}`;
}

function createInitialState(): DatabaseState {
  const now = new Date().toISOString();
  const initialAdminUsername = (process.env.ADMIN_INITIAL_USERNAME || 'disdikbud').trim().toLowerCase();
  const initialAdminHash = process.env.ADMIN_INITIAL_PASSWORD
    ? hashPassword(process.env.ADMIN_INITIAL_PASSWORD)
    : INITIAL_ADMIN_SCRYPT;

  const usedUsernames = new Set<string>([initialAdminUsername]);
  const schools: StoredSchool[] = SEED_SCHOOLS.map((seed, idx) => {
    let candidate = makeDefaultUsername(seed.jenjang, seed.status, seed.kodeUrut);
    if (usedUsernames.has(candidate)) {
      candidate = `${candidate}_${idx + 1}`;
    }
    usedUsernames.add(candidate);

    const id = `${seed.jenjang.toLowerCase()}_${seed.status.toLowerCase()}_${seed.kodeUrut}_${idx + 1}`;
    return {
      id,
      kodeUrut: seed.kodeUrut,
      name: seed.name,
      jenjang: seed.jenjang,
      status: seed.status,
      npsn: '',
      kecamatan: '',
      kepalaSekolah: '',
      komiteSekolah: '',
      pengawas: '',
      username: candidate,
      active: false,
      passwordHash: null,
      createdAt: now,
      updatedAt: now,
    };
  });

  const budgets: Record<string, SchoolBudgetsMap> = {};
  for (const s of schools) {
    budgets[s.id] = createEmptyBudgetsMap();
  }

  return {
    version: 1,
    admin: {
      id: 'admin_disdikbud',
      username: initialAdminUsername,
      displayName: 'Dinas Pendidikan dan Kebudayaan',
      passwordHash: initialAdminHash,
      updatedAt: now,
    },
    schools,
    budgets,
  };
}

let cachedState: DatabaseState | null = null;

export function loadDb(): DatabaseState {
  if (cachedState) return cachedState;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialState();
    saveDb(initial);
    cachedState = initial;
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const parsed = JSON.parse(raw) as DatabaseState;
  cachedState = parsed;
  return parsed;
}

export function saveDb(state: DatabaseState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
  cachedState = state;
}

export function toPublicSchool(school: StoredSchool): SchoolRecord {
  const { passwordHash: _ignored, ...rest } = school;
  return rest;
}

export function parseFiscalYear(val: unknown): FiscalYear {
  const num = Number(val);
  if (FISCAL_YEARS.includes(num as FiscalYear)) {
    return num as FiscalYear;
  }
  return DEFAULT_FISCAL_YEAR;
}

export function getYearBudgetsMap(
  db: DatabaseState,
  fiscalYear: FiscalYear
): Record<string, SchoolBudgetsMap> {
  if (!db.budgetsByYear) {
    db.budgetsByYear = {};
  }
  const key = String(fiscalYear);
  if (!db.budgetsByYear[key]) {
    db.budgetsByYear[key] = {};
  }
  return db.budgetsByYear[key];
}

export function getOrCreateSchoolBudgets(
  db: DatabaseState,
  fiscalYear: FiscalYear,
  schoolId: string
): SchoolBudgetsMap {
  const yearMap = getYearBudgetsMap(db, fiscalYear);
  if (!yearMap[schoolId]) {
    yearMap[schoolId] = createEmptyBudgetsMap();
  }
  return yearMap[schoolId];
}

export function getSchoolDocValues(
  db: DatabaseState,
  schoolId: string,
  docType: DocType,
  mode: 'draft' | 'synced',
  fiscalYear: FiscalYear = DEFAULT_FISCAL_YEAR
): Record<string, number> {
  const yearMap = getYearBudgetsMap(db, fiscalYear);
  const schoolBudgets = yearMap[schoolId];
  if (!schoolBudgets) return {};
  const doc = schoolBudgets[docType];
  if (!doc) return {};
  return mode === 'synced' ? doc.syncedValues : doc.values;
}

export function buildRekap(
  db: DatabaseState,
  module: 'rka' | 'lra',
  subType: 'total' | DocType,
  jenjang: Jenjang,
  status: StatusSekolah,
  fiscalYear: FiscalYear = DEFAULT_FISCAL_YEAR
): RekapResponse {
  const yearMap = getYearBudgetsMap(db, fiscalYear);
  const filteredSchools = db.schools
    .filter((s) => s.jenjang === jenjang && s.status === status)
    .sort((a, b) => a.kodeUrut - b.kodeUrut || a.name.localeCompare(b.name));

  const docTypesToAggregate: DocType[] =
    subType === 'total'
      ? module === 'rka'
        ? RKA_REKAP_DOC_TYPES
        : LRA_DOC_TYPES
      : [subType];

  const schoolColumns: RekapSchoolColumn[] = [];
  const allSchoolLeafMaps: Array<Record<string, number>> = [];
  let syncedCount = 0;

  for (const s of filteredSchools) {
    const budgets = yearMap[s.id] ?? createEmptyBudgetsMap();
    const leafMaps: Array<Record<string, number>> = [];
    let latestSync: string | null = null;
    let hasSynced = false;

    for (const dt of docTypesToAggregate) {
      const doc = budgets[dt];
      if (doc?.syncedAt) {
        hasSynced = true;
        if (!latestSync || doc.syncedAt > latestSync) {
          latestSync = doc.syncedAt;
        }
        leafMaps.push(doc.syncedValues);
      }
    }

    if (hasSynced) syncedCount++;

    const combinedLeaf = mergeLeafMaps(leafMaps);
    allSchoolLeafMaps.push(combinedLeaf);
    const computedValues = computeAllAccountValues(combinedLeaf);
    const summary = extractSummaryMetrics(computedValues);

    schoolColumns.push({
      id: s.id,
      kodeUrut: s.kodeUrut,
      name: s.name,
      jenjang: s.jenjang,
      status: s.status,
      synced: hasSynced,
      syncedAt: latestSync,
      computedValues,
      summary,
    });
  }

  const grandLeaf = mergeLeafMaps(allSchoolLeafMaps);
  const grandTotal = computeAllAccountValues(grandLeaf);
  const grandSummary = extractSummaryMetrics(grandTotal);

  return {
    fiscalYear,
    module,
    subType,
    jenjang,
    status,
    schools: schoolColumns,
    grandTotal,
    grandSummary,
    syncedCount,
    totalSchoolsCount: filteredSchools.length,
  };
}

export function buildDinasDashboardSummary(
  db: DatabaseState,
  fiscalYear: FiscalYear = DEFAULT_FISCAL_YEAR
): DinasDashboardSummary {
  const yearMap = getYearBudgetsMap(db, fiscalYear);
  const countsByGroup = {
    sdNegeri: db.schools.filter((s) => s.jenjang === 'SD' && s.status === 'NEGERI').length,
    sdSwasta: db.schools.filter((s) => s.jenjang === 'SD' && s.status === 'SWASTA').length,
    smpNegeri: db.schools.filter((s) => s.jenjang === 'SMP' && s.status === 'NEGERI').length,
    smpSwasta: db.schools.filter((s) => s.jenjang === 'SMP' && s.status === 'SWASTA').length,
  };

  const allDocTypes: DocType[] = [...RKA_DOC_TYPES, ...LRA_DOC_TYPES];
  const syncedByDoc = {
    rka_murni: 0,
    rka_perubahan: 0,
    rka_kinerja: 0,
    lra_sem1: 0,
    lra_sem2: 0,
    lra_kinerja: 0,
  } satisfies Record<DocType, number>;

  const rkaLeafMaps: Array<Record<string, number>> = [];
  const lraLeafMaps: Array<Record<string, number>> = [];
  const syncEvents: DinasDashboardSummary['recentSyncs'] = [];

  for (const s of db.schools) {
    const budgets = yearMap[s.id];
    if (!budgets) continue;

    for (const dt of allDocTypes) {
      const doc = budgets[dt];
      if (doc?.syncedAt) {
        syncedByDoc[dt] += 1;
        if (RKA_REKAP_DOC_TYPES.includes(dt)) {
          rkaLeafMaps.push(doc.syncedValues);
        } else if (LRA_DOC_TYPES.includes(dt)) {
          lraLeafMaps.push(doc.syncedValues);
        }
        const computed = computeAllAccountValues(doc.syncedValues);
        syncEvents.push({
          schoolId: s.id,
          schoolName: s.name,
          jenjang: s.jenjang,
          status: s.status,
          docType: dt,
          syncedAt: doc.syncedAt,
          totalBelanja: computed['5'] ?? 0,
        });
      }
    }
  }

  syncEvents.sort((a, b) => b.syncedAt.localeCompare(a.syncedAt));

  return {
    fiscalYear,
    totalSchools: db.schools.length,
    countsByGroup,
    syncedByDoc,
    rkaSummary: extractSummaryMetrics(computeAllAccountValues(mergeLeafMaps(rkaLeafMaps))),
    lraSummary: extractSummaryMetrics(computeAllAccountValues(mergeLeafMaps(lraLeafMaps))),
    recentSyncs: syncEvents.slice(0, 12),
  };
}

export function sanitizeSignatureFields(body: Record<string, unknown>) {
  const cleanStr = (val: unknown, maxLen = 120) =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : undefined;
  return {
    kepalaSekolah: cleanStr(body.kepalaSekolah),
    komiteSekolah: cleanStr(body.komiteSekolah),
    pengawas: cleanStr(body.pengawas),
  };
}

export function sanitizeBudgetPayload(values: unknown): Record<string, number> {
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    return {};
  }
  return sanitizeLeafValues(values as Record<string, unknown>);
}
