import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  FileDown,
  FileUp,
  Filter,
  Loader2,
  Save,
  Search,
} from 'lucide-react';
import {
  ACCOUNT_NODES,
  computeAllAccountValues,
  extractSummaryMetrics,
  formatRupiah,
} from '../shared/accounts.ts';
import { DOC_TYPE_LABELS, type DocType, type SchoolRecord } from '../shared/types.ts';
import {
  fetchClientBudget,
  saveClientBudget,
  syncClientBudget,
} from '../utils/api.ts';
import {
  downloadSchoolEntryWorkbook,
  parseSchoolEntryWorkbook,
} from '../utils/excel.ts';

interface SchoolBudgetEditorProps {
  docType: DocType;
  school: SchoolRecord;
  fiscalYear?: number;
  onSchoolUpdated: (school: SchoolRecord) => void;
  onSynced?: () => void;
}

export const SchoolBudgetEditor: React.FC<SchoolBudgetEditorProps> = ({
  docType,
  school,
  fiscalYear,
  onSchoolUpdated,
  onSynced,
}) => {
  const [values, setValues] = useState<Record<string, number>>({});
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [draftUpdatedAt, setDraftUpdatedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const [kepalaSekolah, setKepalaSekolah] = useState(school.kepalaSekolah || '');
  const [komiteSekolah, setKomiteSekolah] = useState(school.komiteSekolah || '');
  const [pengawas, setPengawas] = useState(school.pengawas || '');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [onlyNonZero, setOnlyNonZero] = useState(false);
  const [onlyLeafInputs, setOnlyLeafInputs] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setNotice(null);
      try {
        const res = await fetchClientBudget(docType);
        if (!active) return;
        setValues(res.doc.values || {});
        setSyncedAt(res.doc.syncedAt);
        setDraftUpdatedAt(res.doc.draftUpdatedAt);
        setKepalaSekolah(res.school.kepalaSekolah || '');
        setKomiteSekolah(res.school.komiteSekolah || '');
        setPengawas(res.school.pengawas || '');
        setDirty(false);
        onSchoolUpdated(res.school);
      } catch (err) {
        if (!active) return;
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Gagal memuat dokumen sekolah.',
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [docType]);

  const computed = useMemo(() => computeAllAccountValues(values), [values]);
  const summary = useMemo(() => extractSummaryMetrics(computed), [computed]);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ACCOUNT_NODES.filter((node) => {
      if (onlyLeafInputs && node.kind !== 'leaf' && node.kind !== 'summary') return false;
      if (onlyNonZero && (computed[node.id] ?? 0) === 0 && node.kind === 'leaf') return false;
      if (!q) return true;
      return (
        node.code.toLowerCase().includes(q) ||
        node.uraian.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, onlyNonZero, onlyLeafInputs, computed]);

  const handleLeafChange = (id: string, rawStr: string) => {
    const cleaned = rawStr.replace(/[^0-9.]/g, '');
    const parsed = cleaned === '' ? 0 : Number(cleaned);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setValues((prev) => ({
      ...prev,
      [id]: Math.round(parsed * 100) / 100,
    }));
    setDirty(true);
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await saveClientBudget(docType, values, {
        kepalaSekolah,
        komiteSekolah,
        pengawas,
      });
      setValues(res.doc.values);
      setDraftUpdatedAt(res.doc.draftUpdatedAt);
      setDirty(false);
      onSchoolUpdated(res.school);
      setNotice({ type: 'ok', text: 'Draf berhasil disimpan untuk sekolah Anda.' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan draf.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSyncToServer = async () => {
    setSyncing(true);
    setNotice(null);
    try {
      const res = await syncClientBudget(docType, values, {
        kepalaSekolah,
        komiteSekolah,
        pengawas,
      });
      setValues(res.doc.values);
      setSyncedAt(res.syncedAt);
      setDraftUpdatedAt(res.doc.draftUpdatedAt);
      setDirty(false);
      onSchoolUpdated(res.school);
      onSynced?.();
      setNotice({
        type: 'ok',
        text: `Data ${DOC_TYPE_LABELS[docType]} atas nama ${res.school.name} berhasil disinkronkan ke Server Dinas.`,
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal sinkronisasi ke server dinas.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setNotice(null);
    try {
      const result = await parseSchoolEntryWorkbook(file);
      setValues((prev) => ({
        ...prev,
        ...result.values,
      }));
      setDirty(true);
      const warnSuffix =
        result.warnings.length > 0 ? ` (${result.warnings.length} baris dilewati)` : '';
      setNotice({
        type: 'ok',
        text: `Import berhasil: ${result.matchedRows} rekening terbaca (${result.nonZeroRows} bernilai > 0)${warnSuffix}. Klik "Sinkron ke Server" untuk mengirim ke Dinas.`,
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal membaca file import.',
      });
    }
  };

  const docLabel = DOC_TYPE_LABELS[docType];

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
        Memuat lembar entri {docLabel}...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header & Template / Import / Unduh / Sinkron Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
              Entri Data Sekolah — {school.name}
            </p>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
              {docLabel} ({school.jenjang} {school.status})
            </h2>
            <div className="flex flex-wrap items-center gap-4 mt-1.5 text-xs text-slate-500">
              <span className="tabular-nums">
                Status Sinkronisasi:{' '}
                {syncedAt ? (
                  <strong className="text-emerald-700 font-medium">
                    Tersinkron ({new Date(syncedAt).toLocaleString('id-ID')})
                  </strong>
                ) : (
                  <strong className="text-amber-700 font-medium">Belum Sinkron ke Dinas</strong>
                )}
              </span>
              {draftUpdatedAt && (
                <span className="tabular-nums">
                  Draf tersimpan: {new Date(draftUpdatedAt).toLocaleString('id-ID')}
                </span>
              )}
              {dirty && (
                <span className="text-amber-700 font-medium">Ada perubahan belum disimpan</span>
              )}
            </div>
          </div>

          {/* Required Client Actions: Template, Import, Unduh, Simpan, Sinkron */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadSchoolEntryWorkbook({
                  school,
                  docLabel,
                  leafValues: values,
                  isTemplateOnly: true,
                  fiscalYear,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-sky-600" />
              Template
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5 text-amber-600" />
              Import
            </button>

            <button
              type="button"
              onClick={() =>
                downloadSchoolEntryWorkbook({
                  school,
                  docLabel,
                  leafValues: values,
                  isTemplateOnly: false,
                  fiscalYear,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-700" />
              Unduh
            </button>

            <button
              type="button"
              onClick={() => void handleSaveDraft()}
              disabled={saving || syncing}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Draf'}
            </button>

            <button
              type="button"
              onClick={() => void handleSyncToServer()}
              disabled={syncing || saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              {syncing ? 'Menyinkronkan...' : 'Sinkron ke Server'}
            </button>
          </div>
        </div>

        {/* Live 4 Metrics Strip matching Dashboard Client */}
        <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Dana DAK Non Fisik</p>
            <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
              Rp {formatRupiah(summary.dakNonFisik)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Barang dan Jasa (BARJAS)</p>
            <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
              Rp {formatRupiah(summary.barangJasa)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Modal Peralatan &amp; Mesin</p>
            <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
              Rp {formatRupiah(summary.modalPeralatanMesin)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Modal Aset Lainnya</p>
            <p className="text-sm font-semibold text-slate-900 mt-1 font-mono-num">
              Rp {formatRupiah(summary.modalAsetLainnya)}
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {notice.type === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode rekening atau uraian..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 w-64 focus:outline-none focus:border-sky-600"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyNonZero}
              onChange={(e) => setOnlyNonZero(e.target.checked)}
              className="rounded border-slate-300 text-sky-600"
            />
            Hanya baris terisi (&gt; 0)
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyLeafInputs}
              onChange={(e) => setOnlyLeafInputs(e.target.checked)}
              className="rounded border-slate-300 text-sky-600"
            />
            Hanya baris input rekening
          </label>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Filter className="w-3.5 h-3.5" />
          <span>{filteredNodes.length} baris ditampilkan</span>
        </div>
      </div>

      {/* Entry Table matching enty_sekolah_0831d8e7.pdf */}
      <div className="bg-white border border-slate-300 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[65vh]">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-20">
              <tr>
                <th className="bg-sky-500 text-slate-950 font-semibold px-3 py-2.5 text-left border-b border-r border-slate-400 w-44">
                  KODE REKENING
                </th>
                <th className="bg-sky-500 text-slate-950 font-semibold px-3 py-2.5 text-left border-b border-r border-slate-400 min-w-[340px]">
                  URAIAN
                </th>
                <th className="bg-sky-500 text-slate-950 font-semibold px-3 py-2.5 text-center border-b border-r border-slate-400 w-52">
                  {school.name.toUpperCase()}
                </th>
                <th className="bg-sky-500 text-slate-950 font-semibold px-3 py-2.5 text-center border-b border-slate-400 w-44">
                  JUMLAH TOTAL
                </th>
              </tr>
              <tr className="bg-white border-b-2 border-slate-400">
                <th className="px-3 py-1.5 border-r border-slate-300" />
                <th className="px-3 py-1.5 text-left text-[11px] font-medium text-slate-500 border-r border-slate-300">
                  {docLabel}
                </th>
                <th className="px-3 py-1.5 text-center font-semibold text-slate-900 border-r border-slate-300 tabular-nums">
                  {school.kodeUrut}
                </th>
                <th className="px-3 py-1.5 text-center font-semibold text-slate-900 tabular-nums">
                  1
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredNodes.map((node) => {
                const isGroup = node.kind === 'group';
                const isSubgroup = node.kind === 'subgroup';
                const isSummary = node.kind === 'summary';
                const isLeaf = node.kind === 'leaf';

                const val = computed[node.id] ?? 0;
                const displayCode =
                  node.id === '4.1.4.03.03_BANK' || node.id === '4.1.4.03.03_TUNAI'
                    ? ''
                    : node.code;

                const rowBg = isSummary
                  ? 'bg-slate-300/90 font-bold text-slate-950'
                  : isGroup || isSubgroup
                    ? 'bg-slate-200/75 font-semibold text-slate-900'
                    : 'bg-white hover:bg-sky-50/40 text-slate-800';

                return (
                  <tr key={node.id} className={`${rowBg} border-b border-slate-200`}>
                    <td className="px-3 py-1.5 border-r border-slate-300 font-mono-num whitespace-nowrap">
                      {displayCode}
                    </td>
                    <td
                      className="px-3 py-1.5 border-r border-slate-300"
                      style={{
                        paddingLeft: isSummary ? '12px' : `${12 + node.level * 12}px`,
                      }}
                    >
                      {node.uraian}
                    </td>
                    <td className="px-2 py-1 border-r border-slate-300 text-right font-mono-num">
                      {isLeaf ? (
                        <input
                          type="number"
                          min={0}
                          step="1"
                          value={values[node.id] ? String(values[node.id]) : ''}
                          placeholder="0.00"
                          onChange={(e) => handleLeafChange(node.id, e.target.value)}
                          className="w-full text-right px-2 py-1 text-xs font-mono-num border border-slate-200 focus:border-sky-600 focus:outline-none rounded bg-white text-slate-900"
                        />
                      ) : (
                        <span className="px-2 block">{formatRupiah(val)}</span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono-num whitespace-nowrap">
                      {formatRupiah(val)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Summary & Signature Block matching enty_sekolah_0831d8e7.pdf pages 10 & 18 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">
            Ringkasan Belanja
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="font-semibold text-slate-700">BARJAS</span>
              <span className="font-mono-num font-semibold text-slate-900">
                {formatRupiah(summary.barangJasa)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="font-semibold text-slate-700">MODAL PERALATAN MESIN</span>
              <span className="font-mono-num font-semibold text-slate-900">
                {formatRupiah(summary.modalPeralatanMesin)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="font-semibold text-slate-700">MODAL ASET TETAP LAINNYA</span>
              <span className="font-mono-num font-semibold text-slate-900">
                {formatRupiah(summary.modalAsetLainnya)}
              </span>
            </div>
            <div className="flex justify-between py-1.5 bg-slate-100 px-2 rounded font-bold text-slate-950">
              <span>TOTAL BELANJA</span>
              <span className="font-mono-num">{formatRupiah(summary.totalBelanja)}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">
            Penandatangan Dokumen ({school.name})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-600 mb-1">PENGAWAS</label>
              <input
                type="text"
                value={pengawas}
                onChange={(e) => {
                  setPengawas(e.target.value);
                  setDirty(true);
                }}
                placeholder="Nama Pengawas"
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                Mengetahui : Komite Sekolah
              </label>
              <input
                type="text"
                value={komiteSekolah}
                onChange={(e) => {
                  setKomiteSekolah(e.target.value);
                  setDirty(true);
                }}
                placeholder="Nama Ketua Komite"
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Kepala Sekolah</label>
              <input
                type="text"
                value={kepalaSekolah}
                onChange={(e) => {
                  setKepalaSekolah(e.target.value);
                  setDirty(true);
                }}
                placeholder="Nama Kepala Sekolah"
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
