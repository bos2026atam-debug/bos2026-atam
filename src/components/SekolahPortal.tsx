import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CloudUpload,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  School,
  X,
} from 'lucide-react';
import { formatRupiah } from '../shared/accounts.ts';
import {
  DOC_TYPE_LABELS,
  LRA_DOC_TYPES,
  RKA_DOC_TYPES,
  type AuthUser,
  type DocType,
  type SchoolRecord,
} from '../shared/types.ts';
import {
  changePasswordApi,
  fetchClientDashboard,
  type ClientDashboardResponse,
} from '../utils/api.ts';
import { SchoolBudgetEditor } from './SchoolBudgetEditor.tsx';

type ClientRoute = 'dashboard' | DocType;

interface SekolahPortalProps {
  user: AuthUser;
  onLogout: () => void;
}

export const SekolahPortal: React.FC<SekolahPortalProps> = ({ user, onLogout }) => {
  const [route, setRoute] = useState<ClientRoute>('dashboard');
  const [rkaOpen, setRkaOpen] = useState(true);
  const [lraOpen, setLraOpen] = useState(true);
  const [dashMode, setDashMode] = useState<'rka' | 'lra'>('rka');

  const [school, setSchool] = useState<SchoolRecord>(
    user.school ?? {
      id: user.schoolId || user.id,
      kodeUrut: 1,
      name: user.displayName,
      jenjang: 'SD',
      status: 'NEGERI',
      username: user.username,
      active: true,
      createdAt: '',
      updatedAt: '',
    }
  );
  const [dash, setDash] = useState<ClientDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Change password modal
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetchClientDashboard();
      setDash(res);
      setSchool(res.school);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (route === 'dashboard') {
      void loadDashboard();
    }
  }, [route]);

  const activeMetrics = useMemo(() => {
    if (!dash) return null;
    return dashMode === 'rka' ? dash.rkaDraftSummary : dash.lraDraftSummary;
  }, [dash, dashMode]);

  const activeSyncedMetrics = useMemo(() => {
    if (!dash) return null;
    return dashMode === 'rka' ? dash.rkaSyncedSummary : dash.lraSyncedSummary;
  }, [dash, dashMode]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwSaving(true);
    try {
      await changePasswordApi(currPw, newPw);
      setPwMsg({ type: 'ok', text: 'Password akun sekolah berhasil diperbarui.' });
      setCurrPw('');
      setNewPw('');
    } catch (err) {
      setPwMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memperbarui password.',
      });
    } finally {
      setPwSaving(false);
    }
  };

  const breadcrumbText =
    route === 'dashboard'
      ? `${school.name} / Dashboard`
      : `${school.name} / ${DOC_TYPE_LABELS[route]}`;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col border-r border-slate-800">
        <div className="h-16 px-4 flex items-center gap-3 border-b border-slate-800">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
            <School className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-300">
              Client Sekolah
            </p>
            <h1 className="text-xs font-semibold text-white truncate" title={school.name}>
              {school.name}
            </h1>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto text-sm">
          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
              route === 'dashboard'
                ? 'bg-emerald-600 text-white font-medium'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Dashboard</span>
          </button>

          {/* RKA Entry */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setRkaOpen((o) => !o)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>Entry RKA</span>
              </span>
              {rkaOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {rkaOpen && (
              <div className="mt-1 ml-4 pl-3 border-l border-slate-700 space-y-1">
                {RKA_DOC_TYPES.map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setRoute(dt)}
                    className={`w-full px-3 py-1.5 rounded-md text-left text-xs transition-colors cursor-pointer ${
                      route === dt
                        ? 'bg-slate-800 text-emerald-300 font-medium'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    {DOC_TYPE_LABELS[dt]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* LRA Entry */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setLraOpen((o) => !o)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>Entry LRA</span>
              </span>
              {lraOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {lraOpen && (
              <div className="mt-1 ml-4 pl-3 border-l border-slate-700 space-y-1">
                {LRA_DOC_TYPES.map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setRoute(dt)}
                    className={`w-full px-3 py-1.5 rounded-md text-left text-xs transition-colors cursor-pointer ${
                      route === dt
                        ? 'bg-slate-800 text-emerald-300 font-medium'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    {DOC_TYPE_LABELS[dt]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 mt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setPwMsg(null);
                setPwModalOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Ganti Password</span>
            </button>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-800">
          <div className="px-2 py-1.5 mb-2">
            <p className="text-xs font-medium text-white truncate">{school.name}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {school.jenjang} {school.status} • @{school.username}
            </p>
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

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-700 truncate">{breadcrumbText}</p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
              Tahun Anggaran: <strong className="text-slate-800">{user.fiscalYear}</strong>
            </span>
            <span className="text-xs text-slate-500 hidden sm:inline whitespace-nowrap">
              No. Urut Sekolah: <strong className="text-slate-800 tabular-nums">{school.kodeUrut}</strong>
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          {route === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
                    Dashboard Sekolah Client
                  </p>
                  <h2 className="text-xl font-semibold text-slate-900 mt-0.5">{school.name}</h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Ringkasan dana DAK Non Fisik, belanja barang &amp; jasa, serta belanja modal
                    sekolah.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex p-1 bg-slate-200/70 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setDashMode('rka')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                        dashMode === 'rka'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Total RKA
                    </button>
                    <button
                      type="button"
                      onClick={() => setDashMode('lra')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                        dashMode === 'lra'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Total LRA
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadDashboard()}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Segarkan
                  </button>
                </div>
              </div>

              {loading && !dash ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  Memuat ringkasan sekolah...
                </div>
              ) : (
                dash &&
                activeMetrics &&
                activeSyncedMetrics && (
                  <>
                    {/* Required 4 KPI Cards on Client Dashboard */}
                    {(() => {
                      const fmtPct = (part: number, whole: number) =>
                        whole > 0 ? `${((part / whole) * 100).toFixed(2)}%` : '0.00%';
                      const rkaRef = dash.rkaDraftSummary;
                      const isLra = dashMode === 'lra';

                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                          <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-slate-500">
                                Jumlah Dana DAK Non Fisik
                              </p>
                              <span className="text-xs font-semibold text-emerald-700 font-mono-num">
                                {isLra
                                  ? fmtPct(activeMetrics.dakNonFisik, rkaRef.dakNonFisik)
                                  : fmtPct(activeMetrics.dakNonFisik, activeMetrics.totalPenerimaan)}
                              </span>
                            </div>
                            <p className="text-xl font-semibold text-slate-900 mt-2 font-mono-num">
                              Rp {formatRupiah(activeMetrics.dakNonFisik)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-2 font-mono-num">
                              {isLra ? 'Realisasi dari RKA · ' : ''}Tersinkron: Rp{' '}
                              {formatRupiah(activeSyncedMetrics.dakNonFisik)}
                            </p>
                          </div>

                          <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-slate-500">
                                Jumlah Barang dan Jasa
                              </p>
                              <span className="text-xs font-semibold text-emerald-700 font-mono-num">
                                {isLra
                                  ? fmtPct(activeMetrics.barangJasa, rkaRef.barangJasa)
                                  : fmtPct(activeMetrics.barangJasa, activeMetrics.totalBelanja)}
                              </span>
                            </div>
                            <p className="text-xl font-semibold text-slate-900 mt-2 font-mono-num">
                              Rp {formatRupiah(activeMetrics.barangJasa)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-2 font-mono-num">
                              {isLra
                                ? `Porsi Belanja ${fmtPct(activeMetrics.barangJasa, activeMetrics.totalBelanja)} · `
                                : 'Porsi dari Total Belanja · '}
                              Tersinkron: Rp {formatRupiah(activeSyncedMetrics.barangJasa)}
                            </p>
                          </div>

                          <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-slate-500">
                                Modal Peralatan dan Mesin
                              </p>
                              <span className="text-xs font-semibold text-emerald-700 font-mono-num">
                                {isLra
                                  ? fmtPct(activeMetrics.modalPeralatanMesin, rkaRef.modalPeralatanMesin)
                                  : fmtPct(activeMetrics.modalPeralatanMesin, activeMetrics.totalBelanja)}
                              </span>
                            </div>
                            <p className="text-xl font-semibold text-slate-900 mt-2 font-mono-num">
                              Rp {formatRupiah(activeMetrics.modalPeralatanMesin)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-2 font-mono-num">
                              {isLra
                                ? `Porsi Belanja ${fmtPct(activeMetrics.modalPeralatanMesin, activeMetrics.totalBelanja)} · `
                                : 'Porsi dari Total Belanja · '}
                              Tersinkron: Rp {formatRupiah(activeSyncedMetrics.modalPeralatanMesin)}
                            </p>
                          </div>

                          <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-slate-500">Modal Aset Lainnya</p>
                              <span className="text-xs font-semibold text-emerald-700 font-mono-num">
                                {isLra
                                  ? fmtPct(activeMetrics.modalAsetLainnya, rkaRef.modalAsetLainnya)
                                  : fmtPct(activeMetrics.modalAsetLainnya, activeMetrics.totalBelanja)}
                              </span>
                            </div>
                            <p className="text-xl font-semibold text-slate-900 mt-2 font-mono-num">
                              Rp {formatRupiah(activeMetrics.modalAsetLainnya)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-2 font-mono-num">
                              {isLra
                                ? `Porsi Belanja ${fmtPct(activeMetrics.modalAsetLainnya, activeMetrics.totalBelanja)} · `
                                : 'Porsi dari Total Belanja · '}
                              Tersinkron: Rp {formatRupiah(activeSyncedMetrics.modalAsetLainnya)}
                            </p>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Status Table of All 6 Documents */}
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            Daftar Entri &amp; Sinkronisasi RKA / LRA ({school.name})
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Pilih salah satu tahapan untuk mengunduh template, import Excel, atau
                            menyinkronkan data ke Server Dinas.
                          </p>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="py-2.5 px-4 text-left font-semibold">Tahap Dokumen</th>
                              <th className="py-2.5 px-4 text-right font-semibold">DAK Non Fisik</th>
                              <th className="py-2.5 px-4 text-right font-semibold">Barang &amp; Jasa</th>
                              <th className="py-2.5 px-4 text-right font-semibold">
                                Modal Peralatan &amp; Mesin
                              </th>
                              <th className="py-2.5 px-4 text-right font-semibold">
                                Modal Aset Lainnya
                              </th>
                              <th className="py-2.5 px-4 text-left font-semibold">Status Sinkron</th>
                              <th className="py-2.5 px-4 text-right font-semibold">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {dash.docs.map((item) => (
                              <tr key={item.docType} className="hover:bg-slate-50">
                                <td className="py-2.5 px-4 font-medium text-slate-900">
                                  {DOC_TYPE_LABELS[item.docType]}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-num text-slate-800">
                                  {formatRupiah(item.draftSummary.dakNonFisik)}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-num text-slate-800">
                                  {formatRupiah(item.draftSummary.barangJasa)}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-num text-slate-800">
                                  {formatRupiah(item.draftSummary.modalPeralatanMesin)}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-num text-slate-800">
                                  {formatRupiah(item.draftSummary.modalAsetLainnya)}
                                </td>
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  {item.syncedAt ? (
                                    item.hasPendingChanges ? (
                                      <span className="text-amber-700 font-medium">
                                        Draf diperbarui (belum sinkron ulang)
                                      </span>
                                    ) : (
                                      <span className="text-emerald-700 font-medium">
                                        Tersinkron ({new Date(item.syncedAt).toLocaleDateString('id-ID')})
                                      </span>
                                    )
                                  ) : item.draftUpdatedAt ? (
                                    <span className="text-amber-700 font-medium">
                                      Draf tersimpan (belum sinkron)
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">Belum diisi</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => setRoute(item.docType)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                                  >
                                    <CloudUpload className="w-3.5 h-3.5" />
                                    Entri / Sinkron
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )
              )}
            </div>
          )}

          {route !== 'dashboard' && (
            <SchoolBudgetEditor
              docType={route}
              school={school}
              fiscalYear={user.fiscalYear}
              onSchoolUpdated={setSchool}
              onSynced={() => void loadDashboard()}
            />
          )}
        </main>
      </div>

      {/* Modal: Change School Password */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Ganti Password Sekolah</h3>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="p-5 space-y-4 text-sm">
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
    </div>
  );
};
