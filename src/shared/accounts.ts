import type { ClientSummaryMetrics } from './types.ts';

export type AccountRowKind = 'group' | 'subgroup' | 'leaf' | 'summary';

export interface AccountNode {
  id: string;
  code: string;
  uraian: string;
  kind: AccountRowKind;
  level: number;
  parentId: string | null;
  category?: 'penerimaan' | 'dak' | 'barjas' | 'modal_peralatan' | 'modal_jalan' | 'modal_aset_lainnya';
}

const RAW_NODES: Array<Omit<AccountNode, 'level'>> = [
  // ================= PENERIMAAN =================
  { id: '4', code: '4', uraian: 'PENERIMAAN', kind: 'group', parentId: null, category: 'penerimaan' },
  { id: '4.1', code: '4.1', uraian: 'PENERIMAAN TRIWULAN …..', kind: 'group', parentId: '4', category: 'penerimaan' },
  { id: '4.1.4', code: '4.1.4', uraian: 'Lain-lain PAD Yang Sah', kind: 'group', parentId: '4.1', category: 'penerimaan' },
  { id: '4.1.4.03', code: '4.1.4.03', uraian: 'Penerimaan Jasa Giro', kind: 'subgroup', parentId: '4.1.4', category: 'penerimaan' },
  { id: '4.1.4.03.02', code: '4.1.4.03.02', uraian: 'Jasa Giro Bendahara bos', kind: 'leaf', parentId: '4.1.4.03', category: 'penerimaan' },
  { id: '4.1.4.03.03', code: '4.1.4.03.03', uraian: 'Jasa Giro Bendahara bos tahun sebelumnya', kind: 'leaf', parentId: '4.1.4.03', category: 'penerimaan' },
  { id: '4.1.4.03.03_BANK', code: '4.1.4.03.03', uraian: 'Saldo Awal Tahun Bank', kind: 'leaf', parentId: '4.1.4.03', category: 'penerimaan' },
  { id: '4.1.4.03.03_TUNAI', code: '4.1.4.03.03', uraian: 'Saldo Awal Tahun Tunai', kind: 'leaf', parentId: '4.1.4.03', category: 'penerimaan' },
  { id: '4.1.4.19', code: '4.1.4.19', uraian: 'DAK Non Fisik', kind: 'subgroup', parentId: '4.1.4', category: 'dak' },
  { id: '4.1.4.19.01', code: '4.1.4.19.01', uraian: 'DAK Non Fisik', kind: 'leaf', parentId: '4.1.4.19', category: 'dak' },

  // ================= BELANJA =================
  { id: '5', code: '5', uraian: 'BELANJA', kind: 'group', parentId: null },
  { id: '5.1', code: '5.1', uraian: 'BELANJA OPERASI', kind: 'group', parentId: '5', category: 'barjas' },
  { id: '5.1.2', code: '5.1.2', uraian: 'Belanja Barang dan Jasa', kind: 'group', parentId: '5.1', category: 'barjas' },

  // Belanja Bahan
  { id: '5.1.02.01.01_BAHAN', code: '5.1.02.01.01', uraian: 'Belanja Bahan', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.01.01.0001', code: '5.1.02.01.01.0001', uraian: 'Belanja Bahan-Bahan Bangunan dan Konstruksi', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0002', code: '5.1.02.01.01.0002', uraian: 'Belanja Bahan-Bahan Kimia', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0004', code: '5.1.02.01.01.0004', uraian: 'Belanja Bahan-Bahan Bakar dan Pelumas', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0005', code: '5.1.02.01.01.0005', uraian: 'Belanja Bahan-Bahan Baku Praktek KBM', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0008', code: '5.1.02.01.01.0008', uraian: 'Belanja Bahan-Bahan/Bibit Tanaman', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0009', code: '5.1.02.01.01.0009', uraian: 'Belanja Bahan-Isi Tabung Pemadam Kebakaran', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0010', code: '5.1.02.01.01.0010', uraian: 'Belanja Bahan-Isi Tabung Gas', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0011', code: '5.1.02.01.01.0011', uraian: 'Belanja Bahan-Bahan/Bibit Ternak/Bibit Ikan', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },
  { id: '5.1.02.01.01.0012', code: '5.1.02.01.01.0012', uraian: 'Belanja Bahan-Bahan Lainnya', kind: 'leaf', parentId: '5.1.02.01.01_BAHAN', category: 'barjas' },

  // Belanja Suku Cadang
  { id: '5.1.02.01.01_SUKUCADANG', code: '5.1.02.01.01', uraian: 'Belanja Suku Cadang', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.01.01.0013', code: '5.1.02.01.01.0013', uraian: 'Belanja Suku Cadang-Suku Cadang Alat Angkutan', kind: 'leaf', parentId: '5.1.02.01.01_SUKUCADANG', category: 'barjas' },
  { id: '5.1.02.01.01.0016', code: '5.1.02.01.01.0016', uraian: 'Belanja Suku Cadang-Suku Cadang Alat Laboratorium', kind: 'leaf', parentId: '5.1.02.01.01_SUKUCADANG', category: 'barjas' },
  { id: '5.1.02.01.01.0017', code: '5.1.02.01.01.0017', uraian: 'Belanja Suku Cadang-Suku Cadang Alat Pemancar', kind: 'leaf', parentId: '5.1.02.01.01_SUKUCADANG', category: 'barjas' },
  { id: '5.1.02.01.01.0018', code: '5.1.02.01.01.0018', uraian: 'Belanja Suku Cadang-Suku Cadang Alat Studio dan Komunikasi', kind: 'leaf', parentId: '5.1.02.01.01_SUKUCADANG', category: 'barjas' },
  { id: '5.1.02.01.01.0019', code: '5.1.02.01.01.0019', uraian: 'Belanja Suku Cadang-Suku Cadang Alat Pertanian', kind: 'leaf', parentId: '5.1.02.01.01_SUKUCADANG', category: 'barjas' },
  { id: '5.1.02.01.01.0020', code: '5.1.02.01.01.0020', uraian: 'Belanja Suku Cadang-Suku Cadang Alat Bengkel', kind: 'leaf', parentId: '5.1.02.01.01_SUKUCADANG', category: 'barjas' },

  // Belanja Alat/Bahan untuk Kegiatan Kantor
  { id: '5.1.02.01.01_KANTOR', code: '5.1.02.01.01', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.01.01.0024', code: '5.1.02.01.01.0024', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0025', code: '5.1.02.01.01.0025', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor- Kertas dan Cover', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0026', code: '5.1.02.01.01.0026', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor- Bahan Cetak dan Penggandaan', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0027', code: '5.1.02.01.01.0027', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Benda Pos', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0029', code: '5.1.02.01.01.0029', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Komputer', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0030', code: '5.1.02.01.01.0030', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Perabot Kantor', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0031', code: '5.1.02.01.01.0031', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Listrik', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0032', code: '5.1.02.01.01.0032', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Perlengkapan Dinas', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0034', code: '5.1.02.01.01.0034', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor- Perlengkapan Pendukung Olahraga', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0035', code: '5.1.02.01.01.0035', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor- Suvenir/Cendera Mata', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.01.01.0036', code: '5.1.02.01.01.0036', uraian: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat/Bahan untuk Kegiatan Kantor Lainnya', kind: 'leaf', parentId: '5.1.02.01.01_KANTOR', category: 'barjas' },

  // Belanja Obat/ natura dan pakan
  { id: '5.1.02.01.01_OBAT', code: '5.1.02.01.01', uraian: 'Belanja Obat/ natura dan pakan', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.01.01.0037', code: '5.1.02.01.01.0037', uraian: 'Belanja Obat-Obat-Obatan', kind: 'leaf', parentId: '5.1.02.01.01_OBAT', category: 'barjas' },
  { id: '5.1.02.01.01.0043', code: '5.1.02.01.01.0043', uraian: 'Belanja Natura dan Pakan-Natura', kind: 'leaf', parentId: '5.1.02.01.01_OBAT', category: 'barjas' },
  { id: '5.1.02.01.01.0045', code: '5.1.02.01.01.0045', uraian: 'Belanja Natura dan Pakan-Natura dan Pakan Lainnya', kind: 'leaf', parentId: '5.1.02.01.01_OBAT', category: 'barjas' },

  // Belanja Makanan dan Minuman
  { id: '5.1.02.01.01_MAKAN', code: '5.1.02.01.01', uraian: 'Belanja Makanan dan Minuman', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.01.01.0052', code: '5.1.02.01.01.0052', uraian: 'Belanja Makanan dan Minuman Rapat', kind: 'leaf', parentId: '5.1.02.01.01_MAKAN', category: 'barjas' },
  { id: '5.1.02.01.01.0053', code: '5.1.02.01.01.0053', uraian: 'Belanja Makanan dan Minuman Jamuan Tamu', kind: 'leaf', parentId: '5.1.02.01.01_MAKAN', category: 'barjas' },
  { id: '5.1.02.01.01.0055', code: '5.1.02.01.01.0055', uraian: 'Belanja Makanan dan Minuman pada Fasilitas Pelayanan Urusan Pendidikan', kind: 'leaf', parentId: '5.1.02.01.01_MAKAN', category: 'barjas' },

  // Belanja Pakaian
  { id: '5.1.02.01.01_PAKAIAN', code: '5.1.02.01.01', uraian: 'Belanja Pakaian', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.01.01.0064', code: '5.1.02.01.01.0064', uraian: 'Belanja Pakaian Dinas Lapangan (PDL)', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0066', code: '5.1.02.01.01.0066', uraian: 'Belanja Pakaian Dinas Upacara (PDU)', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0067', code: '5.1.02.01.01.0067', uraian: 'Belanja Pakaian Penyelamatan', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0069', code: '5.1.02.01.01.0069', uraian: 'Belanja Pakaian Teknik', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0071', code: '5.1.02.01.01.0071', uraian: 'Belanja Pakaian Kerja Laboratorium', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0072', code: '5.1.02.01.01.0072', uraian: 'Belanja Pakaian Kerja Bengkel', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0074', code: '5.1.02.01.01.0074', uraian: 'Belanja Pakaian Adat Daerah', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0075', code: '5.1.02.01.01.0075', uraian: 'Belanja Pakaian Batik Tradisional', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0076', code: '5.1.02.01.01.0076', uraian: 'Belanja Pakaian Olahraga', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },
  { id: '5.1.02.01.01.0077', code: '5.1.02.01.01.0077', uraian: 'Belanja Pakaian Paskibraka', kind: 'leaf', parentId: '5.1.02.01.01_PAKAIAN', category: 'barjas' },

  // Belanja Komponen
  { id: '5.1.02.01.02', code: '5.1.02.01.02', uraian: 'Belanja Komponen', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.01.02.0003', code: '5.1.02.01.02.0003', uraian: 'Belanja Komponen-Komponen Peralatan', kind: 'leaf', parentId: '5.1.02.01.02', category: 'barjas' },

  // Belanja Honorarium
  { id: '5.1.02.02.01_HONOR', code: '5.1.02.02.01', uraian: 'Belanja Honorarium', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.01.0003', code: '5.1.02.02.01.0003', uraian: 'Honorarium Narasumber atau Pembahas, Moderator, Pembawa Acara, dan Panitia', kind: 'leaf', parentId: '5.1.02.02.01_HONOR', category: 'barjas' },
  { id: '5.1.02.02.01.0004', code: '5.1.02.02.01.0004', uraian: 'Honorarium Tim Pelaksana Kegiatan dan Sekretariat Tim Pelaksana Kegiatan', kind: 'leaf', parentId: '5.1.02.02.01_HONOR', category: 'barjas' },
  { id: '5.1.02.02.01.0006', code: '5.1.02.02.01.0006', uraian: 'Honorarium Penyuluhan atau Pendampingan', kind: 'leaf', parentId: '5.1.02.02.01_HONOR', category: 'barjas' },
  { id: '5.1.02.02.01.0007', code: '5.1.02.02.01.0007', uraian: 'Honorarium Rohaniwan', kind: 'leaf', parentId: '5.1.02.02.01_HONOR', category: 'barjas' },
  { id: '5.1.02.02.01.0008', code: '5.1.02.02.01.0008', uraian: 'Honorarium Tim Penyusunan Jurnal, Buletin, Majalah, Pengelola Teknologi Informasi dan Pengelola Website', kind: 'leaf', parentId: '5.1.02.02.01_HONOR', category: 'barjas' },
  { id: '5.1.02.02.01.0009', code: '5.1.02.02.01.0009', uraian: 'Honorarium Penyelenggara Ujian', kind: 'leaf', parentId: '5.1.02.02.01_HONOR', category: 'barjas' },
  { id: '5.1.02.02.01.0011', code: '5.1.02.02.01.0011', uraian: 'Honorarium Penyelenggaraan Kegiatan Pendidikan dan Pelatihan', kind: 'leaf', parentId: '5.1.02.02.01_HONOR', category: 'barjas' },

  // Belanja Jasa/Honorarium
  { id: '5.1.02.02.01_JASA', code: '5.1.02.02.01', uraian: 'Belanja Jasa/Honorarium', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.01.0013', code: '5.1.02.02.01.0013', uraian: 'Belanja Jasa Tenaga Pendidikan / Honorarium Guru', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0015', code: '5.1.02.02.01.0015', uraian: 'Belanja Jasa Tenaga Laboratorium', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0016', code: '5.1.02.02.01.0016', uraian: 'Belanja Jasa Tenaga Penanganan Prasarana dan Sarana Umum / Upah Tukang', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0025', code: '5.1.02.02.01.0025', uraian: 'Belanja Jasa Tenaga Kesenian dan Kebudayaan', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0026', code: '5.1.02.02.01.0026', uraian: 'Belanja Jasa Tenaga Administrasi', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0027', code: '5.1.02.02.01.0027', uraian: 'Belanja Jasa Tenaga Operator Komputer', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0029', code: '5.1.02.02.01.0029', uraian: 'Belanja Jasa Tenaga Ahli', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0030', code: '5.1.02.02.01.0030', uraian: 'Belanja Jasa Tenaga Kebersihan', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0031', code: '5.1.02.02.01.0031', uraian: 'Belanja Jasa Tenaga Keamanan', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0035', code: '5.1.02.02.01.0035', uraian: 'Belanja Jasa Tenaga Teknisi Mekanik dan Listrik', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0036', code: '5.1.02.02.01.0036', uraian: 'Belanja Jasa Audit/Surveillance ISO', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0037', code: '5.1.02.02.01.0037', uraian: 'Belanja Jasa Juri Perlombaan/Pertandingan', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0038', code: '5.1.02.02.01.0038', uraian: 'Belanja Jasa Tata Rias', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0041', code: '5.1.02.02.01.0041', uraian: 'Belanja Jasa Pemasangan Instalasi Telepon, Air, dan Listrik', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0042', code: '5.1.02.02.01.0042', uraian: 'Belanja Jasa Pelaksanaan Transaksi Keuangan', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0049', code: '5.1.02.02.01.0049', uraian: 'Belanja Jasa Pencucian Pakaian, Alat Kesenian dan Kebudayaan, serta Alat Rumah Tangga', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0050', code: '5.1.02.02.01.0050', uraian: 'Belanja Jasa Kalibrasi', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0051', code: '5.1.02.02.01.0051', uraian: 'Belanja Jasa Pengolahan Sampah', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0052', code: '5.1.02.02.01.0052', uraian: 'Belanja Jasa Pembersihan, Pengendalian Hama, dan Fumigasi', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },
  { id: '5.1.02.02.01.0057', code: '5.1.02.02.01.0057', uraian: 'Belanja Jasa Operator Kapal', kind: 'leaf', parentId: '5.1.02.02.01_JASA', category: 'barjas' },

  // Belanja Jasa Kantor
  { id: '5.1.02.02.01_KANTOR', code: '5.1.02.02.01', uraian: 'Belanja Jasa Kantor', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.01.0059', code: '5.1.02.02.01.0059', uraian: 'Belanja Tagihan Telepon', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0060', code: '5.1.02.02.01.0060', uraian: 'Belanja Tagihan Air', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0061', code: '5.1.02.02.01.0061', uraian: 'Belanja Tagihan Listrik', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0062', code: '5.1.02.02.01.0062', uraian: 'Belanja Langganan Jurnal/Surat Kabar/Majalah', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0063', code: '5.1.02.02.01.0063', uraian: 'Belanja Kawat/Faksimili/Internet/TV Berlangganan', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0064', code: '5.1.02.02.01.0064', uraian: 'Belanja Paket/Pengiriman', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0065', code: '5.1.02.02.01.0065', uraian: 'Belanja Penambahan Daya', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0066', code: '5.1.02.02.01.0066', uraian: 'Belanja Registrasi/Keanggotaan', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0067', code: '5.1.02.02.01.0067', uraian: 'Belanja Pembayaran Bea, dan Perizinan', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },
  { id: '5.1.02.02.01.0071', code: '5.1.02.02.01.0071', uraian: 'Belanja Lembur', kind: 'leaf', parentId: '5.1.02.02.01_KANTOR', category: 'barjas' },

  // Belanja Asuransi
  { id: '5.1.02.02.02', code: '5.1.02.02.02', uraian: 'Belanja Asuransi', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.02.0008', code: '5.1.02.02.02.0008', uraian: 'Belanja Asuransi Barang Milik Daerah', kind: 'leaf', parentId: '5.1.02.02.02', category: 'barjas' },

  // Belanja Sewa Tanah
  { id: '5.1.02.02.03', code: '5.1.02.02.03', uraian: 'Belanja Sewa Tanah', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.03.0002', code: '5.1.02.02.03.0002', uraian: 'Belanja Sewa Tanah untuk Bangunan Gedung Perdagangan/Perusahaan/Pendidikan', kind: 'leaf', parentId: '5.1.02.02.03', category: 'barjas' },

  // Belanja Sewa Peralatan dan Mesin
  { id: '5.1.02.02.04', code: '5.1.02.02.04', uraian: 'Belanja Sewa Peralatan dan Mesin', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.04.0001', code: '5.1.02.02.04.0001', uraian: 'Belanja Sewa Tractor', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0010', code: '5.1.02.02.04.0010', uraian: 'Belanja Sewa Alat Pengangkat', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0012', code: '5.1.02.02.04.0012', uraian: 'Belanja Sewa Alat Besar Darat Lainnya', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0022', code: '5.1.02.02.04.0022', uraian: 'Belanja Sewa Electric Generating Set', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0023', code: '5.1.02.02.04.0023', uraian: 'Belanja Sewa Pompa', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0031', code: '5.1.02.02.04.0031', uraian: 'Belanja Sewa Peralatan Selam', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0036', code: '5.1.02.02.04.0036', uraian: 'Belanja Sewa Kendaraan Bermotor Penumpang', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0037', code: '5.1.02.02.04.0037', uraian: 'Belanja Sewa Kendaraan Bermotor Angkutan Barang', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0038', code: '5.1.02.02.04.0038', uraian: 'Belanja Sewa Kendaraan Bermotor Beroda Dua', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0039', code: '5.1.02.02.04.0039', uraian: 'Belanja Sewa Kendaraan Bermotor Beroda Tiga', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0117', code: '5.1.02.02.04.0117', uraian: 'Belanja Sewa Alat Kantor Lainnya', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0118', code: '5.1.02.02.04.0118', uraian: 'Belanja Sewa Mebel', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0123', code: '5.1.02.02.04.0123', uraian: 'Belanja Sewa Alat Rumah Tangga Lainnya (Home Use)', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0132', code: '5.1.02.02.04.0132', uraian: 'Belanja Sewa Peralatan Studio Audio', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0133', code: '5.1.02.02.04.0133', uraian: 'Belanja Sewa Peralatan Studio Video dan Film', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0134', code: '5.1.02.02.04.0134', uraian: 'Belanja Sewa Peralatan Studio Gambar', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0137', code: '5.1.02.02.04.0137', uraian: 'Belanja Sewa Alat Studio Lainnya', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0140', code: '5.1.02.02.04.0140', uraian: 'Belanja Sewa Alat Komunikasi Radio HF/FM', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0308', code: '5.1.02.02.04.0308', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Bahasa Indonesia', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0309', code: '5.1.02.02.04.0309', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Matematika', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0310', code: '5.1.02.02.04.0310', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Dasar', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0311', code: '5.1.02.02.04.0311', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Lanjutan', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0312', code: '5.1.02.02.04.0312', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Menengah', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0313', code: '5.1.02.02.04.0313', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Atas', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0314', code: '5.1.02.02.04.0314', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPS', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0315', code: '5.1.02.02.04.0315', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Agama', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0316', code: '5.1.02.02.04.0316', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Keterampilan', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0317', code: '5.1.02.02.04.0317', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Kesenian', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0318', code: '5.1.02.02.04.0318', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Olahraga', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0319', code: '5.1.02.02.04.0319', uraian: 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:PKN', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0320', code: '5.1.02.02.04.0320', uraian: 'Belanja Sewa Alat Peraga Luar Biasa (Tuna Netra, Terapi Fisik, Tuna Daksa, dan Tuna Rungu)', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0321', code: '5.1.02.02.04.0321', uraian: 'Belanja Sewa Alat Peraga Kejuruan', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0322', code: '5.1.02.02.04.0322', uraian: 'Belanja Sewa Alat Peraga PAUD/TK', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0355', code: '5.1.02.02.04.0355', uraian: 'Belanja Sewa Peralatan Umum', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0406', code: '5.1.02.02.04.0406', uraian: 'Belanja Sewa Komputer Unit Lainnya', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },
  { id: '5.1.02.02.04.0411', code: '5.1.02.02.04.0411', uraian: 'Belanja Sewa Peralatan Komputer Lainnya', kind: 'leaf', parentId: '5.1.02.02.04', category: 'barjas' },

  // Belanja Sewa Bangunan Gedung
  { id: '5.1.02.02.05', code: '5.1.02.02.05', uraian: 'Belanja Sewa Bangunan Gedung', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.05.0009', code: '5.1.02.02.05.0009', uraian: 'Belanja Sewa Bangunan Gedung Tempat Pertemuan', kind: 'leaf', parentId: '5.1.02.02.05', category: 'barjas' },
  { id: '5.1.02.02.05.0011', code: '5.1.02.02.05.0011', uraian: 'Belanja Sewa Bangunan Gedung Tempat Olahraga', kind: 'leaf', parentId: '5.1.02.02.05', category: 'barjas' },
  { id: '5.1.02.02.05.0030', code: '5.1.02.02.05.0030', uraian: 'Belanja Sewa Bangunan Gedung Tempat Kerja Lainnya', kind: 'leaf', parentId: '5.1.02.02.05', category: 'barjas' },

  // Belanja Kursus Singkat/Pelatihan
  { id: '5.1.02.02.12', code: '5.1.02.02.12', uraian: 'Belanja Kursus Singkat/Pelatihan', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.02.12.0001', code: '5.1.02.02.12.0001', uraian: 'Belanja Kursus Singkat/Pelatihan', kind: 'leaf', parentId: '5.1.02.02.12', category: 'barjas' },

  // Belanja Pemeliharaan Peralatan dan mesin
  { id: '5.1.02.03.02', code: '5.1.02.03.02', uraian: 'Belanja Pemeliharaan Peralatan dan mesin', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.03.02.0036', code: '5.1.02.03.02.0036', uraian: 'Belanja Pemeliharaan Alat Angkutan-Alat Angkutan Darat Bermotor-Kendaraan Bermotor Penumpang', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0113', code: '5.1.02.03.02.0113', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Mesin Ketik', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0115', code: '5.1.02.03.02.0115', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Alat Reproduksi (Penggandaan) / Pemeliaharaan Printer', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0116', code: '5.1.02.03.02.0116', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Alat Penyimpan Perlengkapan Kantor', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0117', code: '5.1.02.03.02.0117', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Alat Kantor Lainnya', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0118', code: '5.1.02.03.02.0118', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Mebel', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0120', code: '5.1.02.03.02.0120', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Pembersih', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0121', code: '5.1.02.03.02.0121', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Pendingin', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0123', code: '5.1.02.03.02.0123', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Rumah Tangga Lainnya (Home Use)', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0124', code: '5.1.02.03.02.0124', uraian: 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Pemadam Kebakaran', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0308', code: '5.1.02.03.02.0308', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:Bahasa Indonesia', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0309', code: '5.1.02.03.02.0309', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:Matematika', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0310', code: '5.1.02.03.02.0310', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:IPA Dasar', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0311', code: '5.1.02.03.02.0311', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:IPA Lanjutan', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0312', code: '5.1.02.03.02.0312', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:IPA Menengah', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0313', code: '5.1.02.03.02.0313', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:IPA Atas', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0314', code: '5.1.02.03.02.0314', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:IPS', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0315', code: '5.1.02.03.02.0315', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:Agama', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0316', code: '5.1.02.03.02.0316', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:Keterampilan', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0317', code: '5.1.02.03.02.0317', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:Kesenian', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0318', code: '5.1.02.03.02.0318', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:Olahraga', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0319', code: '5.1.02.03.02.0319', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Praktik Sekolah Bidang Studi:PKN', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0320', code: '5.1.02.03.02.0320', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Luar Biasa (Tuna Netra, Terapi Fisik, Tuna Daksa, dan Tuna Rungu)', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0321', code: '5.1.02.03.02.0321', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga Kejuruan', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0322', code: '5.1.02.03.02.0322', uraian: 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah-Alat Peraga PAUD/TK', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0404', code: '5.1.02.03.02.0404', uraian: 'Belanja Pemeliharaan Komputer-Komputer Unit-Komputer Jaringan', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0405', code: '5.1.02.03.02.0405', uraian: 'Belanja Pemeliharaan Komputer-Komputer Unit-Personal Computer', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0407', code: '5.1.02.03.02.0407', uraian: 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Mainframe', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0408', code: '5.1.02.03.02.0408', uraian: 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Mini Computer', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0409', code: '5.1.02.03.02.0409', uraian: 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Personal Computer', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0410', code: '5.1.02.03.02.0410', uraian: 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Jaringan', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0411', code: '5.1.02.03.02.0411', uraian: 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Komputer Lainnya', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0463', code: '5.1.02.03.02.0463', uraian: 'Belanja Pemeliharaan Alat Peraga-Alat Peraga Pelatihan dan Percontohan-Alat Peraga Pelatihan', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0504', code: '5.1.02.03.02.0504', uraian: 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga-Peralatan Olahraga Atletik', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0505', code: '5.1.02.03.02.0505', uraian: 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga-Peralatan Permainan', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0506', code: '5.1.02.03.02.0506', uraian: 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga-Peralatan Senam', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0507', code: '5.1.02.03.02.0507', uraian: 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga-Peralatan Olahraga Air', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },
  { id: '5.1.02.03.02.0508', code: '5.1.02.03.02.0508', uraian: 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga-Peralatan Olahraga Udara', kind: 'leaf', parentId: '5.1.02.03.02', category: 'barjas' },

  // Belanja Pemeliharaan Bangunan Gedung
  { id: '5.1.02.03.03', code: '5.1.02.03.03', uraian: 'Belanja Pemeliharaan Bangunan Gedung', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.03.03.0001', code: '5.1.02.03.03.0001', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Kantor', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0002', code: '5.1.02.03.03.0002', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gudang', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0005', code: '5.1.02.03.03.0005', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Laboratorium', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0006', code: '5.1.02.03.03.0006', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Kesehatan', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0008', code: '5.1.02.03.03.0008', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Tempat Ibadah', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0009', code: '5.1.02.03.03.0009', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Tempat Pertemuan', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0010', code: '5.1.02.03.03.0010', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Tempat Pendidikan', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0011', code: '5.1.02.03.03.0011', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Tempat Olahraga', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0013', code: '5.1.02.03.03.0013', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung untuk Pos Jaga', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0016', code: '5.1.02.03.03.0016', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Perpustakaan', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0030', code: '5.1.02.03.03.0030', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Gedung Tempat Kerja Lainnya', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0033', code: '5.1.02.03.03.0033', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Bangunan Parkir', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },
  { id: '5.1.02.03.03.0036', code: '5.1.02.03.03.0036', uraian: 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja-Taman', kind: 'leaf', parentId: '5.1.02.03.03', category: 'barjas' },

  // Belanja Pemeliharaan Jalan, Irigasi, dan Jaringan
  { id: '5.1.02.03.04', code: '5.1.02.03.04', uraian: 'Belanja Pemeliharan Jalan, Irigasi, dan Jaringan', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.03.04.0075', code: '5.1.02.03.04.0075', uraian: 'Belanja Pemeliharaan Instalasi-Instalasi Air Bersih/Air Baku-Instalasi Air Permukaan', kind: 'leaf', parentId: '5.1.02.03.04', category: 'barjas' },
  { id: '5.1.02.03.04.0076', code: '5.1.02.03.04.0076', uraian: 'Belanja Pemeliharaan Instalasi-Instalasi Air Bersih/Air Baku-Instalasi Air Sumber/Mata Air', kind: 'leaf', parentId: '5.1.02.03.04', category: 'barjas' },

  // Belanja Pemeliharaan Aset Tetap Lainnya
  { id: '5.1.02.03.05', code: '5.1.02.03.05', uraian: 'Belanja Pemeliharaan Aset Tetap Lainnya', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.03.05.0001', code: '5.1.02.03.05.0001', uraian: 'Belanja Pemeliharaan Bahan Perpustakaan-Bahan Perpustakaan Tercetak-Buku Umum', kind: 'leaf', parentId: '5.1.02.03.05', category: 'barjas' },
  { id: '5.1.02.03.05.0021', code: '5.1.02.03.05.0021', uraian: 'Belanja Pemeliharaan Bahan Perpustakaan-Musik-Musik Lainnya', kind: 'leaf', parentId: '5.1.02.03.05', category: 'barjas' },
  { id: '5.1.02.03.05.0028', code: '5.1.02.03.05.0028', uraian: 'Belanja Pemeliharaan Barang Bercorak Kesenian/Kebudayaan/Olahraga-Barang Bercorak Kesenian-Alat Musik', kind: 'leaf', parentId: '5.1.02.03.05', category: 'barjas' },
  { id: '5.1.02.03.05.0030', code: '5.1.02.03.05.0030', uraian: 'Belanja Pemeliharaan Barang Bercorak Kesenian/Kebudayaan/Olahraga-Barang Bercorak Kesenian-Alat Peraga Kesenian', kind: 'leaf', parentId: '5.1.02.03.05', category: 'barjas' },

  // Belanja Perjalanan Dinas
  { id: '5.1.02.04.01', code: '5.1.02.04.01', uraian: 'Belanja Perjalanan Dinas', kind: 'subgroup', parentId: '5.1.2', category: 'barjas' },
  { id: '5.1.02.04.01.0001', code: '5.1.02.04.01.0001', uraian: 'Belanja Perjalanan Dinas Biasa / Luar Daerah', kind: 'leaf', parentId: '5.1.02.04.01', category: 'barjas' },
  { id: '5.1.02.04.01.0003', code: '5.1.02.04.01.0003', uraian: 'Belanja Perjalanan Dinas Dalam Kota / Dalam Daerah', kind: 'leaf', parentId: '5.1.02.04.01', category: 'barjas' },
  { id: '5.1.02.04.01.0004', code: '5.1.02.04.01.0004', uraian: 'Belanja Perjalanan Dinas Paket Meeting Dalam Kota', kind: 'leaf', parentId: '5.1.02.04.01', category: 'barjas' },
  { id: '5.1.02.04.01.0005', code: '5.1.02.04.01.0005', uraian: 'Belanja Perjalanan Dinas Paket Meeting Luar Kota', kind: 'leaf', parentId: '5.1.02.04.01', category: 'barjas' },

  // ================= BELANJA MODAL =================
  { id: '5.2', code: '5.2', uraian: 'BELANJA MODAL', kind: 'group', parentId: '5' },
  { id: '5.2.02', code: '5.2.02', uraian: 'Belanja Modal Peralatan dan Mesin', kind: 'group', parentId: '5.2', category: 'modal_peralatan' },

  { id: '5.2.02.01.03', code: '5.2.02.01.03', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Alat-alat Bantu', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.01.03.0003', code: '5.2.02.01.03.0003', uraian: 'Belanja Modal Compressor', kind: 'leaf', parentId: '5.2.02.01.03', category: 'modal_peralatan' },
  { id: '5.2.02.01.03.0004', code: '5.2.02.01.03.0004', uraian: 'Belanja Modal Electric Generating Set', kind: 'leaf', parentId: '5.2.02.01.03', category: 'modal_peralatan' },
  { id: '5.2.02.01.03.0005', code: '5.2.02.01.03.0005', uraian: 'Belanja Modal Pompa', kind: 'leaf', parentId: '5.2.02.01.03', category: 'modal_peralatan' },

  { id: '5.2.02.03.03', code: '5.2.02.03.03', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Alat Timbangan/Biara', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.03.03.0010', code: '5.2.02.03.03.0010', uraian: 'Belanja Modal Alat Timbangan/Biara', kind: 'leaf', parentId: '5.2.02.03.03', category: 'modal_peralatan' },

  { id: '5.2.02.05.01', code: '5.2.02.05.01', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Mesin dan Alat Penyimpanan', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.01.0001', code: '5.2.02.05.01.0001', uraian: 'Belanja Modal Mesin Ketik', kind: 'leaf', parentId: '5.2.02.05.01', category: 'modal_peralatan' },
  { id: '5.2.02.05.01.0002', code: '5.2.02.05.01.0002', uraian: 'Belanja Modal Mesin Hitung/Mesin Jumlah', kind: 'leaf', parentId: '5.2.02.05.01', category: 'modal_peralatan' },
  { id: '5.2.02.05.01.0003', code: '5.2.02.05.01.0003', uraian: 'Belanja Modal Alat Reproduksi (Penggandaan)', kind: 'leaf', parentId: '5.2.02.05.01', category: 'modal_peralatan' },
  { id: '5.2.02.05.01.0004', code: '5.2.02.05.01.0004', uraian: 'Belanja Modal Alat Penyimpan Perlengkapan Kantor', kind: 'leaf', parentId: '5.2.02.05.01', category: 'modal_peralatan' },
  { id: '5.2.02.05.01.0005', code: '5.2.02.05.01.0005', uraian: 'Belanja Modal Alat Kantor Lainnya', kind: 'leaf', parentId: '5.2.02.05.01', category: 'modal_peralatan' },

  { id: '5.2.02.05.02', code: '5.2.02.05.02', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Alat Rumah Tangga', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.02.0001', code: '5.2.02.05.02.0001', uraian: 'Belanja Modal Mebel', kind: 'leaf', parentId: '5.2.02.05.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.02.0002', code: '5.2.02.05.02.0002', uraian: 'Belanja Modal Alat Pengukur Waktu', kind: 'leaf', parentId: '5.2.02.05.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.02.0003', code: '5.2.02.05.02.0003', uraian: 'Belanja Modal Alat Pembersih', kind: 'leaf', parentId: '5.2.02.05.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.02.0004', code: '5.2.02.05.02.0004', uraian: 'Belanja Modal Alat Pendingin', kind: 'leaf', parentId: '5.2.02.05.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.02.0005', code: '5.2.02.05.02.0005', uraian: 'Belanja Modal Alat Dapur', kind: 'leaf', parentId: '5.2.02.05.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.02.0006', code: '5.2.02.05.02.0006', uraian: 'Belanja Modal Alat Rumah Tangga Lainnya (Home Use)', kind: 'leaf', parentId: '5.2.02.05.02', category: 'modal_peralatan' },
  { id: '5.2.02.05.02.0007', code: '5.2.02.05.02.0007', uraian: 'Belanja Modal Alat Pemadam Kebakaran', kind: 'leaf', parentId: '5.2.02.05.02', category: 'modal_peralatan' },

  { id: '5.2.02.06.01', code: '5.2.02.06.01', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Alat Studio', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.06.01.0001', code: '5.2.02.06.01.0001', uraian: 'Belanja Modal Peralatan Studio Audio', kind: 'leaf', parentId: '5.2.02.06.01', category: 'modal_peralatan' },
  { id: '5.2.02.06.01.0002', code: '5.2.02.06.01.0002', uraian: 'Belanja Modal Peralatan Studio Video dan Film', kind: 'leaf', parentId: '5.2.02.06.01', category: 'modal_peralatan' },
  { id: '5.2.02.06.01.0003', code: '5.2.02.06.01.0003', uraian: 'Belanja Modal Peralatan Studio Gambar', kind: 'leaf', parentId: '5.2.02.06.01', category: 'modal_peralatan' },
  { id: '5.2.02.06.01.0004', code: '5.2.02.06.01.0004', uraian: 'Belanja Modal Peralatan Cetak', kind: 'leaf', parentId: '5.2.02.06.01', category: 'modal_peralatan' },

  { id: '5.2.02.06.02', code: '5.2.02.06.02', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan alat Komunikasi', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.06.02.0001', code: '5.2.02.06.02.0001', uraian: 'Belanja Modal Alat Komunikasi Telephone', kind: 'leaf', parentId: '5.2.02.06.02', category: 'modal_peralatan' },
  { id: '5.2.02.06.02.0002', code: '5.2.02.06.02.0002', uraian: 'Belanja Modal Alat Komunikasi Radio SSB', kind: 'leaf', parentId: '5.2.02.06.02', category: 'modal_peralatan' },
  { id: '5.2.02.06.02.0003', code: '5.2.02.06.02.0003', uraian: 'Belanja Modal Alat Komunikasi Radio HF/FM', kind: 'leaf', parentId: '5.2.02.06.02', category: 'modal_peralatan' },

  { id: '5.2.02.06.03', code: '5.2.02.06.03', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Antena Pemancar', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.06.03.0003', code: '5.2.02.06.03.0003', uraian: 'Belanja Modal Peralatan Pemancar VHF/FM', kind: 'leaf', parentId: '5.2.02.06.03', category: 'modal_peralatan' },
  { id: '5.2.02.06.03.0008', code: '5.2.02.06.03.0008', uraian: 'Belanja Modal Peralatan Antena VHF/FM', kind: 'leaf', parentId: '5.2.02.06.03', category: 'modal_peralatan' },
  { id: '5.2.02.06.03.0010', code: '5.2.02.06.03.0010', uraian: 'Belanja Modal Peralatan Antena SHF/Parabola', kind: 'leaf', parentId: '5.2.02.06.03', category: 'modal_peralatan' },
  { id: '5.2.02.06.03.0019', code: '5.2.02.06.03.0019', uraian: 'Belanja Modal Switcher Antena', kind: 'leaf', parentId: '5.2.02.06.03', category: 'modal_peralatan' },

  { id: '5.2.02.08.01', code: '5.2.02.08.01', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Alat Laboratorium', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0006', code: '5.2.02.08.01.0006', uraian: 'Belanja Modal Alat Laboratorium Bahan Bangunan Konstruksi', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0011', code: '5.2.02.08.01.0011', uraian: 'Belanja Modal Alat Laboratorium Umum', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0012', code: '5.2.02.08.01.0012', uraian: 'Belanja Modal Alat Laboratorium Mikrobiologi', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0013', code: '5.2.02.08.01.0013', uraian: 'Belanja Modal Alat Laboratorium Kimia', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0020', code: '5.2.02.08.01.0020', uraian: 'Belanja Modal Alat Laboratorium Fisika', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0041', code: '5.2.02.08.01.0041', uraian: 'Belanja Modal Alat Laboratorium Pertanian', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0042', code: '5.2.02.08.01.0042', uraian: 'Belanja Modal Alat Laboratorium Elektronika dan Daya', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },
  { id: '5.2.02.08.01.0048', code: '5.2.02.08.01.0048', uraian: 'Belanja Modal Alat Laboratorium Biologi', kind: 'leaf', parentId: '5.2.02.08.01', category: 'modal_peralatan' },

  { id: '5.2.02.08.03', code: '5.2.02.08.03', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Alat Praktik sekolah', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0001', code: '5.2.02.08.03.0001', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Bahasa Indonesia', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0002', code: '5.2.02.08.03.0002', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Matematika', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0003', code: '5.2.02.08.03.0003', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Dasar', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0004', code: '5.2.02.08.03.0004', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Lanjutan', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0005', code: '5.2.02.08.03.0005', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Menengah', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0006', code: '5.2.02.08.03.0006', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Atas', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0007', code: '5.2.02.08.03.0007', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPS', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0008', code: '5.2.02.08.03.0008', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Agama', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0009', code: '5.2.02.08.03.0009', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Keterampilan', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0010', code: '5.2.02.08.03.0010', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Kesenian', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0011', code: '5.2.02.08.03.0011', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Olahraga', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0012', code: '5.2.02.08.03.0012', uraian: 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:PKN', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0013', code: '5.2.02.08.03.0013', uraian: 'Belanja Modal Alat Peraga Luar Biasa (Tuna Netra, Terapi Fisik, Tuna Daksa, dan Tuna Rungu)', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0014', code: '5.2.02.08.03.0014', uraian: 'Belanja Modal Alat Peraga Kejuruan', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0015', code: '5.2.02.08.03.0015', uraian: 'Belanja Modal Alat Peraga PAUD/TK', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },
  { id: '5.2.02.08.03.0016', code: '5.2.02.08.03.0016', uraian: 'Belanja Modal Alat Peraga Praktik Sekolah Lainnya', kind: 'leaf', parentId: '5.2.02.08.03', category: 'modal_peralatan' },

  { id: '5.2.02.10.01', code: '5.2.02.10.01', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Komputer/Laptop', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.10.01.0001', code: '5.2.02.10.01.0001', uraian: 'Belanja Modal Komputer Jaringan', kind: 'leaf', parentId: '5.2.02.10.01', category: 'modal_peralatan' },
  { id: '5.2.02.10.01.0002', code: '5.2.02.10.01.0002', uraian: 'Belanja Modal Personal Computer', kind: 'leaf', parentId: '5.2.02.10.01', category: 'modal_peralatan' },
  { id: '5.2.02.10.02.0001', code: '5.2.02.10.02.0001', uraian: 'Belanja Modal Peralatan Mainframe', kind: 'leaf', parentId: '5.2.02.10.01', category: 'modal_peralatan' },
  { id: '5.2.02.10.02.0002', code: '5.2.02.10.02.0002', uraian: 'Belanja Modal Peralatan Mini Computer', kind: 'leaf', parentId: '5.2.02.10.01', category: 'modal_peralatan' },
  { id: '5.2.02.10.02.0003', code: '5.2.02.10.02.0003', uraian: 'Belanja Modal Peralatan Personal Computer', kind: 'leaf', parentId: '5.2.02.10.01', category: 'modal_peralatan' },
  { id: '5.2.02.10.02.0004', code: '5.2.02.10.02.0004', uraian: 'Belanja Modal Peralatan Jaringan', kind: 'leaf', parentId: '5.2.02.10.01', category: 'modal_peralatan' },
  { id: '5.2.02.10.02.0005', code: '5.2.02.10.02.0005', uraian: 'Belanja Modal Peralatan Komputer Lainnya', kind: 'leaf', parentId: '5.2.02.10.01', category: 'modal_peralatan' },

  { id: '5.2.02.16.01', code: '5.2.02.16.01', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Alat Peraga', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.16.01.0001', code: '5.2.02.16.01.0001', uraian: 'Belanja Modal Alat Peraga Pelatihan', kind: 'leaf', parentId: '5.2.02.16.01', category: 'modal_peralatan' },
  { id: '5.2.02.16.01.0002', code: '5.2.02.16.01.0002', uraian: 'Belanja Modal Alat Peraga Percontohan', kind: 'leaf', parentId: '5.2.02.16.01', category: 'modal_peralatan' },

  { id: '5.2.02.18.01', code: '5.2.02.18.01', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan Rambu-rambu', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.18.01.0001', code: '5.2.02.18.01.0001', uraian: 'Belanja Modal Rambu Bersuar', kind: 'leaf', parentId: '5.2.02.18.01', category: 'modal_peralatan' },
  { id: '5.2.02.18.01.0002', code: '5.2.02.18.01.0002', uraian: 'Belanja Modal Rambu Tidak Bersuar', kind: 'leaf', parentId: '5.2.02.18.01', category: 'modal_peralatan' },

  { id: '5.2.02.19.01', code: '5.2.02.19.01', uraian: 'Belanja Modal Peralatan dan Mesin - Pengadaan alat olahraga', kind: 'subgroup', parentId: '5.2.02', category: 'modal_peralatan' },
  { id: '5.2.02.19.01.0001', code: '5.2.02.19.01.0001', uraian: 'Belanja Modal Peralatan Olahraga Atletik', kind: 'leaf', parentId: '5.2.02.19.01', category: 'modal_peralatan' },
  { id: '5.2.02.19.01.0002', code: '5.2.02.19.01.0002', uraian: 'Belanja Modal Peralatan Permainan', kind: 'leaf', parentId: '5.2.02.19.01', category: 'modal_peralatan' },
  { id: '5.2.02.19.01.0003', code: '5.2.02.19.01.0003', uraian: 'Belanja Modal Peralatan Senam', kind: 'leaf', parentId: '5.2.02.19.01', category: 'modal_peralatan' },
  { id: '5.2.02.19.01.0004', code: '5.2.02.19.01.0004', uraian: 'Belanja Modal Peralatan Olahraga Air', kind: 'leaf', parentId: '5.2.02.19.01', category: 'modal_peralatan' },
  { id: '5.2.02.19.01.0005', code: '5.2.02.19.01.0005', uraian: 'Belanja Modal Peralatan Olahraga Udara', kind: 'leaf', parentId: '5.2.02.19.01', category: 'modal_peralatan' },

  // Belanja Modal Jalan, Irigasi dan Jaringan
  { id: '5.2.04', code: '5.2.04', uraian: 'Belanja Modal Jalan, Irigasi dan Jaringan', kind: 'group', parentId: '5.2', category: 'modal_jalan' },
  { id: '5.2.04.02.06', code: '5.2.04.02.06', uraian: 'Belanja Modal Jalan, Irigasi dan Jaringan - Pengadaan Bangunan Pelengkap Air Bersih/Air Baku', kind: 'subgroup', parentId: '5.2.04', category: 'modal_jalan' },
  { id: '5.2.04.02.06.0005', code: '5.2.04.02.06.0005', uraian: 'Belanja Modal Bangunan Pelengkap Air Bersih/Air Baku', kind: 'leaf', parentId: '5.2.04.02.06', category: 'modal_jalan' },
  { id: '5.2.04.03.01', code: '5.2.04.03.01', uraian: 'Belanja Modal Jalan, Irigasi dan Jaringan - Pengadaan Instalasi Air Bersih/Air Baku Lainnya', kind: 'subgroup', parentId: '5.2.04', category: 'modal_jalan' },
  { id: '5.2.04.03.01.0005', code: '5.2.04.03.01.0005', uraian: 'Belanja Modal Instalasi Air Bersih/Air Baku Lainnya', kind: 'leaf', parentId: '5.2.04.03.01', category: 'modal_jalan' },
  { id: '5.2.04.03.05', code: '5.2.04.03.05', uraian: 'Belanja Modal Jalan, Irigasi dan Jaringan - Pengadaan Instalasi Pembangkit Listrik Tenaga Diesel (PLTD)', kind: 'subgroup', parentId: '5.2.04', category: 'modal_jalan' },
  { id: '5.2.04.03.05.0002', code: '5.2.04.03.05.0002', uraian: 'Belanja Modal Instalasi Pembangkit Listrik Tenaga Diesel (PLTD)', kind: 'leaf', parentId: '5.2.04.03.05', category: 'modal_jalan' },
  { id: '5.2.04.04.02', code: '5.2.04.04.02', uraian: 'Belanja Modal Jalan, Irigasi dan Jaringan - Pengadaan Jaringan', kind: 'subgroup', parentId: '5.2.04', category: 'modal_jalan' },
  { id: '5.2.04.04.02.0002', code: '5.2.04.04.02.0002', uraian: 'Belanja Modal Jaringan Distribusi', kind: 'leaf', parentId: '5.2.04.04.02', category: 'modal_jalan' },
  { id: '5.2.04.04.02.0003', code: '5.2.04.04.02.0003', uraian: 'Belanja Modal Jaringan Listrik Lainnya', kind: 'leaf', parentId: '5.2.04.04.02', category: 'modal_jalan' },
  { id: '5.2.04.04.03', code: '5.2.04.04.03', uraian: 'Belanja Modal Jalan, Irigasi dan Jaringan - Pengadaan Jaringan Telepon Lainnya', kind: 'subgroup', parentId: '5.2.04', category: 'modal_jalan' },
  { id: '5.2.04.04.03.0005', code: '5.2.04.04.03.0005', uraian: 'Belanja Modal Jaringan Telepon Lainnya', kind: 'leaf', parentId: '5.2.04.04.03', category: 'modal_jalan' },

  // Belanja Modal Aset Tetap Lainnya
  { id: '5.2.05', code: '5.2.05', uraian: 'Belanja Modal Aset Tetap Lainnya', kind: 'group', parentId: '5.2', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01', code: '5.2.05.01.01', uraian: 'Belanja Modal Aset Tetap Lainnya - Pengadaan Buku', kind: 'subgroup', parentId: '5.2.05', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0001', code: '5.2.05.01.01.0001', uraian: 'Belanja Modal Buku Umum', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0002', code: '5.2.05.01.01.0002', uraian: 'Belanja Modal Buku Filsafat', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0003', code: '5.2.05.01.01.0003', uraian: 'Belanja Modal Buku Agama', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0004', code: '5.2.05.01.01.0004', uraian: 'Belanja Modal Buku Ilmu Sosial', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0005', code: '5.2.05.01.01.0005', uraian: 'Belanja Modal Buku Ilmu Bahasa', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0006', code: '5.2.05.01.01.0006', uraian: 'Belanja Modal Buku Matematika dan Pengetahuan Alam', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0007', code: '5.2.05.01.01.0007', uraian: 'Belanja Modal Buku Ilmu Pengetahuan Praktis', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0008', code: '5.2.05.01.01.0008', uraian: 'Belanja Modal Buku Arsitektur, Kesenian, dan Olahraga', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0009', code: '5.2.05.01.01.0009', uraian: 'Belanja Modal Buku Geografi, Biografi, dan Sejarah', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.01.0010', code: '5.2.05.01.01.0010', uraian: 'Belanja Modal Serial', kind: 'leaf', parentId: '5.2.05.01.01', category: 'modal_aset_lainnya' },

  { id: '5.2.05.01.02', code: '5.2.05.01.02', uraian: 'Belanja Modal Aset Tetap Lainnya - Pengadaan Bentuk Mikro (Microform)', kind: 'subgroup', parentId: '5.2.05', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.02.0001', code: '5.2.05.01.02.0001', uraian: 'Belanja Modal Audio Visual', kind: 'leaf', parentId: '5.2.05.01.02', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.02.0002', code: '5.2.05.01.02.0002', uraian: 'Belanja Modal Bentuk Mikro (Microform)', kind: 'leaf', parentId: '5.2.05.01.02', category: 'modal_aset_lainnya' },

  { id: '5.2.05.01.03', code: '5.2.05.01.03', uraian: 'Belanja Modal Aset Tetap Lainnya - Pengadaan Lukisan / ukiran', kind: 'subgroup', parentId: '5.2.05', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.03.0001', code: '5.2.05.01.03.0001', uraian: 'Belanja Modal Bahan Kartografi', kind: 'leaf', parentId: '5.2.05.01.03', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.03.0002', code: '5.2.05.01.03.0002', uraian: 'Belanja Modal Naskah (Manuskrip)/Asli', kind: 'leaf', parentId: '5.2.05.01.03', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.03.0003', code: '5.2.05.01.03.0003', uraian: 'Belanja Modal Lukisan dan Ukiran', kind: 'leaf', parentId: '5.2.05.01.03', category: 'modal_aset_lainnya' },

  { id: '5.2.05.01.04', code: '5.2.05.01.04', uraian: 'Belanja Modal Aset Tetap Lainnya - Pengadaan Karya Musik', kind: 'subgroup', parentId: '5.2.05', category: 'modal_aset_lainnya' },
  { id: '5.2.05.01.04.0001', code: '5.2.05.01.04.0001', uraian: 'Belanja Modal Karya Musik', kind: 'leaf', parentId: '5.2.05.01.04', category: 'modal_aset_lainnya' },

  { id: '5.2.05.02.01', code: '5.2.05.02.01', uraian: 'Belanja Modal Aset Tetap Lainnya - Pengadaan Alat Kesenian', kind: 'subgroup', parentId: '5.2.05', category: 'modal_aset_lainnya' },
  { id: '5.2.05.02.01.0001', code: '5.2.05.02.01.0001', uraian: 'Belanja Modal Alat Musik', kind: 'leaf', parentId: '5.2.05.02.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.02.01.0002', code: '5.2.05.02.01.0002', uraian: 'Belanja Modal Lukisan', kind: 'leaf', parentId: '5.2.05.02.01', category: 'modal_aset_lainnya' },
  { id: '5.2.05.02.01.0003', code: '5.2.05.02.01.0003', uraian: 'Belanja Modal Alat Peraga Kesenian', kind: 'leaf', parentId: '5.2.05.02.01', category: 'modal_aset_lainnya' },

  { id: '5.2.05.02.02', code: '5.2.05.02.02', uraian: 'Belanja Modal Aset Tetap Lainnya - Pengadaan Kerajinan Tangan', kind: 'subgroup', parentId: '5.2.05', category: 'modal_aset_lainnya' },
  { id: '5.2.05.02.02.0001', code: '5.2.05.02.02.0001', uraian: 'Belanja Modal Pahatan', kind: 'leaf', parentId: '5.2.05.02.02', category: 'modal_aset_lainnya' },
  { id: '5.2.05.02.02.0002', code: '5.2.05.02.02.0002', uraian: 'Belanja Modal Maket, Miniatur, Replika, Foto Dokumen, dan Benda Bersejarah', kind: 'leaf', parentId: '5.2.05.02.02', category: 'modal_aset_lainnya' },
  { id: '5.2.05.02.02.0003', code: '5.2.05.02.02.0003', uraian: 'Belanja Modal Barang Kerajinan', kind: 'leaf', parentId: '5.2.05.02.02', category: 'modal_aset_lainnya' },

  { id: '5.2.05.08.01', code: '5.2.05.08.01', uraian: 'Belanja Modal Aset Tetap Lainnya - Pengadaan Software', kind: 'subgroup', parentId: '5.2.05', category: 'modal_aset_lainnya' },
  { id: '5.2.05.08.01.0005', code: '5.2.05.08.01.0005', uraian: 'Belanja Modal Software', kind: 'leaf', parentId: '5.2.05.08.01', category: 'modal_aset_lainnya' },

  // Summary rows matching enty sekolah.pdf & REKAP PDFs
  { id: 'SUMMARY_SURPLUS_DEFISIT', code: '', uraian: 'SURPLUS / DEFISIT', kind: 'summary', parentId: null },
  { id: 'SUMMARY_SILPA', code: '', uraian: 'SISA LEBIH/KURANG PEMBIAYAAN TAHUN BERKENAAN', kind: 'summary', parentId: null },
];

const parentLevelMap = new Map<string, number>();
export const ACCOUNT_NODES: AccountNode[] = RAW_NODES.map((node) => {
  const level = node.parentId ? (parentLevelMap.get(node.parentId) ?? 0) + 1 : 0;
  parentLevelMap.set(node.id, level);
  return { ...node, level };
});

export const LEAF_ACCOUNT_IDS = new Set(
  ACCOUNT_NODES.filter((n) => n.kind === 'leaf').map((n) => n.id)
);

const CHILDREN_MAP = new Map<string, string[]>();
for (const node of ACCOUNT_NODES) {
  if (node.parentId) {
    const arr = CHILDREN_MAP.get(node.parentId) ?? [];
    arr.push(node.id);
    CHILDREN_MAP.set(node.parentId, arr);
  }
}

export function sanitizeLeafValues(raw: Record<string, unknown> | undefined | null): Record<string, number> {
  const clean: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const [key, val] of Object.entries(raw)) {
    if (!LEAF_ACCOUNT_IDS.has(key)) continue;
    const num = typeof val === 'number' ? val : Number(val);
    if (Number.isFinite(num) && num >= 0) {
      clean[key] = Math.round(num * 100) / 100;
    }
  }
  return clean;
}

export function mergeLeafMaps(maps: Array<Record<string, number>>): Record<string, number> {
  const merged: Record<string, number> = {};
  for (const m of maps) {
    for (const [k, v] of Object.entries(m)) {
      if (!LEAF_ACCOUNT_IDS.has(k)) continue;
      merged[k] = Math.round(((merged[k] ?? 0) + (Number.isFinite(v) ? v : 0)) * 100) / 100;
    }
  }
  return merged;
}

export function computeAllAccountValues(leafValues: Record<string, number>): Record<string, number> {
  const computed: Record<string, number> = {};

  for (const node of ACCOUNT_NODES) {
    if (node.kind === 'leaf') {
      const val = leafValues[node.id] ?? 0;
      computed[node.id] = Number.isFinite(val) ? val : 0;
    }
  }

  // Bottom-up accumulation in reverse order
  for (let i = ACCOUNT_NODES.length - 1; i >= 0; i--) {
    const node = ACCOUNT_NODES[i];
    if (node.kind === 'group' || node.kind === 'subgroup') {
      const children = CHILDREN_MAP.get(node.id) ?? [];
      let sum = 0;
      for (const childId of children) {
        sum += computed[childId] ?? 0;
      }
      computed[node.id] = Math.round(sum * 100) / 100;
    }
  }

  const totalPenerimaan = computed['4'] ?? 0;
  const totalBelanja = computed['5'] ?? 0;
  const surplus = Math.round((totalPenerimaan - totalBelanja) * 100) / 100;
  computed['SUMMARY_SURPLUS_DEFISIT'] = surplus;
  computed['SUMMARY_SILPA'] = surplus;

  return computed;
}

export function extractSummaryMetrics(computed: Record<string, number>): ClientSummaryMetrics {
  return {
    dakNonFisik: computed['4.1.4.19.01'] ?? 0,
    barangJasa: computed['5.1.2'] ?? 0,
    modalPeralatanMesin: computed['5.2.02'] ?? 0,
    modalAsetLainnya: computed['5.2.05'] ?? 0,
    modalJalanIrigasi: computed['5.2.04'] ?? 0,
    totalPenerimaan: computed['4'] ?? 0,
    totalBelanja: computed['5'] ?? 0,
    surplusDefisit: computed['SUMMARY_SURPLUS_DEFISIT'] ?? 0,
  };
}

export function formatRupiah(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatRupiahCurrency(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return `Rp ${formatRupiah(num)}`;
}
