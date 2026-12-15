import * as XLSXModule from 'xlsx-js-style';
import type { CellStyle, WorkBook, WorkSheet } from 'xlsx-js-style';
import {
  ACCOUNT_NODES,
  computeAllAccountValues,
  extractSummaryMetrics,
} from '../shared/accounts.ts';
import {
  DEFAULT_FISCAL_YEAR,
  DOC_TYPE_LABELS,
  type DocType,
  type RekapResponse,
  type SchoolRecord,
} from '../shared/types.ts';

type XlsxApi = typeof XLSXModule;
const XLSX: XlsxApi =
  (XLSXModule as unknown as { default?: XlsxApi }).default ?? XLSXModule;

function sanitizeFileSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
}

const BORDER_SLATE = { rgb: '94A3B8' };
const BORDER_DARK = { rgb: '1E293B' };
const BORDER_SOFT = { rgb: 'CBD5E1' };

function fullBorder(color = BORDER_SLATE, style: 'thin' | 'medium' = 'thin'): CellStyle['border'] {
  return {
    top: { style, color },
    bottom: { style, color },
    left: { style, color },
    right: { style, color },
  };
}

function headerBorder(isBottomHeader = false): CellStyle['border'] {
  return {
    top: { style: isBottomHeader ? 'thin' : 'medium', color: BORDER_DARK },
    bottom: { style: isBottomHeader ? 'medium' : 'thin', color: BORDER_DARK },
    left: { style: 'thin', color: BORDER_DARK },
    right: { style: 'thin', color: BORDER_DARK },
  };
}

function setCell(
  ws: WorkSheet,
  r: number,
  c: number,
  v: string | number,
  style: CellStyle,
  opts?: { numFmt?: string; formula?: string }
): void {
  const addr = XLSX.utils.encode_cell({ r, c });
  const isNum = typeof v === 'number';
  const cell: Record<string, unknown> = {
    t: isNum ? 'n' : 's',
    v,
    s: opts?.numFmt ? { ...style, numFmt: opts.numFmt } : style,
  };
  if (opts?.numFmt) {
    cell.z = opts.numFmt;
  }
  if (opts?.formula) {
    cell.f = opts.formula;
  }
  ws[addr] = cell as WorkSheet[string];
}

function styleMergedBannerRow(
  ws: WorkSheet,
  r: number,
  colStart: number,
  colEnd: number,
  text: string,
  style: CellStyle
): void {
  for (let c = colStart; c <= colEnd; c++) {
    setCell(ws, r, c, c === colStart ? text : '', style);
  }
  if (!ws['!merges']) ws['!merges'] = [];
  ws['!merges'].push({ s: { r, c: colStart }, e: { r, c: colEnd } });
}

function updateSheetRange(ws: WorkSheet, maxRow: number, maxCol: number): void {
  ws['!ref'] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: maxRow, c: maxCol },
  });
}

// Precompute parent -> direct children map for dynamic SUM formulas
const DIRECT_CHILDREN_MAP = new Map<string, string[]>();
for (const node of ACCOUNT_NODES) {
  if (node.parentId) {
    const list = DIRECT_CHILDREN_MAP.get(node.parentId) ?? [];
    list.push(node.id);
    DIRECT_CHILDREN_MAP.set(node.parentId, list);
  }
}

function buildColFormulaFromRows(colLetter: string, rowNumbers: number[]): string | undefined {
  if (rowNumbers.length === 0) return undefined;
  // Group contiguous runs into ranges like C10:C18 for clean formulas
  const sorted = [...rowNumbers].sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      parts.push(start === prev ? `${colLetter}${start}` : `${colLetter}${start}:${colLetter}${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  parts.push(start === prev ? `${colLetter}${start}` : `${colLetter}${start}:${colLetter}${prev}`);
  return `SUM(${parts.join(',')})`;
}

/**
 * Generates a styled .xlsx workbook matching enty_sekolah format:
 * Columns: KODE REKENING | URAIAN | [NAMA SEKOLAH] | JUMLAH TOTAL
 * Fully compatible with parseSchoolEntryWorkbook().
 */
export function downloadSchoolEntryWorkbook(params: {
  school: SchoolRecord;
  docLabel: string;
  leafValues: Record<string, number>;
  isTemplateOnly: boolean;
  fiscalYear?: number;
}): void {
  const { school, docLabel, leafValues, isTemplateOnly } = params;
  const fiscalYear = params.fiscalYear ?? DEFAULT_FISCAL_YEAR;
  const effectiveLeaf = isTemplateOnly ? {} : leafValues;
  const computed = computeAllAccountValues(effectiveLeaf);
  const summary = extractSummaryMetrics(computed);

  const ws: WorkSheet = {};
  const rowHeights: Array<{ hpt: number }> = [];

  // Row 0 & Row 1: Institutional Title Banner
  const titleBannerStyle: CellStyle = {
    font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '0B1F40' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: fullBorder(BORDER_DARK, 'medium'),
  };
  const subBannerStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'E2E8F0' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: fullBorder(BORDER_SLATE, 'thin'),
  };

  const titleText = isTemplateOnly
    ? `SIAK DISDIKBUD ATAM — TEMPLATE ENTRY ANGGARAN SEKOLAH (TA ${fiscalYear})`
    : `SIAK DISDIKBUD ATAM — LAPORAN ${docLabel.toUpperCase()} (TA ${fiscalYear})`;
  const metaParts = [
    `${school.name.toUpperCase()} (${school.jenjang} ${school.status})`,
    school.npsn ? `NPSN: ${school.npsn}` : '',
    `Dokumen: ${docLabel}`,
    `Tahun Anggaran: ${fiscalYear}`,
  ].filter(Boolean);

  styleMergedBannerRow(ws, 0, 0, 3, titleText, titleBannerStyle);
  rowHeights[0] = { hpt: 28 };

  styleMergedBannerRow(ws, 1, 0, 3, metaParts.join('  |  '), subBannerStyle);
  rowHeights[1] = { hpt: 21 };

  // Row 2: Spacer + Fill instruction note for templates
  const noteText = isTemplateOnly
    ? 'Petunjuk: Isi nominal anggaran pada kolom sekolah yang berwarna biru muda (baris rincian akun), lalu simpan dan unggah melalui tombol Import.'
    : `Diekspor pada ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`;
  styleMergedBannerRow(ws, 2, 0, 3, noteText, {
    font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '475569' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } },
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  });
  rowHeights[2] = { hpt: 18 };

  // Row 3 & Row 4: Table Header (KODE REKENING | URAIAN | [NAMA SEKOLAH] | JUMLAH TOTAL)
  const thPrimaryStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '0284C7' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: headerBorder(false),
  };
  const thSecondaryCenterStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0C4A6E' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'E0F2FE' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: headerBorder(true),
  };
  const thSecondaryLeftStyle: CellStyle = {
    ...thSecondaryCenterStyle,
    alignment: { horizontal: 'left', vertical: 'center' },
  };

  setCell(ws, 3, 0, 'KODE REKENING', thPrimaryStyle);
  setCell(ws, 3, 1, 'URAIAN', thPrimaryStyle);
  setCell(ws, 3, 2, school.name.toUpperCase(), thPrimaryStyle);
  setCell(ws, 3, 3, 'JUMLAH TOTAL', thPrimaryStyle);
  rowHeights[3] = { hpt: 30 };

  setCell(ws, 4, 0, 'KODE', thSecondaryCenterStyle);
  setCell(ws, 4, 1, `${docLabel} — Tahun Anggaran ${fiscalYear}`, thSecondaryLeftStyle);
  setCell(ws, 4, 2, school.kodeUrut, thSecondaryCenterStyle);
  setCell(ws, 4, 3, 1, thSecondaryCenterStyle);
  rowHeights[4] = { hpt: 20 };

  // Map each node id -> 1-based Excel row index for live Excel SUM formulas
  const nodeExcelRow = new Map<string, number>();
  const dataStartRow = 5;
  ACCOUNT_NODES.forEach((node, idx) => {
    nodeExcelRow.set(node.id, dataStartRow + idx + 1); // 1-based Excel row
  });

  // Account rows
  ACCOUNT_NODES.forEach((node, idx) => {
    const r = dataStartRow + idx;
    const excelRow = r + 1;
    const val = isTemplateOnly ? 0 : (computed[node.id] ?? 0);
    const displayCode =
      node.id === '4.1.4.03.03_BANK' || node.id === '4.1.4.03.03_TUNAI' ? '' : node.code;
    const indent =
      node.kind === 'leaf'
        ? '      '
        : node.kind === 'subgroup'
          ? '    '
          : node.level > 0
            ? '  '.repeat(node.level)
            : '';

    const isTopGroup = node.kind === 'group' && (node.id === '4' || node.id === '5');
    const isGroup = node.kind === 'group';
    const isSubgroup = node.kind === 'subgroup';

    const rowBg = isTopGroup
      ? 'CBD5E1'
      : isGroup
        ? 'E2E8F0'
        : isSubgroup
          ? 'F1F5F9'
          : 'FFFFFF';
    const rowBorder = isTopGroup
      ? {
          top: { style: 'medium' as const, color: BORDER_DARK },
          bottom: { style: 'medium' as const, color: BORDER_DARK },
          left: { style: 'thin' as const, color: BORDER_DARK },
          right: { style: 'thin' as const, color: BORDER_DARK },
        }
      : fullBorder(isGroup || isSubgroup ? BORDER_SLATE : BORDER_SOFT, 'thin');

    const baseFont = {
      name: 'Calibri',
      sz: isTopGroup ? 10.5 : 10,
      bold: isGroup || isSubgroup,
      color: { rgb: isGroup ? '0F172A' : isSubgroup ? '1E293B' : '334155' },
    };

    const codeStyle: CellStyle = {
      font: baseFont,
      fill: { patternType: 'solid', fgColor: { rgb: rowBg } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: rowBorder,
    };
    const uraianStyle: CellStyle = {
      font: { ...baseFont, underline: node.id === '5.1.2' },
      fill: { patternType: 'solid', fgColor: { rgb: rowBg } },
      alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
      border: rowBorder,
    };
    const valBg =
      node.kind === 'leaf' ? 'F0F9FF' : rowBg;
    const totalBg =
      node.kind === 'leaf' ? 'F8FAFC' : rowBg;

    const numColCStyle: CellStyle = {
      font: { ...baseFont, color: { rgb: node.kind === 'leaf' ? '0F172A' : baseFont.color.rgb } },
      fill: { patternType: 'solid', fgColor: { rgb: valBg } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: rowBorder,
    };
    const numColDStyle: CellStyle = {
      font: baseFont,
      fill: { patternType: 'solid', fgColor: { rgb: totalBg } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: rowBorder,
    };

    let formulaC: string | undefined;
    if (node.kind !== 'leaf') {
      const children = DIRECT_CHILDREN_MAP.get(node.id) ?? [];
      const childRows = children
        .map((cid) => nodeExcelRow.get(cid))
        .filter((x): x is number => typeof x === 'number');
      formulaC = buildColFormulaFromRows('C', childRows);
    }

    setCell(ws, r, 0, displayCode, codeStyle);
    setCell(ws, r, 1, `${indent}${node.uraian}`, uraianStyle);
    setCell(ws, r, 2, val, numColCStyle, { numFmt: '#,##0.00', formula: formulaC });
    setCell(ws, r, 3, val, numColDStyle, { numFmt: '#,##0.00', formula: `C${excelRow}` });

    const textLen = `${indent}${node.uraian}`.length;
    rowHeights[r] = { hpt: textLen > 95 ? 34 : textLen > 68 ? 26 : 19 };
  });

  // Surplus / Defisit & Sisa Lebih/Kurang rows (matching enty_sekolah.pdf page 10)
  let nextRow = dataStartRow + ACCOUNT_NODES.length;
  const rowPenerimaan = nodeExcelRow.get('4')!;
  const rowBelanja = nodeExcelRow.get('5')!;

  const surplusBorder: CellStyle['border'] = {
    top: { style: 'medium', color: BORDER_DARK },
    bottom: { style: 'thin', color: BORDER_DARK },
    left: { style: 'thin', color: BORDER_DARK },
    right: { style: 'thin', color: BORDER_DARK },
  };
  const silpaBorder: CellStyle['border'] = {
    top: { style: 'thin', color: BORDER_DARK },
    bottom: { style: 'medium', color: BORDER_DARK },
    left: { style: 'thin', color: BORDER_DARK },
    right: { style: 'thin', color: BORDER_DARK },
  };
  const surplusStyleLabel: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'CBD5E1' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: surplusBorder,
  };
  const surplusStyleNum: CellStyle = {
    ...surplusStyleLabel,
    alignment: { horizontal: 'right', vertical: 'center' },
  };

  const surplusExcelRow = nextRow + 1;
  setCell(ws, nextRow, 0, '', surplusStyleLabel);
  setCell(ws, nextRow, 1, 'SURPLUS / DEFISIT', surplusStyleLabel);
  setCell(ws, nextRow, 2, summary.surplusDefisit, surplusStyleNum, {
    numFmt: '#,##0.00',
    formula: `C${rowPenerimaan}-C${rowBelanja}`,
  });
  setCell(ws, nextRow, 3, summary.surplusDefisit, surplusStyleNum, {
    numFmt: '#,##0.00',
    formula: `C${surplusExcelRow}`,
  });
  rowHeights[nextRow] = { hpt: 22 };
  nextRow++;

  const silpaStyleLabel: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'E2E8F0' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: silpaBorder,
  };
  const silpaStyleNum: CellStyle = {
    ...silpaStyleLabel,
    alignment: { horizontal: 'right', vertical: 'center' },
  };
  const silpaExcelRow = nextRow + 1;
  setCell(ws, nextRow, 0, '', silpaStyleLabel);
  setCell(ws, nextRow, 1, 'SISA LEBIH/KURANG PEMBIAYAAN TAHUN BERKENAAN', silpaStyleLabel);
  setCell(ws, nextRow, 2, summary.surplusDefisit, silpaStyleNum, {
    numFmt: '#,##0.00',
    formula: `C${surplusExcelRow}`,
  });
  setCell(ws, nextRow, 3, summary.surplusDefisit, silpaStyleNum, {
    numFmt: '#,##0.00',
    formula: `C${silpaExcelRow}`,
  });
  rowHeights[nextRow] = { hpt: 22 };
  nextRow++;

  // Spacer row
  rowHeights[nextRow] = { hpt: 12 };
  nextRow++;

  // Ringkasan Kategori Belanja & Penerimaan (bordered box)
  const sumHeaderStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '0B1F40' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: fullBorder(BORDER_DARK, 'thin'),
  };
  setCell(ws, nextRow, 1, 'RINGKASAN ANGGARAN / REALISASI SEKOLAH', sumHeaderStyle);
  setCell(ws, nextRow, 2, 'JUMLAH (Rp)', {
    ...sumHeaderStyle,
    alignment: { horizontal: 'right', vertical: 'center' },
  });
  rowHeights[nextRow] = { hpt: 22 };
  nextRow++;

  const rowDak = nodeExcelRow.get('4.1.4.19')!;
  const rowBarjas = nodeExcelRow.get('5.1.2')!;
  const rowModalPeralatan = nodeExcelRow.get('5.2.02')!;
  const rowModalJalan = nodeExcelRow.get('5.2.04')!;
  const rowModalAset = nodeExcelRow.get('5.2.05')!;

  const summaryRows: Array<{ label: string; val: number; formula: string; highlight?: boolean }> = [
    { label: 'DAK NON FISIK', val: summary.dakNonFisik, formula: `C${rowDak}` },
    { label: 'BARJAS (BELANJA BARANG DAN JASA)', val: summary.barangJasa, formula: `C${rowBarjas}` },
    { label: 'MODAL PERALATAN MESIN', val: summary.modalPeralatanMesin, formula: `C${rowModalPeralatan}` },
    { label: 'MODAL JALAN, IRIGASI DAN JARINGAN', val: summary.modalJalanIrigasi, formula: `C${rowModalJalan}` },
    { label: 'MODAL ASET TETAP LAINNYA', val: summary.modalAsetLainnya, formula: `C${rowModalAset}` },
    { label: 'TOTAL BELANJA', val: summary.totalBelanja, formula: `C${rowBelanja}`, highlight: true },
  ];

  for (const item of summaryRows) {
    const labelStyle: CellStyle = {
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: item.highlight ? '0C4A6E' : '0F172A' } },
      fill: { patternType: 'solid', fgColor: { rgb: item.highlight ? 'E0F2FE' : 'F8FAFC' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: fullBorder(item.highlight ? BORDER_DARK : BORDER_SLATE, 'thin'),
    };
    const numStyle: CellStyle = {
      ...labelStyle,
      alignment: { horizontal: 'right', vertical: 'center' },
    };
    setCell(ws, nextRow, 1, item.label, labelStyle);
    setCell(ws, nextRow, 2, item.val, numStyle, { numFmt: '#,##0.00', formula: item.formula });
    rowHeights[nextRow] = { hpt: 20 };
    nextRow++;
  }

  // Spacer row
  rowHeights[nextRow] = { hpt: 14 };
  nextRow++;

  // Signature Block (bordered/clean 3-column layout)
  const sigHeaderStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'F1F5F9' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: {
      top: { style: 'thin', color: BORDER_SLATE },
      left: { style: 'thin', color: BORDER_SLATE },
      right: { style: 'thin', color: BORDER_SLATE },
    },
  };
  const sigSpaceStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10 },
    fill: { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: {
      left: { style: 'thin', color: BORDER_SLATE },
      right: { style: 'thin', color: BORDER_SLATE },
    },
  };
  const sigNameStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, underline: true, color: { rgb: '0F172A' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: {
      bottom: { style: 'thin', color: BORDER_SLATE },
      left: { style: 'thin', color: BORDER_SLATE },
      right: { style: 'thin', color: BORDER_SLATE },
    },
  };

  setCell(ws, nextRow, 0, 'PENGAWAS', sigHeaderStyle);
  setCell(ws, nextRow, 1, 'Mengetahui : Komite Sekolah', sigHeaderStyle);
  setCell(ws, nextRow, 2, 'Kepala Sekolah', sigHeaderStyle);
  rowHeights[nextRow] = { hpt: 22 };
  nextRow++;

  setCell(ws, nextRow, 0, '', sigSpaceStyle);
  setCell(ws, nextRow, 1, '', sigSpaceStyle);
  setCell(ws, nextRow, 2, '', sigSpaceStyle);
  rowHeights[nextRow] = { hpt: 44 };
  nextRow++;

  setCell(ws, nextRow, 0, school.pengawas || '( .................................... )', sigNameStyle);
  setCell(ws, nextRow, 1, school.komiteSekolah || '( .................................... )', sigNameStyle);
  setCell(ws, nextRow, 2, school.kepalaSekolah || '( .................................... )', sigNameStyle);
  rowHeights[nextRow] = { hpt: 22 };

  ws['!cols'] = [
    { wch: 24 },
    { wch: 74 },
    { wch: 28 },
    { wch: 22 },
  ];
  ws['!rows'] = rowHeights;
  updateSheetRange(ws, nextRow, 3);

  const wb: WorkBook = XLSX.utils.book_new();
  const sheetTitle = isTemplateOnly ? 'TEMPLATE_ENTRY' : docLabel.slice(0, 30);
  XLSX.utils.book_append_sheet(wb, ws, sheetTitle);

  const prefix = isTemplateOnly ? 'template_entry' : sanitizeFileSlug(docLabel);
  const fileName = `${prefix}_${sanitizeFileSlug(school.name)}_ta${fiscalYear}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

function parseLocalizedNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-') return 0;

  // Handle Indonesian "1.234.567,89" vs US "1,234,567.89" vs plain "1234567"
  const hasComma = trimmed.includes(',');
  const hasDot = trimmed.includes('.');
  let normalized = trimmed.replace(/\s+/g, '');

  if (hasComma && hasDot) {
    if (trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = normalized.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = normalized.replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (hasDot) {
    const parts = normalized.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3)) {
      normalized = normalized.replace(/\./g, '');
    }
  }

  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function normalizeLabel(s: string): string {
  return s
    .toLowerCase()
    .replace(/tahun\s+20\d{2}/g, 'tahun')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const LEAF_NODES = ACCOUNT_NODES.filter((n) => n.kind === 'leaf');
const LEAF_BY_CODE = new Map<string, (typeof LEAF_NODES)[number][]>();
const LEAF_BY_URAIAN = new Map<string, (typeof LEAF_NODES)[number]>();

for (const node of LEAF_NODES) {
  const cleanCode = node.code.replace(/\s+/g, '');
  const list = LEAF_BY_CODE.get(cleanCode) ?? [];
  list.push(node);
  LEAF_BY_CODE.set(cleanCode, list);
  LEAF_BY_URAIAN.set(normalizeLabel(node.uraian), node);
}

export interface ImportResult {
  values: Record<string, number>;
  matchedRows: number;
  nonZeroRows: number;
  warnings: string[];
}

export async function parseSchoolEntryWorkbook(file: File): Promise<ImportResult> {
  const MAX_SIZE = 5 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    throw new Error('Ukuran file melebihi batas maksimal 5 MB.');
  }

  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellFormula: false, cellHTML: false });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File tidak memiliki lembar kerja (sheet).');
  }

  const ws = wb.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<Array<unknown>>(ws, { header: 1, raw: true, defval: '' });

  // Locate header row to identify column indices (KODE REKENING, URAIAN, value column)
  let codeCol = 0;
  let uraianCol = 1;
  let valCol = 2;
  let startRow = 0;

  for (let r = 0; r < Math.min(matrix.length, 15); r++) {
    const row = matrix[r] || [];
    const upper = row.map((c) => String(c ?? '').trim().toUpperCase());
    const idxCode = upper.findIndex((t) => t.includes('KODE REKENING') || t === 'KODE');
    const idxUraian = upper.findIndex((t) => t.includes('URAIAN'));
    if (idxCode !== -1 || idxUraian !== -1) {
      codeCol = idxCode !== -1 ? idxCode : 0;
      uraianCol = idxUraian !== -1 ? idxUraian : codeCol + 1;
      valCol = uraianCol + 1;
      startRow = r + 1;
      break;
    }
  }

  const parsedValues: Record<string, number> = {};
  const warnings: string[] = [];
  let matchedRows = 0;
  let nonZeroRows = 0;

  for (let r = startRow; r < matrix.length; r++) {
    const row = matrix[r] || [];
    const rawCode = String(row[codeCol] ?? '').replace(/\s+/g, '');
    const rawUraian = String(row[uraianCol] ?? '').trim();
    if (!rawCode && !rawUraian) continue;

    // Stop before footer summary / signature block
    const upperUraian = rawUraian.toUpperCase();
    if (
      upperUraian === 'SURPLUS / DEFISIT' ||
      upperUraian === 'BARJAS' ||
      upperUraian === 'RINGKASAN ANGGARAN / REALISASI SEKOLAH' ||
      upperUraian === 'PENGAWAS'
    ) {
      break;
    }

    if (rawCode && !LEAF_BY_CODE.has(rawCode)) {
      continue;
    }

    const normUraian = normalizeLabel(rawUraian);
    let matchedNode = LEAF_BY_URAIAN.get(normUraian);

    if (!matchedNode && rawCode) {
      const candidates = LEAF_BY_CODE.get(rawCode);
      if (candidates && candidates.length === 1) {
        matchedNode = candidates[0];
      } else if (candidates && candidates.length > 1) {
        if (normUraian.includes('bank')) {
          matchedNode = candidates.find((c) => c.id === '4.1.4.03.03_BANK');
        } else if (normUraian.includes('tunai')) {
          matchedNode = candidates.find((c) => c.id === '4.1.4.03.03_TUNAI');
        } else {
          matchedNode = candidates.find((c) => c.id === '4.1.4.03.03');
        }
      }
    }

    if (!matchedNode) continue;

    const rawVal = row[valCol];
    const parsedNum = parseLocalizedNumber(rawVal);
    if (parsedNum === null) {
      warnings.push(`Baris ${r + 1} (${matchedNode.uraian}): format angka tidak valid, dilewati.`);
      continue;
    }
    if (parsedNum < 0) {
      warnings.push(`Baris ${r + 1} (${matchedNode.uraian}): nilai negatif tidak diizinkan, dilewati.`);
      continue;
    }

    const rounded = Math.round(parsedNum * 100) / 100;
    parsedValues[matchedNode.id] = rounded;
    matchedRows++;
    if (rounded > 0) nonZeroRows++;
  }

  if (matchedRows === 0) {
    throw new Error(
      'Tidak ada baris kode rekening yang cocok. Pastikan file berasal dari Template Entry Sekolah.'
    );
  }

  return {
    values: parsedValues,
    matchedRows,
    nonZeroRows,
    warnings: warnings.slice(0, 10),
  };
}

/**
 * Generates a styled .xlsx workbook for Dinas Rekap Matrix matching REKAP SD/SMP PDFs
 */
export function downloadDinasRekapWorkbook(rekap: RekapResponse): void {
  const fiscalYear = rekap.fiscalYear ?? DEFAULT_FISCAL_YEAR;
  const titleLabel =
    rekap.subType === 'total'
      ? rekap.module === 'rka'
        ? 'REKAP KESELURUHAN RKA (RKA MURNI + RKA KINERJA)'
        : 'REKAP KESELURUHAN LRA (SEMESTER 1 + SEMESTER 2 + KINERJA)'
      : `REKAP ${DOC_TYPE_LABELS[rekap.subType as DocType].toUpperCase()}`;

  const groupLabel = `${rekap.jenjang} ${rekap.status}`;
  const totalCols = 2 + rekap.schools.length + 1;
  const lastCol = totalCols - 1;

  const ws: WorkSheet = {};
  const rowHeights: Array<{ hpt: number }> = [];

  // Title Banner (rows 0..1)
  const bannerStyle: CellStyle = {
    font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '0B1F40' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: fullBorder(BORDER_DARK, 'medium'),
  };
  const subBannerStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'E2E8F0' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: fullBorder(BORDER_SLATE, 'thin'),
  };

  styleMergedBannerRow(
    ws,
    0,
    0,
    lastCol,
    `SIAK DISDIKBUD ATAM — ${titleLabel} (${groupLabel})`,
    bannerStyle
  );
  rowHeights[0] = { hpt: 28 };

  styleMergedBannerRow(
    ws,
    1,
    0,
    lastCol,
    `Tahun Anggaran: ${fiscalYear}  |  Jenjang & Status: ${groupLabel}  |  Sekolah Sinkron: ${rekap.syncedCount} dari ${rekap.totalSchoolsCount} Sekolah`,
    subBannerStyle
  );
  rowHeights[1] = { hpt: 20 };

  rowHeights[2] = { hpt: 10 };

  // Table Header Row 3 & Row 4
  const thSkyStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '0284C7' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: headerBorder(false),
  };
  const thSchoolStyle: CellStyle = {
    font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '0F172A' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'FEF08A' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: headerBorder(false),
  };
  const thTotalStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '0B1F40' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: headerBorder(false),
  };

  const thSubSkyStyle: CellStyle = {
    font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '0C4A6E' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'E0F2FE' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: headerBorder(true),
  };
  const thSubSchoolStyle: CellStyle = {
    font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '713F12' } },
    fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: headerBorder(true),
  };

  setCell(ws, 3, 0, 'KODE REKENING', thSkyStyle);
  setCell(ws, 3, 1, 'URAIAN', thSkyStyle);
  setCell(ws, 4, 0, 'KODE', thSubSkyStyle);
  setCell(ws, 4, 1, `${titleLabel} — ${groupLabel} (TA ${fiscalYear})`, {
    ...thSubSkyStyle,
    alignment: { horizontal: 'left', vertical: 'center' },
  });

  rekap.schools.forEach((s, idx) => {
    setCell(ws, 3, 2 + idx, s.name, thSchoolStyle);
    setCell(ws, 4, 2 + idx, s.kodeUrut, thSubSchoolStyle);
  });

  setCell(ws, 3, lastCol, 'JUMLAH TOTAL', thTotalStyle);
  setCell(ws, 4, lastCol, rekap.schools.length, thSubSkyStyle);
  rowHeights[3] = { hpt: 44 };
  rowHeights[4] = { hpt: 20 };

  const dataStartRow = 5;
  ACCOUNT_NODES.forEach((node, idx) => {
    const r = dataStartRow + idx;
    const displayCode =
      node.id === '4.1.4.03.03_BANK' || node.id === '4.1.4.03.03_TUNAI' ? '4.1.4.03.03' : node.code;
    const indent =
      node.kind === 'leaf'
        ? '      '
        : node.kind === 'subgroup'
          ? '    '
          : node.level > 0
            ? '  '.repeat(node.level)
            : '';

    const isTopGroup = node.kind === 'group' && (node.id === '4' || node.id === '5');
    const isGroup = node.kind === 'group';
    const isSubgroup = node.kind === 'subgroup';

    const rowBg = isTopGroup
      ? 'CBD5E1'
      : isGroup
        ? 'E2E8F0'
        : isSubgroup
          ? 'F1F5F9'
          : idx % 2 === 0
            ? 'FFFFFF'
            : 'F8FAFC';

    const totalColBg = isTopGroup
      ? '94A3B8'
      : isGroup || isSubgroup
        ? 'BAE6FD'
        : 'EFF6FF';

    const rowBorder = isTopGroup
      ? {
          top: { style: 'medium' as const, color: BORDER_DARK },
          bottom: { style: 'medium' as const, color: BORDER_DARK },
          left: { style: 'thin' as const, color: BORDER_DARK },
          right: { style: 'thin' as const, color: BORDER_DARK },
        }
      : fullBorder(isGroup || isSubgroup ? BORDER_SLATE : BORDER_SOFT, 'thin');

    const fontBase = {
      name: 'Calibri',
      sz: isTopGroup ? 10.5 : 10,
      bold: isGroup || isSubgroup,
      color: { rgb: isGroup ? '0F172A' : isSubgroup ? '1E293B' : '334155' },
    };

    setCell(ws, r, 0, displayCode, {
      font: fontBase,
      fill: { patternType: 'solid', fgColor: { rgb: rowBg } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: rowBorder,
    });
    setCell(ws, r, 1, `${indent}${node.uraian}`, {
      font: { ...fontBase, underline: node.id === '5.1.2' },
      fill: { patternType: 'solid', fgColor: { rgb: rowBg } },
      alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
      border: rowBorder,
    });

    const numStyle: CellStyle = {
      font: fontBase,
      fill: { patternType: 'solid', fgColor: { rgb: rowBg } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: rowBorder,
    };
    const totalNumStyle: CellStyle = {
      font: { ...fontBase, bold: true, color: { rgb: '0F172A' } },
      fill: { patternType: 'solid', fgColor: { rgb: totalColBg } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: rowBorder,
    };

    rekap.schools.forEach((s, sIdx) => {
      setCell(ws, r, 2 + sIdx, s.computedValues[node.id] ?? 0, numStyle, { numFmt: '#,##0.00' });
    });
    setCell(ws, r, lastCol, rekap.grandTotal[node.id] ?? 0, totalNumStyle, { numFmt: '#,##0.00' });

    const textLen = `${indent}${node.uraian}`.length;
    rowHeights[r] = { hpt: textLen > 90 ? 32 : textLen > 62 ? 25 : 19 };
  });

  // Surplus / Defisit footer row
  const surplusRow = dataStartRow + ACCOUNT_NODES.length;
  const footerBorder: CellStyle['border'] = {
    top: { style: 'medium', color: BORDER_DARK },
    bottom: { style: 'medium', color: BORDER_DARK },
    left: { style: 'thin', color: BORDER_DARK },
    right: { style: 'thin', color: BORDER_DARK },
  };
  const footerLabelStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '0F172A' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: footerBorder,
  };
  const footerNumStyle: CellStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '1E293B' } },
    alignment: { horizontal: 'right', vertical: 'center' },
    border: footerBorder,
  };

  setCell(ws, surplusRow, 0, '', footerLabelStyle);
  setCell(ws, surplusRow, 1, 'SURPLUS / DEFISIT (PENERIMAAN - BELANJA)', footerLabelStyle);
  rekap.schools.forEach((s, sIdx) => {
    setCell(ws, surplusRow, 2 + sIdx, s.summary.surplusDefisit, footerNumStyle, {
      numFmt: '#,##0.00',
    });
  });
  setCell(ws, surplusRow, lastCol, rekap.grandSummary.surplusDefisit, footerNumStyle, {
    numFmt: '#,##0.00',
  });
  rowHeights[surplusRow] = { hpt: 23 };

  ws['!cols'] = [
    { wch: 22 },
    { wch: 62 },
    ...rekap.schools.map(() => ({ wch: 20 })),
    { wch: 22 },
  ];
  ws['!rows'] = rowHeights;
  updateSheetRange(ws, surplusRow, lastCol);

  const wb: WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `${rekap.jenjang}_${rekap.status}`.slice(0, 31));

  const subSlug = rekap.subType === 'total' ? `${rekap.module}_total` : rekap.subType;
  XLSX.writeFile(
    wb,
    `rekap_${subSlug}_${rekap.jenjang.toLowerCase()}_${rekap.status.toLowerCase()}_ta${fiscalYear}.xlsx`
  );
}

function safeExcelCell(text: string | undefined): string {
  const s = (text || '').trim();
  if (!s) return '';
  return /^[=+\-@]/.test(s) ? `'${s}` : s;
}

/**
 * Generates a styled multi-sheet .xlsx workbook containing all school client login accounts
 */
export function downloadSchoolLoginsWorkbook(
  schools: Array<SchoolRecord & { hasPassword?: boolean }>,
  sessionPasswords: Record<string, string> = {}
): void {
  const sorted = [...schools].sort((a, b) => {
    if (a.jenjang !== b.jenjang) return a.jenjang.localeCompare(b.jenjang);
    if (a.status !== b.status) return a.status.localeCompare(b.status);
    return a.kodeUrut - b.kodeUrut || a.name.localeCompare(b.name);
  });

  const exportDate = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const buildSheet = (items: Array<SchoolRecord & { hasPassword?: boolean }>, sheetTitle: string) => {
    const ws: WorkSheet = {};
    const rowHeights: Array<{ hpt: number }> = [];
    const lastCol = 9;

    // Banner rows (0..1)
    styleMergedBannerRow(
      ws,
      0,
      0,
      lastCol,
      `SIAK DISDIKBUD ATAM — DAFTAR AKUN LOGIN CLIENT (${sheetTitle.toUpperCase()})`,
      {
        font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: 'FFFFFF' } },
        fill: { patternType: 'solid', fgColor: { rgb: '0B1F40' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: fullBorder(BORDER_DARK, 'medium'),
      }
    );
    rowHeights[0] = { hpt: 28 };

    styleMergedBannerRow(
      ws,
      1,
      0,
      lastCol,
      `Dinas Pendidikan dan Kebudayaan  |  Total Data: ${items.length} Sekolah  |  Diunduh: ${exportDate}`,
      {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        fill: { patternType: 'solid', fgColor: { rgb: 'E2E8F0' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: fullBorder(BORDER_SLATE, 'thin'),
      }
    );
    rowHeights[1] = { hpt: 20 };

    rowHeights[2] = { hpt: 8 };

    const headers = [
      'No Urut',
      'Nama Sekolah',
      'Jenjang',
      'Status',
      'Username Client',
      'Password Login',
      'Status Akun',
      'Kepala Sekolah',
      'Komite Sekolah',
      'Pengawas',
    ];
    const headerStyle: CellStyle = {
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
      fill: { patternType: 'solid', fgColor: { rgb: '0284C7' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      border: headerBorder(true),
    };
    headers.forEach((h, c) => setCell(ws, 3, c, h, headerStyle));
    rowHeights[3] = { hpt: 28 };

    items.forEach((s, idx) => {
      const r = 4 + idx;
      const isAlt = idx % 2 === 1;
      const bg = isAlt ? 'F8FAFC' : 'FFFFFF';
      const isActive = s.active && (s.hasPassword || Boolean(sessionPasswords[s.id]));
      const pw =
        sessionPasswords[s.id] ??
        (s.hasPassword ? '(Terenkripsi - gunakan Reset jika lupa)' : 'Belum diatur');

      const centerStyle: CellStyle = {
        font: { name: 'Calibri', sz: 10, color: { rgb: '1E293B' } },
        fill: { patternType: 'solid', fgColor: { rgb: bg } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: fullBorder(BORDER_SOFT, 'thin'),
      };
      const leftStyle: CellStyle = {
        ...centerStyle,
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
      };
      const credStyle: CellStyle = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        fill: { patternType: 'solid', fgColor: { rgb: isAlt ? 'F1F5F9' : 'F8FAFC' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: fullBorder(BORDER_SOFT, 'thin'),
      };
      const statusBadgeStyle: CellStyle = {
        font: {
          name: 'Calibri',
          sz: 9.5,
          bold: true,
          color: { rgb: isActive ? '166534' : '92400E' },
        },
        fill: { patternType: 'solid', fgColor: { rgb: isActive ? 'DCFCE7' : 'FEF3C7' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: fullBorder(BORDER_SOFT, 'thin'),
      };

      setCell(ws, r, 0, s.kodeUrut, centerStyle);
      setCell(ws, r, 1, safeExcelCell(s.name), {
        ...leftStyle,
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      });
      setCell(ws, r, 2, s.jenjang, centerStyle);
      setCell(ws, r, 3, s.status, centerStyle);
      setCell(ws, r, 4, safeExcelCell(s.username), credStyle);
      setCell(ws, r, 5, safeExcelCell(pw), credStyle);
      setCell(ws, r, 6, isActive ? 'Aktif' : 'Belum Diaktifkan', statusBadgeStyle);
      setCell(ws, r, 7, safeExcelCell(s.kepalaSekolah) || '-', leftStyle);
      setCell(ws, r, 8, safeExcelCell(s.komiteSekolah) || '-', leftStyle);
      setCell(ws, r, 9, safeExcelCell(s.pengawas) || '-', leftStyle);

      rowHeights[r] = { hpt: 21 };
    });

    ws['!cols'] = [
      { wch: 10 },
      { wch: 42 },
      { wch: 10 },
      { wch: 10 },
      { wch: 20 },
      { wch: 30 },
      { wch: 18 },
      { wch: 24 },
      { wch: 24 },
      { wch: 24 },
    ];
    ws['!rows'] = rowHeights;
    updateSheetRange(ws, Math.max(3, 3 + items.length), lastCol);
    return ws;
  };

  const wb: WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildSheet(sorted, 'Semua Sekolah'), 'Semua Sekolah');

  const groups: Array<{ label: string; jenjang: 'SD' | 'SMP'; status: 'NEGERI' | 'SWASTA' }> = [
    { label: 'SD Negeri', jenjang: 'SD', status: 'NEGERI' },
    { label: 'SD Swasta', jenjang: 'SD', status: 'SWASTA' },
    { label: 'SMP Negeri', jenjang: 'SMP', status: 'NEGERI' },
    { label: 'SMP Swasta', jenjang: 'SMP', status: 'SWASTA' },
  ];

  for (const g of groups) {
    const sub = sorted.filter((s) => s.jenjang === g.jenjang && s.status === g.status);
    if (sub.length > 0) {
      XLSX.utils.book_append_sheet(wb, buildSheet(sub, g.label), g.label);
    }
  }

  XLSX.writeFile(wb, 'daftar_login_sekolah_sd_smp.xlsx');
}
