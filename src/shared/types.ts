export type UserRole = 'dinas' | 'sekolah';

export const FISCAL_YEARS = [2027, 2028, 2029] as const;
export type FiscalYear = (typeof FISCAL_YEARS)[number];
export const DEFAULT_FISCAL_YEAR: FiscalYear = 2027;

export type Jenjang = 'SD' | 'SMP';
export type StatusSekolah = 'NEGERI' | 'SWASTA';

export type DocType =
  | 'rka_murni'
  | 'rka_perubahan'
  | 'rka_kinerja'
  | 'lra_sem1'
  | 'lra_sem2'
  | 'lra_kinerja';

export const RKA_DOC_TYPES: DocType[] = ['rka_murni', 'rka_perubahan', 'rka_kinerja'];
export const RKA_REKAP_DOC_TYPES: DocType[] = ['rka_murni', 'rka_kinerja'];
export const LRA_DOC_TYPES: DocType[] = ['lra_sem1', 'lra_sem2', 'lra_kinerja'];

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  rka_murni: 'RKA Murni',
  rka_perubahan: 'RKA Perubahan',
  rka_kinerja: 'RKA Kinerja',
  lra_sem1: 'LRA Semester 1',
  lra_sem2: 'LRA Semester 2',
  lra_kinerja: 'LRA Kinerja',
};

export interface SchoolRecord {
  id: string;
  kodeUrut: number;
  name: string;
  jenjang: Jenjang;
  status: StatusSekolah;
  npsn?: string;
  kecamatan?: string;
  kepalaSekolah?: string;
  komiteSekolah?: string;
  pengawas?: string;
  username: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolBudgetDoc {
  values: Record<string, number>;
  draftUpdatedAt: string | null;
  syncedAt: string | null;
  syncedValues: Record<string, number>;
}

export interface AuthUser {
  id: string;
  username: string;
  role: UserRole;
  displayName: string;
  fiscalYear: FiscalYear;
  schoolId?: string;
  school?: SchoolRecord;
}

export interface ClientSummaryMetrics {
  dakNonFisik: number;
  barangJasa: number;
  modalPeralatanMesin: number;
  modalAsetLainnya: number;
  modalJalanIrigasi: number;
  totalPenerimaan: number;
  totalBelanja: number;
  surplusDefisit: number;
}

export interface RekapSchoolColumn {
  id: string;
  kodeUrut: number;
  name: string;
  jenjang: Jenjang;
  status: StatusSekolah;
  synced: boolean;
  syncedAt: string | null;
  computedValues: Record<string, number>;
  summary: ClientSummaryMetrics;
}

export interface RekapResponse {
  fiscalYear?: FiscalYear;
  module: 'rka' | 'lra';
  subType: 'total' | DocType;
  jenjang: Jenjang;
  status: StatusSekolah;
  schools: RekapSchoolColumn[];
  grandTotal: Record<string, number>;
  grandSummary: ClientSummaryMetrics;
  syncedCount: number;
  totalSchoolsCount: number;
}

export interface DinasDashboardSummary {
  fiscalYear?: FiscalYear;
  totalSchools: number;
  countsByGroup: {
    sdNegeri: number;
    sdSwasta: number;
    smpNegeri: number;
    smpSwasta: number;
  };
  syncedByDoc: Record<DocType, number>;
  rkaSummary: ClientSummaryMetrics;
  lraSummary: ClientSummaryMetrics;
  recentSyncs: Array<{
    schoolId: string;
    schoolName: string;
    jenjang: Jenjang;
    status: StatusSekolah;
    docType: DocType;
    syncedAt: string;
    totalBelanja: number;
  }>;
}
