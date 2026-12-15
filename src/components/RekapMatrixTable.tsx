import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { ACCOUNT_NODES, formatRupiah } from '../shared/accounts.ts';
import {
  DOC_TYPE_LABELS,
  type DocType,
  type Jenjang,
  type RekapResponse,
  type StatusSekolah,
} from '../shared/types.ts';
import { fetchDinasRekap } from '../utils/api.ts';
import { downloadDinasRekapWorkbook } from '../utils/excel.ts';

interface RekapMatrixTableProps {
  module: 'rka' | 'lra';
  subType: 'total' | DocType;
}

type GroupKey = 'SD_NEGERI' | 'SD_SWASTA' | 'SMP_NEGERI' | 'SMP_SWASTA';

const GROUP_OPTIONS: Array<{
  key: GroupKey;
  label: string;
  jenjang: Jenjang;
  status: StatusSekolah;
}> = [
  { key: 'SD_NEGERI', label: 'Rekap SD Negeri', jenjang: 'SD', status: 'NEGERI' },
  { key: 'SD_SWASTA', label: 'Rekap SD Swasta', jenjang: 'SD', status: 'SWASTA' },
  { key: 'SMP_NEGERI', label: 'Rekap SMP Negeri', jenjang: 'SMP', status: 'NEGERI' },
  { key: 'SMP_SWASTA', label: 'Rekap SMP Swasta', jenjang: 'SMP', status: 'SWASTA' },
];

const SCHOOLS_PER_PAGE = 10;

export const RekapMatrixTable: React.FC<RekapMatrixTableProps> = ({ module, subType }) => {
  const [activeGroup, setActiveGroup] = useState<GroupKey>('SD_NEGERI');
  const [data, setData] = useState<RekapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [schoolSearch, setSchoolSearch] = useState('');
  const [rowSearch, setRowSearch] = useState('');
  const [onlySyncedSchools, setOnlySyncedSchools] = useState(false);
  const [onlyNonZeroRows, setOnlyNonZeroRows] = useState(false);
  const [page, setPage] = useState(0);

  const currentGroup = GROUP_OPTIONS.find((g) => g.key === activeGroup) ?? GROUP_OPTIONS[0];

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDinasRekap({
        module,
        subType,
        jenjang: currentGroup.jenjang,
        status: currentGroup.status,
      });
      setData(res);
      setPage(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data rekap.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [module, subType, activeGroup]);

  const titleText =
    subType === 'total'
      ? module === 'rka'
        ? 'Rekap Keseluruhan RKA (Gabungan RKA Murni + RKA Kinerja)'
        : 'Rekap Keseluruhan LRA (LRA Semester 1 + LRA Semester 2 + LRA Kinerja)'
      : `Rekap ${DOC_TYPE_LABELS[subType]}`;

  const filteredSchools = useMemo(() => {
    if (!data) return [];
    const q = schoolSearch.trim().toLowerCase();
    return data.schools.filter((s) => {
      if (onlySyncedSchools && !s.synced) return false;
      if (q && !s.name.toLowerCase().includes(q) && !String(s.kodeUrut).includes(q)) {
        return false;
      }
      return true;
    });
  }, [data, schoolSearch, onlySyncedSchools]);

  const totalPages = Math.max(1, Math.ceil(filteredSchools.length / SCHOOLS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleSchools = useMemo(() => {
    const start = safePage * SCHOOLS_PER_PAGE;
    return filteredSchools.slice(start, start + SCHOOLS_PER_PAGE);
  }, [filteredSchools, safePage]);

  const visibleNodes = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    return ACCOUNT_NODES.filter((node) => {
      if (onlyNonZeroRows && data) {
        const total = data.grandTotal[node.id] ?? 0;
        if (total === 0 && node.kind === 'leaf') return false;
      }
      if (!q) return true;
      return (
        node.code.toLowerCase().includes(q) ||
        node.uraian.toLowerCase().includes(q)
      );
    });
  }, [rowSearch, onlyNonZeroRows, data]);

  return (
    <div className="space-y-4">
      {/* Header & Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-sky-700">
              Sinkronisasi Client ke Server Dinas
            </p>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">{titleText}</h2>
            {data && (
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                Menampilkan {data.totalSchoolsCount} sekolah {data.jenjang} {data.status} —{' '}
                <strong className="text-slate-800">{data.syncedCount} sekolah</strong> sudah sinkron
                {subType === 'total'
                  ? module === 'rka'
                    ? ' (gabungan RKA Murni + RKA Kinerja).'
                    : ' (gabungan 3 tahap).'
                  : '.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Muat Ulang
            </button>
            <button
              type="button"
              disabled={!data || loading}
              onClick={() => data && downloadDinasRekapWorkbook(data)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Rekap Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Jenjang & Status Tabs (SD Negeri / SD Swasta / SMP Negeri / SMP Swasta) */}
        <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
          {GROUP_OPTIONS.map((opt) => {
            const active = opt.key === activeGroup;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setActiveGroup(opt.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Summary KPI Strip for Selected Group */}
        {data && (
          <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">DAK Non Fisik (4.1.4.19.01)</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                Rp {formatRupiah(data.grandSummary.dakNonFisik)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Barang dan Jasa (5.1.2)</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                Rp {formatRupiah(data.grandSummary.barangJasa)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Modal Peralatan &amp; Mesin (5.2.02)</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                Rp {formatRupiah(data.grandSummary.modalPeralatanMesin)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Modal Aset Lainnya (5.2.05)</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
                Rp {formatRupiah(data.grandSummary.modalAsetLainnya)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Filters & Pagination Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={schoolSearch}
              onChange={(e) => {
                setSchoolSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Cari nama sekolah / nomor..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 w-56 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div className="relative">
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={rowSearch}
              onChange={(e) => setRowSearch(e.target.value)}
              placeholder="Filter kode rekening / uraian..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 w-56 focus:outline-none focus:border-sky-600"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none px-2 py-1">
            <input
              type="checkbox"
              checked={onlySyncedSchools}
              onChange={(e) => {
                setOnlySyncedSchools(e.target.checked);
                setPage(0);
              }}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            Hanya sekolah sudah sinkron
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none px-2 py-1">
            <input
              type="checkbox"
              checked={onlyNonZeroRows}
              onChange={(e) => setOnlyNonZeroRows(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            Sembunyikan akun bernilai 0
          </label>
        </div>

        {/* Column Pagination (10 schools per view matching PDF pages) */}
        <div className="flex items-center gap-2 text-xs text-slate-600 shrink-0">
          <span className="tabular-nums">
            Kolom Sekolah: {filteredSchools.length === 0 ? 0 : safePage * SCHOOLS_PER_PAGE + 1}–
            {Math.min((safePage + 1) * SCHOOLS_PER_PAGE, filteredSchools.length)} dari{' '}
            {filteredSchools.length}
          </span>
          <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="p-1.5 bg-white hover:bg-slate-50 disabled:opacity-40 border-r border-slate-300 cursor-pointer"
              aria-label="Halaman sekolah sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 py-1 bg-slate-50 font-medium tabular-nums">
              Hal {safePage + 1}/{totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="p-1.5 bg-white hover:bg-slate-50 disabled:opacity-40 border-l border-slate-300 cursor-pointer"
              aria-label="Halaman sekolah berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Matrix Table matching REKAP SD NEGERI & REKAP SD SWASTA PDFs */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
          Memuat tabel rekapitulasi...
        </div>
      ) : (
        <div className="bg-white border border-slate-300 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[68vh]">
            <table className="w-full border-collapse text-xs">
              <thead className="sticky top-0 z-20">
                {/* Main Header Row */}
                <tr>
                  <th className="sticky left-0 z-30 bg-sky-500 text-slate-950 font-semibold px-3 py-2.5 text-left border-b border-r border-slate-400 min-w-[148px]">
                    KODE REKENING
                  </th>
                  <th className="sticky left-[148px] z-30 bg-sky-500 text-slate-950 font-semibold px-3 py-2.5 text-left border-b border-r border-slate-400 min-w-[300px] max-w-[360px]">
                    URAIAN
                  </th>
                  {visibleSchools.map((s) => (
                    <th
                      key={s.id}
                      className="bg-amber-100 text-slate-900 font-semibold px-2.5 py-2 text-center border-b border-r border-slate-400 min-w-[132px] max-w-[160px] align-middle leading-tight"
                    >
                      <div className="line-clamp-3">{s.name}</div>
                    </th>
                  ))}
                  {visibleSchools.length === 0 && (
                    <th className="bg-amber-50 text-slate-500 font-medium px-4 py-2 text-center border-b border-r border-slate-400 min-w-[200px]">
                      Tidak ada sekolah cocok dengan filter
                    </th>
                  )}
                  <th className="sticky right-0 z-30 bg-amber-200 text-slate-950 font-bold px-3 py-2.5 text-center border-b border-l border-slate-400 min-w-[155px]">
                    JUMLAH TOTAL
                  </th>
                </tr>

                {/* Yellow Code Number Row matching REKAP PDFs */}
                <tr>
                  <th className="sticky left-0 z-30 bg-yellow-300 border-b-2 border-r border-slate-500 h-7" />
                  <th className="sticky left-[148px] z-30 bg-yellow-300 border-b-2 border-r border-slate-500 h-7 px-3 text-left text-[11px] font-semibold text-slate-800">
                    {currentGroup.jenjang} {currentGroup.status}
                  </th>
                  {visibleSchools.map((s) => (
                    <th
                      key={s.id}
                      className="bg-yellow-300 text-slate-900 font-bold px-2 py-1 text-center border-b-2 border-r border-slate-500 tabular-nums"
                    >
                      {s.kodeUrut}
                    </th>
                  ))}
                  {visibleSchools.length === 0 && (
                    <th className="bg-yellow-200 border-b-2 border-r border-slate-500" />
                  )}
                  <th className="sticky right-0 z-30 bg-yellow-300 text-slate-900 font-bold px-3 py-1 text-center border-b-2 border-l border-slate-500 tabular-nums">
                    {data?.totalSchoolsCount ?? 0} Sekolah
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleNodes.map((node) => {
                  const isParent = node.kind === 'group' || node.kind === 'subgroup';
                  const isSummary = node.kind === 'summary';
                  const rowBg = isSummary
                    ? 'bg-slate-300/85 font-bold text-slate-950'
                    : isParent
                      ? 'bg-slate-200/80 font-semibold text-slate-900'
                      : 'bg-white hover:bg-sky-50/40 text-slate-800';

                  const stickyBg = isSummary
                    ? 'bg-slate-300'
                    : isParent
                      ? 'bg-slate-200'
                      : 'bg-white';

                  const displayCode =
                    node.id === '4.1.4.03.03_BANK' || node.id === '4.1.4.03.03_TUNAI'
                      ? '4.1.4.03.03'
                      : node.code;

                  const grandVal = data?.grandTotal[node.id] ?? 0;

                  return (
                    <tr key={node.id} className={`${rowBg} border-b border-slate-200`}>
                      <td
                        className={`sticky left-0 z-10 ${stickyBg} px-3 py-1.5 border-r border-slate-300 font-mono-num whitespace-nowrap`}
                      >
                        {displayCode}
                      </td>
                      <td
                        className={`sticky left-[148px] z-10 ${stickyBg} px-3 py-1.5 border-r border-slate-300`}
                        style={{
                          paddingLeft:
                            node.kind === 'summary'
                              ? '12px'
                              : `${12 + node.level * 12}px`,
                        }}
                      >
                        {node.uraian}
                      </td>

                      {visibleSchools.map((s) => {
                        const val = s.computedValues[node.id] ?? 0;
                        return (
                          <td
                            key={s.id}
                            className={`px-2.5 py-1.5 text-right border-r border-slate-300 font-mono-num whitespace-nowrap ${
                              val !== 0 ? 'text-slate-950' : 'text-slate-500'
                            }`}
                          >
                            {formatRupiah(val)}
                          </td>
                        );
                      })}

                      {visibleSchools.length === 0 && (
                        <td className="px-4 py-1.5 text-center text-slate-400 border-r border-slate-300">
                          —
                        </td>
                      )}

                      <td
                        className={`sticky right-0 z-10 ${stickyBg} px-3 py-1.5 text-right border-l border-slate-400 font-mono-num font-semibold whitespace-nowrap`}
                      >
                        {formatRupiah(grandVal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
