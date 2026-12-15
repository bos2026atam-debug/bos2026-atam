import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Edit3,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { formatRupiah } from '../shared/accounts.ts';
import {
  DOC_TYPE_LABELS,
  type AuthUser,
  type DinasDashboardSummary,
  type DocType,
  type Jenjang,
  type StatusSekolah,
} from '../shared/types.ts';
import {
  activateAllSchoolsApi,
  changePasswordApi,
  createDinasSchool,
  deleteDinasSchool,
  fetchDinasDashboard,
  fetchDinasSchools,
  updateDinasSchool,
  type DinasSchoolListItem,
} from '../utils/api.ts';
import { downloadSchoolLoginsWorkbook } from '../utils/excel.ts';
import { RekapMatrixTable } from './RekapMatrixTable.tsx';

type DinasRoute =
  | 'dashboard'
  | 'rka_total'
  | 'rka_murni'
  | 'rka_perubahan'
  | 'rka_kinerja'
  | 'lra_total'
  | 'lra_sem1'
  | 'lra_sem2'
  | 'lra_kinerja'
  | 'schools';

interface DinasPortalProps {
  user: AuthUser;
  onLogout: () => void;
}

export const DinasPortal: React.FC<DinasPortalProps> = ({ user, onLogout }) => {
  const [route, setRoute] = useState<DinasRoute>('dashboard');
  const [rkaOpen, setRkaOpen] = useState(true);
  const [lraOpen, setLraOpen] = useState(true);

  const [dashData, setDashData] = useState<DinasDashboardSummary | null>(null);
  const [dashLoading, setDashLoading] = useState(false);

  const [schools, setSchools] = useState<DinasSchoolListItem[]>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  const [schoolQuery, setSchoolQuery] = useState('');
  const [filterJenjang, setFilterJenjang] = useState<'ALL' | Jenjang>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | StatusSekolah>('ALL');
  const [filterActive, setFilterActive] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // School modal (create / edit client login)
  const [editingSchool, setEditingSchool] = useState<DinasSchoolListItem | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [formName, setFormName] = useState('');
  const [formJenjang, setFormJenjang] = useState<Jenjang>('SD');
  const [formStatus, setFormStatus] = useState<StatusSekolah>('NEGERI');
  const [formKodeUrut, setFormKodeUrut] = useState(1);
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [formKepsek, setFormKepsek] = useState('');
  const [formKomite, setFormKomite] = useState('');
  const [formPengawas, setFormPengawas] = useState('');
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Admin password modal
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  // Bulk activation & Excel export state (plaintext credentials live in memory only)
  const [sessionPasswords, setSessionPasswords] = useState<Record<string, string>>({});
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkMode, setBulkMode] = useState<'random' | 'custom'>('random');
  const [bulkCustomPw, setBulkCustomPw] = useState('');
  const [bulkResetExisting, setBulkResetExisting] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkSuccessMsg, setBulkSuccessMsg] = useState<string | null>(null);

  const loadDashboard = async () => {
    setDashLoading(true);
    try {
      const res = await fetchDinasDashboard();
      setDashData(res);
    } finally {
      setDashLoading(false);
    }
  };

  const loadSchools = async () => {
    setSchoolsLoading(true);
    try {
      const res = await fetchDinasSchools();
      setSchools(res.schools);
    } finally {
      setSchoolsLoading(false);
    }
  };

  useEffect(() => {
    if (route === 'dashboard') {
      void loadDashboard();
    } else if (route === 'schools') {
      void loadSchools();
    }
  }, [route]);

  const filteredSchools = useMemo(() => {
    const q = schoolQuery.trim().toLowerCase();
    return schools.filter((s) => {
      if (filterJenjang !== 'ALL' && s.jenjang !== filterJenjang) return false;
      if (filterStatus !== 'ALL' && s.status !== filterStatus) return false;
      if (filterActive === 'ACTIVE' && !s.active) return false;
      if (filterActive === 'INACTIVE' && s.active) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.username.toLowerCase().includes(q) &&
        !String(s.kodeUrut).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [schools, schoolQuery, filterJenjang, filterStatus, filterActive]);

  const openEditModal = (s: DinasSchoolListItem) => {
    setCreatingNew(false);
    setEditingSchool(s);
    setFormName(s.name);
    setFormJenjang(s.jenjang);
    setFormStatus(s.status);
    setFormKodeUrut(s.kodeUrut);
    setFormUsername(s.username);
    setFormPassword('');
    setFormActive(s.hasPassword ? s.active : true);
    setFormKepsek(s.kepalaSekolah || '');
    setFormKomite(s.komiteSekolah || '');
    setFormPengawas(s.pengawas || '');
    setModalError(null);
  };

  const openCreateModal = () => {
    setEditingSchool(null);
    setCreatingNew(true);
    setFormName('');
    setFormJenjang('SD');
    setFormStatus('NEGERI');
    setFormKodeUrut(schools.length + 1);
    setFormUsername('');
    setFormPassword('');
    setFormActive(true);
    setFormKepsek('');
    setFormKomite('');
    setFormPengawas('');
    setModalError(null);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setModalSaving(true);
    try {
      if (creatingNew) {
        const res = await createDinasSchool({
          name: formName,
          jenjang: formJenjang,
          status: formStatus,
          kodeUrut: formKodeUrut,
          username: formUsername,
          password: formPassword,
          active: formActive,
          kepalaSekolah: formKepsek,
          komiteSekolah: formKomite,
          pengawas: formPengawas,
        });
        setSchools((prev) => [...prev, res.school]);
        if (formPassword) {
          setSessionPasswords((prev) => ({ ...prev, [res.school.id]: formPassword }));
        }
        setCreatingNew(false);
      } else if (editingSchool) {
        const res = await updateDinasSchool(editingSchool.id, {
          name: formName,
          jenjang: formJenjang,
          status: formStatus,
          kodeUrut: formKodeUrut,
          username: formUsername,
          ...(formPassword ? { password: formPassword } : {}),
          active: formActive,
          kepalaSekolah: formKepsek,
          komiteSekolah: formKomite,
          pengawas: formPengawas,
        });
        setSchools((prev) => prev.map((item) => (item.id === res.school.id ? res.school : item)));
        if (formPassword) {
          setSessionPasswords((prev) => ({ ...prev, [res.school.id]: formPassword }));
        }
        setEditingSchool(null);
      }
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal menyimpan akun sekolah.');
    } finally {
      setModalSaving(false);
    }
  };

  const handleBulkActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkError(null);
    if (bulkMode === 'custom' && bulkCustomPw.trim().length < 4) {
      setBulkError('Password awal minimal 4 karakter.');
      return;
    }
    setBulkLoading(true);
    try {
      const res = await activateAllSchoolsApi({
        mode: bulkMode,
        ...(bulkMode === 'custom' ? { customPassword: bulkCustomPw.trim() } : {}),
        resetExisting: bulkResetExisting,
      });
      const nextPwMap: Record<string, string> = { ...sessionPasswords };
      for (const cred of res.generatedCredentials) {
        nextPwMap[cred.id] = cred.password;
      }
      setSessionPasswords(nextPwMap);
      setSchools(res.schools);
      downloadSchoolLoginsWorkbook(res.schools, nextPwMap);
      setBulkModalOpen(false);
      setBulkCustomPw('');
      setBulkSuccessMsg(
        res.activatedCount > 0
          ? `${res.activatedCount} login sekolah berhasil diaktifkan dan daftar login Excel telah diunduh.`
          : 'Seluruh login sekolah sudah aktif. Daftar login Excel telah diunduh.'
      );
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Gagal mengaktifkan semua login sekolah.');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleDeleteSchool = async (s: DinasSchoolListItem) => {
    try {
      await deleteDinasSchool(s.id);
      setSchools((prev) => prev.filter((item) => item.id !== s.id));
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal menghapus sekolah.');
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwSaving(true);
    try {
      await changePasswordApi(currPw, newPw);
      setPwMsg({ type: 'ok', text: 'Password Dinas berhasil diperbarui.' });
      setCurrPw('');
      setNewPw('');
    } catch (err) {
      setPwMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengubah password.',
      });
    } finally {
      setPwSaving(false);
    }
  };

  const breadcrumbLabel = useMemo(() => {
    switch (route) {
      case 'dashboard':
        return 'Dinas Server / Dashboard';
      case 'rka_total':
        return 'Dinas Server / RKA / Rekap Keseluruhan (RKA Murni + RKA Kinerja)';
      case 'rka_murni':
        return 'Dinas Server / RKA / RKA Murni';
      case 'rka_perubahan':
        return 'Dinas Server / RKA / RKA Perubahan';
      case 'rka_kinerja':
        return 'Dinas Server / RKA / RKA Kinerja';
      case 'lra_total':
        return 'Dinas Server / LRA / Rekap Keseluruhan (Sem 1 + Sem 2 + Kinerja)';
      case 'lra_sem1':
        return 'Dinas Server / LRA / LRA Semester 1';
      case 'lra_sem2':
        return 'Dinas Server / LRA / LRA Semester 2';
      case 'lra_kinerja':
        return 'Dinas Server / LRA / LRA Kinerja';
      case 'schools':
        return 'Dinas Server / Pengaturan Login Sekolah (Client)';
    }
  }, [route]);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar (260px) */}
      <aside className="w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col border-r border-slate-800">
        <div className="h-16 px-4 flex items-center gap-3 border-b border-slate-800">
          <div className="h-9 w-9 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-sky-300">
              Aplikasi Server
            </p>
            <h1 className="text-sm font-semibold text-white truncate">Disdikbud SD/SMP</h1>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto text-sm">
          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
              route === 'dashboard'
                ? 'bg-sky-600 text-white font-medium'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Dashboard</span>
          </button>

          {/* Menu RKA + Sub-Menus */}
          <div className="pt-1">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => setRoute('rka_total')}
                className={`flex-1 flex items-center gap-2.5 px-3 py-2 rounded-l-lg text-left transition-colors cursor-pointer ${
                  route === 'rka_total'
                    ? 'bg-sky-600 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>RKA (Rekap Total)</span>
              </button>
              <button
                type="button"
                onClick={() => setRkaOpen((o) => !o)}
                className="p-2 rounded-r-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Toggle Sub Menu RKA"
              >
                {rkaOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
            {rkaOpen && (
              <div className="mt-1 ml-4 pl-3 border-l border-slate-700 space-y-1">
                {(
                  [
                    { key: 'rka_murni', label: 'RKA Murni' },
                    { key: 'rka_perubahan', label: 'RKA Perubahan' },
                    { key: 'rka_kinerja', label: 'RKA Kinerja' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.key}
                    type="button"
                    onClick={() => setRoute(sub.key)}
                    className={`w-full px-3 py-1.5 rounded-md text-left text-xs transition-colors cursor-pointer ${
                      route === sub.key
                        ? 'bg-slate-800 text-sky-300 font-medium'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Menu LRA + Sub-Menus */}
          <div className="pt-1">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => setRoute('lra_total')}
                className={`flex-1 flex items-center gap-2.5 px-3 py-2 rounded-l-lg text-left transition-colors cursor-pointer ${
                  route === 'lra_total'
                    ? 'bg-sky-600 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>LRA (Rekap Total)</span>
              </button>
              <button
                type="button"
                onClick={() => setLraOpen((o) => !o)}
                className="p-2 rounded-r-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Toggle Sub Menu LRA"
              >
                {lraOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
            {lraOpen && (
              <div className="mt-1 ml-4 pl-3 border-l border-slate-700 space-y-1">
                {(
                  [
                    { key: 'lra_sem1', label: 'LRA Semester 1' },
                    { key: 'lra_sem2', label: 'LRA Semester 2' },
                    { key: 'lra_kinerja', label: 'LRA Kinerja' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.key}
                    type="button"
                    onClick={() => setRoute(sub.key)}
                    className={`w-full px-3 py-1.5 rounded-md text-left text-xs transition-colors cursor-pointer ${
                      route === sub.key
                        ? 'bg-slate-800 text-sky-300 font-medium'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 mt-2 border-t border-slate-800 space-y-1">
            <button
              type="button"
              onClick={() => setRoute('schools')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                route === 'schools'
                  ? 'bg-sky-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Akun Sekolah (Client)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPwMsg(null);
                setPwModalOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Ganti Password Dinas</span>
            </button>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-800">
          <div className="px-2 py-1.5 mb-2">
            <p className="text-xs font-medium text-white truncate">{user.displayName}</p>
            <p className="text-[11px] text-slate-400 truncate">@{user.username}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-700 truncate">{breadcrumbLabel}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
              Tahun Anggaran: <strong className="text-slate-800">{user.fiscalYear}</strong>
            </span>
            <button
              type="button"
              onClick={() => setRoute('schools')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Atur Login Sekolah
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          {route === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    Dashboard Dinas Pendidikan dan Kebudayaan
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Ringkasan keseluruhan RKA dan LRA hasil sinkronisasi sekolah SD &amp; SMP.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadDashboard()}
                  disabled={dashLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap self-start cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${dashLoading ? 'animate-spin' : ''}`} />
                  Segarkan Data
                </button>
              </div>

              {dashLoading && !dashData ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                  Memuat ringkasan dinas...
                </div>
              ) : (
                dashData && (
                  <>
                    {/* School Population Counts */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">Total Sekolah Terdaftar</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                          {dashData.totalSchools}
                        </p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">SD Negeri</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                          {dashData.countsByGroup.sdNegeri}
                        </p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">SD Swasta</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                          {dashData.countsByGroup.sdSwasta}
                        </p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">SMP Negeri</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                          {dashData.countsByGroup.smpNegeri}
                        </p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">SMP Swasta</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                          {dashData.countsByGroup.smpSwasta}
                        </p>
                      </div>
                    </div>

                    {/* Highlight Total Jumlah Belanja RKA & LRA */}
                    {(() => {
                      const fmtPct = (part: number, whole: number) =>
                        whole > 0 ? `${((part / whole) * 100).toFixed(2)}%` : '0.00%';
                      const barPct = (part: number, whole: number) =>
                        whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0;

                      const rkaBelanja = dashData.rkaSummary.totalBelanja;
                      const rkaTerima = dashData.rkaSummary.totalPenerimaan;
                      const lraBelanja = dashData.lraSummary.totalBelanja;
                      const lraTerima = dashData.lraSummary.totalPenerimaan;

                      const realisasiItems = [
                        {
                          label: 'Penerimaan DAK Non Fisik',
                          rka: dashData.rkaSummary.dakNonFisik,
                          lra: dashData.lraSummary.dakNonFisik,
                        },
                        {
                          label: 'Belanja Barang dan Jasa',
                          rka: dashData.rkaSummary.barangJasa,
                          lra: dashData.lraSummary.barangJasa,
                        },
                        {
                          label: 'Modal Peralatan & Mesin',
                          rka: dashData.rkaSummary.modalPeralatanMesin,
                          lra: dashData.lraSummary.modalPeralatanMesin,
                        },
                        {
                          label: 'Modal Aset Lainnya',
                          rka: dashData.rkaSummary.modalAsetLainnya,
                          lra: dashData.lraSummary.modalAsetLainnya,
                        },
                        {
                          label: 'Total Jumlah Belanja (Kode 5)',
                          rka: rkaBelanja,
                          lra: lraBelanja,
                        },
                      ];

                      return (
                        <>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <p className="text-xs font-medium text-slate-500">
                                    Total Jumlah Belanja RKA (Kode 5)
                                  </p>
                                  <p className="text-2xl font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(rkaBelanja)}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-[11px] text-slate-500">Terhadap Penerimaan</p>
                                  <p className="text-lg font-semibold text-sky-700 font-mono-num">
                                    {fmtPct(rkaBelanja, rkaTerima)}
                                  </p>
                                </div>
                              </div>
                              <div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1.5">
                                  <div
                                    className="h-full bg-sky-600 rounded-full"
                                    style={{ width: `${barPct(rkaBelanja, rkaTerima)}%` }}
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                  <span>Gabungan RKA Murni + RKA Kinerja tersinkron</span>
                                  <button
                                    type="button"
                                    onClick={() => setRoute('rka_total')}
                                    className="font-medium text-sky-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Rincian RKA →
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <p className="text-xs font-medium text-slate-500">
                                    Total Jumlah Belanja LRA (Kode 5)
                                  </p>
                                  <p className="text-2xl font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(lraBelanja)}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-[11px] text-slate-500">Realisasi vs RKA</p>
                                  <p className="text-lg font-semibold text-emerald-700 font-mono-num">
                                    {fmtPct(lraBelanja, rkaBelanja)}
                                  </p>
                                </div>
                              </div>
                              <div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1.5">
                                  <div
                                    className="h-full bg-emerald-600 rounded-full"
                                    style={{ width: `${barPct(lraBelanja, rkaBelanja)}%` }}
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                  <span>Gabungan LRA Sem 1 + Sem 2 + Kinerja tersinkron</span>
                                  <button
                                    type="button"
                                    onClick={() => setRoute('lra_total')}
                                    className="font-medium text-sky-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Rincian LRA →
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* RKA Total vs LRA Total Comparative Cards */}
                          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                            <div className="bg-white border border-slate-200 rounded-xl p-5">
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h3 className="text-base font-semibold text-slate-900">
                                    Rekap Keseluruhan RKA
                                  </h3>
                                  <p className="text-xs text-slate-500">
                                    Gabungan RKA Murni + RKA Kinerja (Tersinkron)
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setRoute('rka_total')}
                                  className="text-xs font-medium text-sky-700 hover:underline whitespace-nowrap cursor-pointer"
                                >
                                  Buka Tabel Rekap →
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">DAK Non Fisik</p>
                                    <span className="text-[11px] font-medium text-sky-700 font-mono-num">
                                      {fmtPct(dashData.rkaSummary.dakNonFisik, rkaTerima)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.rkaSummary.dakNonFisik)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    dari Total Penerimaan RKA
                                  </p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">Barang dan Jasa</p>
                                    <span className="text-[11px] font-medium text-sky-700 font-mono-num">
                                      {fmtPct(dashData.rkaSummary.barangJasa, rkaBelanja)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.rkaSummary.barangJasa)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    dari Total Belanja RKA
                                  </p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">Modal Peralatan &amp; Mesin</p>
                                    <span className="text-[11px] font-medium text-sky-700 font-mono-num">
                                      {fmtPct(dashData.rkaSummary.modalPeralatanMesin, rkaBelanja)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.rkaSummary.modalPeralatanMesin)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    dari Total Belanja RKA
                                  </p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">Modal Aset Lainnya</p>
                                    <span className="text-[11px] font-medium text-sky-700 font-mono-num">
                                      {fmtPct(dashData.rkaSummary.modalAsetLainnya, rkaBelanja)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.rkaSummary.modalAsetLainnya)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    dari Total Belanja RKA
                                  </p>
                                </div>
                                <div className="col-span-2 p-3 rounded-lg bg-slate-900 text-white flex items-center justify-between gap-3">
                                  <span className="text-xs font-medium text-slate-200">
                                    Total Jumlah Belanja RKA (5)
                                  </span>
                                  <span className="text-sm font-semibold font-mono-num">
                                    Rp {formatRupiah(rkaBelanja)}{' '}
                                    <span className="text-xs font-normal text-sky-300">
                                      ({fmtPct(rkaBelanja, rkaTerima)})
                                    </span>
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded-xl p-5">
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h3 className="text-base font-semibold text-slate-900">
                                    Rekap Keseluruhan LRA
                                  </h3>
                                  <p className="text-xs text-slate-500">
                                    Gabungan LRA Semester 1 + LRA Semester 2 + LRA Kinerja (Tersinkron)
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setRoute('lra_total')}
                                  className="text-xs font-medium text-sky-700 hover:underline whitespace-nowrap cursor-pointer"
                                >
                                  Buka Tabel Rekap →
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">DAK Non Fisik</p>
                                    <span className="text-[11px] font-medium text-emerald-700 font-mono-num">
                                      {fmtPct(dashData.lraSummary.dakNonFisik, dashData.rkaSummary.dakNonFisik)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.lraSummary.dakNonFisik)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                                    Porsi Penerimaan: {fmtPct(dashData.lraSummary.dakNonFisik, lraTerima)}
                                  </p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">Barang dan Jasa</p>
                                    <span className="text-[11px] font-medium text-emerald-700 font-mono-num">
                                      {fmtPct(dashData.lraSummary.barangJasa, dashData.rkaSummary.barangJasa)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.lraSummary.barangJasa)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                                    Porsi Belanja: {fmtPct(dashData.lraSummary.barangJasa, lraBelanja)}
                                  </p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">Modal Peralatan &amp; Mesin</p>
                                    <span className="text-[11px] font-medium text-emerald-700 font-mono-num">
                                      {fmtPct(dashData.lraSummary.modalPeralatanMesin, dashData.rkaSummary.modalPeralatanMesin)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.lraSummary.modalPeralatanMesin)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                                    Porsi Belanja: {fmtPct(dashData.lraSummary.modalPeralatanMesin, lraBelanja)}
                                  </p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-500">Modal Aset Lainnya</p>
                                    <span className="text-[11px] font-medium text-emerald-700 font-mono-num">
                                      {fmtPct(dashData.lraSummary.modalAsetLainnya, dashData.rkaSummary.modalAsetLainnya)}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                                    Rp {formatRupiah(dashData.lraSummary.modalAsetLainnya)}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                                    Porsi Belanja: {fmtPct(dashData.lraSummary.modalAsetLainnya, lraBelanja)}
                                  </p>
                                </div>
                                <div className="col-span-2 p-3 rounded-lg bg-slate-900 text-white flex items-center justify-between gap-3">
                                  <span className="text-xs font-medium text-slate-200">
                                    Total Jumlah Belanja LRA (5)
                                  </span>
                                  <span className="text-sm font-semibold font-mono-num">
                                    Rp {formatRupiah(lraBelanja)}{' '}
                                    <span className="text-xs font-normal text-emerald-300">
                                      (Realisasi {fmtPct(lraBelanja, rkaBelanja)})
                                    </span>
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Persentase Realisasi Anggaran (LRA terhadap RKA Murni + RKA Kinerja) */}
                          <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                              <div>
                                <h3 className="text-base font-semibold text-slate-900">
                                  Persentase Realisasi Anggaran (LRA terhadap RKA)
                                </h3>
                                <p className="text-xs text-slate-500">
                                  Perbandingan capaian realisasi LRA terhadap gabungan RKA Murni + RKA Kinerja.
                                </p>
                              </div>
                              <span className="text-sm font-semibold text-emerald-700 font-mono-num whitespace-nowrap">
                                Capaian Total Belanja: {fmtPct(lraBelanja, rkaBelanja)}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                              {realisasiItems.map((item) => {
                                const pctStr = fmtPct(item.lra, item.rka);
                                const widthPct = barPct(item.lra, item.rka);
                                return (
                                  <div
                                    key={item.label}
                                    className="p-3.5 rounded-lg bg-slate-50 border border-slate-200"
                                  >
                                    <p className="text-xs font-medium text-slate-700 truncate" title={item.label}>
                                      {item.label}
                                    </p>
                                    <p className="text-xl font-semibold text-slate-900 mt-1 font-mono-num">
                                      {pctStr}
                                    </p>
                                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden my-2">
                                      <div
                                        className="h-full bg-emerald-600 rounded-full"
                                        style={{ width: `${widthPct}%` }}
                                      />
                                    </div>
                                    <p className="text-[11px] text-slate-500 font-mono-num truncate">
                                      LRA: Rp {formatRupiah(item.lra)}
                                    </p>
                                    <p className="text-[11px] text-slate-400 font-mono-num truncate">
                                      RKA: Rp {formatRupiah(item.rka)}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      );
                    })()}

                    {/* Sync Progress & Recent Sync Log */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
                        <h3 className="text-base font-semibold text-slate-900 mb-3">
                          Status Sinkronisasi per Dokumen
                        </h3>
                        <div className="space-y-3">
                          {(Object.keys(DOC_TYPE_LABELS) as DocType[]).map((dt) => {
                            const count = dashData.syncedByDoc[dt] ?? 0;
                            const pct =
                              dashData.totalSchools > 0
                                ? Math.round((count / dashData.totalSchools) * 100)
                                : 0;
                            return (
                              <div key={dt}>
                                <div className="flex items-center justify-between text-xs mb-1">
                                  <span className="font-medium text-slate-700">
                                    {DOC_TYPE_LABELS[dt]}
                                  </span>
                                  <span className="text-slate-600 tabular-nums">
                                    {count} / {dashData.totalSchools} sekolah ({pct}%)
                                  </span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-sky-600 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
                        <h3 className="text-base font-semibold text-slate-900 mb-3">
                          Sinkronisasi Sekolah Terbaru
                        </h3>
                        {dashData.recentSyncs.length === 0 ? (
                          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                            Belum ada data yang disinkronkan dari sekolah client. Aktifkan akun
                            sekolah di menu{' '}
                            <button
                              type="button"
                              onClick={() => setRoute('schools')}
                              className="text-sky-700 font-medium hover:underline cursor-pointer"
                            >
                              Akun Sekolah (Client)
                            </button>{' '}
                            untuk mulai menerima sinkronisasi.
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 text-slate-500">
                                  <th className="py-2 text-left font-medium">Sekolah</th>
                                  <th className="py-2 text-left font-medium">Dokumen</th>
                                  <th className="py-2 text-right font-medium">Total Belanja</th>
                                  <th className="py-2 text-right font-medium">Waktu Sinkron</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {dashData.recentSyncs.map((ev, i) => (
                                  <tr key={`${ev.schoolId}_${ev.docType}_${i}`}>
                                    <td className="py-2 pr-3 font-medium text-slate-900">
                                      {ev.schoolName}
                                      <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                                        ({ev.jenjang} {ev.status})
                                      </span>
                                    </td>
                                    <td className="py-2 pr-3 text-slate-700">
                                      {DOC_TYPE_LABELS[ev.docType]}
                                    </td>
                                    <td className="py-2 pr-3 text-right font-mono-num text-slate-900">
                                      Rp {formatRupiah(ev.totalBelanja)}
                                    </td>
                                    <td className="py-2 text-right text-slate-500 tabular-nums whitespace-nowrap">
                                      {new Date(ev.syncedAt).toLocaleString('id-ID')}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )
              )}
            </div>
          )}

          {route === 'rka_total' && <RekapMatrixTable module="rka" subType="total" />}
          {route === 'rka_murni' && <RekapMatrixTable module="rka" subType="rka_murni" />}
          {route === 'rka_perubahan' && <RekapMatrixTable module="rka" subType="rka_perubahan" />}
          {route === 'rka_kinerja' && <RekapMatrixTable module="rka" subType="rka_kinerja" />}

          {route === 'lra_total' && <RekapMatrixTable module="lra" subType="total" />}
          {route === 'lra_sem1' && <RekapMatrixTable module="lra" subType="lra_sem1" />}
          {route === 'lra_sem2' && <RekapMatrixTable module="lra" subType="lra_sem2" />}
          {route === 'lra_kinerja' && <RekapMatrixTable module="lra" subType="lra_kinerja" />}

          {route === 'schools' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Pengaturan Login Sekolah (Client)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Atur username, tetapkan password, dan aktifkan akses login client untuk masing-masing
                    sekolah SD &amp; SMP Negeri/Swasta.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadSchoolLoginsWorkbook(filteredSchools, sessionPasswords)}
                    disabled={schoolsLoading || filteredSchools.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBulkError(null);
                      setBulkModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Aktifkan Semua Login
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadSchools()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${schoolsLoading ? 'animate-spin' : ''}`} />
                    Muat Ulang
                  </button>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Sekolah
                  </button>
                </div>
              </div>

              {bulkSuccessMsg && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-900">
                  <span>{bulkSuccessMsg}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => downloadSchoolLoginsWorkbook(schools, sessionPasswords)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-emerald-800 bg-white border border-emerald-300 rounded-lg hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Unduh Ulang Excel (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkSuccessMsg(null)}
                      className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
                      aria-label="Tutup pemberitahuan"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Filter Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={schoolQuery}
                    onChange={(e) => setSchoolQuery(e.target.value)}
                    placeholder="Cari nama sekolah, username, atau nomor urut..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-sky-600"
                  />
                </div>

                <select
                  value={filterJenjang}
                  onChange={(e) => setFilterJenjang(e.target.value as 'ALL' | Jenjang)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800"
                >
                  <option value="ALL">Semua Jenjang (SD &amp; SMP)</option>
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as 'ALL' | StatusSekolah)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800"
                >
                  <option value="ALL">Negeri &amp; Swasta</option>
                  <option value="NEGERI">Negeri</option>
                  <option value="SWASTA">Swasta</option>
                </select>

                <select
                  value={filterActive}
                  onChange={(e) => setFilterActive(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800"
                >
                  <option value="ALL">Semua Status Login</option>
                  <option value="ACTIVE">Login Aktif</option>
                  <option value="INACTIVE">Belum Diaktifkan</option>
                </select>

                <span className="text-xs text-slate-500 tabular-nums">
                  {filteredSchools.length} sekolah
                </span>
              </div>

              {/* Schools Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-[65vh]">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 text-left font-semibold w-16">No</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Nama Sekolah</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Jenjang / Status</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Username Client</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Status Akun</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Dokumen Tersinkron</th>
                        <th className="py-2.5 px-3 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredSchools.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 tabular-nums text-slate-600">{s.kodeUrut}</td>
                          <td className="py-2 px-3 font-medium text-slate-900">{s.name}</td>
                          <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                            {s.jenjang} {s.status}
                          </td>
                          <td className="py-2 px-3 font-mono-num text-slate-800">{s.username}</td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {s.active && s.hasPassword ? (
                              <span className="text-emerald-700 font-medium">Aktif</span>
                            ) : (
                              <span className="text-amber-700 font-medium">
                                Belum Diaktifkan
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-600 tabular-nums">
                            {s.syncedDocs.length > 0
                              ? `${s.syncedDocs.length} dokumen`
                              : 'Belum ada'}
                          </td>
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(s)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                Atur Login
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteSchool(s)}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Hapus Sekolah"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredSchools.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-500">
                            Tidak ada sekolah yang cocok dengan filter pencarian.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal: Create or Edit School Client Account */}
      {(creatingNew || editingSchool) && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {creatingNew ? 'Tambah Sekolah & Akun Client' : 'Atur Login & Profil Sekolah'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreatingNew(false);
                  setEditingSchool(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSchool} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    No. Urut
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formKodeUrut}
                    onChange={(e) => setFormKodeUrut(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jenjang</label>
                  <select
                    value={formJenjang}
                    onChange={(e) => setFormJenjang(e.target.value as Jenjang)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as StatusSekolah)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="NEGERI">NEGERI</option>
                    <option value="SWASTA">SWASTA</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-semibold text-slate-800">Kredensial Login Client</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Username Login
                    </label>
                    <input
                      type="text"
                      required
                      value={formUsername}
                      onChange={(e) => setFormUsername(e.target.value)}
                      placeholder="contoh: sdn_001"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {editingSchool?.hasPassword ? 'Password Baru (opsional)' : 'Password Login'}
                    </label>
                    <input
                      type="password"
                      required={creatingNew || !editingSchool?.hasPassword}
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      placeholder={
                        editingSchool?.hasPassword
                          ? 'Kosongkan jika tidak diubah'
                          : 'Minimal 4 karakter'
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600"
                  />
                  Aktifkan akun client sekolah ini agar dapat login &amp; sinkronisasi
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={formKepsek}
                    onChange={(e) => setFormKepsek(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Komite Sekolah
                  </label>
                  <input
                    type="text"
                    value={formKomite}
                    onChange={(e) => setFormKomite(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pengawas</label>
                  <input
                    type="text"
                    value={formPengawas}
                    onChange={(e) => setFormPengawas(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {modalError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {modalError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingNew(false);
                    setEditingSchool(null);
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {modalSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Change Dinas Admin Password */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Ganti Password Dinas</h3>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleChangeAdminPassword} className="p-5 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password Saat Ini
                </label>
                <input
                  type="password"
                  required
                  value={currPw}
                  onChange={(e) => setCurrPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password Baru (minimal 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {pwMsg && (
                <div
                  className={`p-2.5 rounded-lg text-xs border ${
                    pwMsg.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {pwMsg.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {pwSaving ? 'Menyimpan...' : 'Perbarui Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Aktifkan Semua Login Sekolah */}
      {bulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Aktifkan Semua Login Sekolah
              </h3>
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleBulkActivate} className="p-5 space-y-4 text-sm">
              <p className="text-xs text-slate-600 leading-relaxed">
                Mengaktifkan akun client seluruh sekolah SD &amp; SMP dan otomatis mengunduh file
                Excel daftar username beserta password untuk dibagikan ke sekolah.
              </p>

              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="bulkMode"
                    checked={bulkMode === 'random'}
                    onChange={() => setBulkMode('random')}
                    className="mt-0.5 text-sky-600"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Buat password acak unik per sekolah (Direkomendasikan)
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Setiap sekolah mendapat kombinasi 8 karakter unik dan langsung tercantum di file Excel.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="bulkMode"
                    checked={bulkMode === 'custom'}
                    onChange={() => setBulkMode('custom')}
                    className="mt-0.5 text-sky-600"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-900">
                      Tetapkan password awal dari Admin Dinas
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Gunakan satu password awal yang Anda tentukan untuk aktivasi massal.
                    </p>
                  </div>
                </label>
              </div>

              {bulkMode === 'custom' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Password Awal Sekolah (minimal 4 karakter)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={bulkCustomPw}
                    onChange={(e) => setBulkCustomPw(e.target.value)}
                    placeholder="Masukkan password awal..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bulkResetExisting}
                  onChange={(e) => setBulkResetExisting(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600"
                />
                Reset juga password sekolah yang sudah aktif agar tercantum di Excel
              </label>

              {bulkError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {bulkError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={bulkLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {bulkLoading ? 'Memproses...' : 'Aktifkan & Unduh Excel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
