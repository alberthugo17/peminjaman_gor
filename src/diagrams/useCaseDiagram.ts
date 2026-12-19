import { DiagramPage } from './types';

// Palette by module (with legend per F-14)
const BLUE = { fill: '#eff6ff', stroke: '#1d4ed8', text: '#1e3a8a' };
const AMBER = { fill: '#fffbeb', stroke: '#b45309', text: '#78350f' };
const ROSE = { fill: '#fff1f2', stroke: '#be123c', text: '#881337' };
const VIOLET = { fill: '#f5f3ff', stroke: '#6d28d9', text: '#4c1d95' };
const SLATE = { fill: '#f8fafc', stroke: '#334155', text: '#0f172a' };

export const useCasePage: DiagramPage = {
  id: 'page-use-case',
  groupId: 'usecase',
  tabName: 'Use Case Diagram',
  title: 'Use Case Diagram — SIM-GOR BINUS@Malang',
  subtitle: 'Revisi F-07, F-08, F-14, F-15, F-24: SSO BINUSIAN, QR per booking, UC mandiri, dan legenda modul',
  width: 1520,
  height: 1120,
  fixesApplied: ['F-02', 'F-07', 'F-08', 'F-14', 'F-15', 'F-18', 'F-24'],
  legend: [
    { label: 'Reservasi & Akses QR', color: BLUE.fill, stroke: BLUE.stroke, description: 'FR-01 s.d. FR-04' },
    { label: 'Inventaris & Alat Olahraga', color: AMBER.fill, stroke: AMBER.stroke, description: 'FR-05' },
    { label: 'Kerusakan & Pemeliharaan', color: ROSE.fill, stroke: ROSE.stroke, description: 'FR-06' },
    { label: 'Laporan & Tata Kelola', color: VIOLET.fill, stroke: VIOLET.stroke, description: 'FR-07 & FR-08' },
  ],
  nodes: [
    {
      id: 'uc_title',
      kind: 'title',
      x: 340,
      y: 22,
      width: 840,
      height: 52,
      title: 'Use Case Diagram — Sistem Manajemen Digital GOR BINUS@Malang (SIM-GOR)',
      subtitle: 'Revisi lengkap berdasarkan Laporan Analisis PDM (F-07, F-08, F-14, F-15, F-18, F-24) · 19 Use Case · 5 Aktor',
      fill: 'none',
      stroke: 'none',
      isContainer: true,
    },
    {
      id: 'uc_boundary',
      kind: 'boundary',
      x: 280,
      y: 90,
      width: 960,
      height: 920,
      title: 'Sistem Manajemen Digital GOR BINUS@Malang (SIM-GOR)',
      fill: '#ffffff',
      stroke: '#1e293b',
      z: 0,
      isContainer: true,
    },

    // Left human actors
    {
      id: 'act_user',
      kind: 'actor',
      x: 110,
      y: 270,
      width: 56,
      height: 100,
      title: 'User\n(Mahasiswa / Dosen / Staf)',
      fill: '#f1f5f9',
      stroke: '#0f172a',
      detail: 'Pengguna terautentikasi BINUSIAN yang dapat melihat jadwal, reservasi reguler, meminjam alat, dan melapor kerusakan.',
      fixes: ['F-08', 'F-15'],
    },
    {
      id: 'act_ukm',
      kind: 'actor',
      x: 110,
      y: 525,
      width: 56,
      height: 100,
      title: 'Pembina / Pengurus UKM',
      fill: '#eff6ff',
      stroke: '#1d4ed8',
      detail: 'Mewarisi hak akses User dan dapat mengajukan reservasi berkala (BookingSeries) atau turnamen yang memerlukan approval.',
      fixes: ['F-15', 'F-18'],
    },
    {
      id: 'act_admin',
      kind: 'actor',
      x: 110,
      y: 770,
      width: 56,
      height: 100,
      title: 'Administrator / Petugas GOR',
      fill: '#fef3c7',
      stroke: '#b45309',
      detail: 'Mewarisi hak akses User. Menyetujui reservasi khusus, memindai QR check-in, mengelola stok alat, fasilitas, dan laporan.',
      fixes: ['F-12', 'F-15'],
    },

    // Right actors (external systems + Facility Manager)
    {
      id: 'act_sso',
      kind: 'actor',
      x: 1350,
      y: 130,
      width: 56,
      height: 100,
      stereotype: 'system',
      title: 'Sistem Autentikasi\nBINUSIAN (SSO)',
      fill: '#f1f5f9',
      stroke: '#334155',
      detail: 'Layanan identitas tunggal kampus. SIM-GOR tidak menyimpan passwordHash lokal (akun lokal hanya fallback demo).',
      fixes: ['F-08'],
    },
    {
      id: 'act_qr',
      kind: 'actor',
      x: 1350,
      y: 380,
      width: 56,
      height: 100,
      stereotype: 'system',
      title: 'Layanan QR Code\n& Notifikasi',
      fill: '#eff6ff',
      stroke: '#1d4ed8',
      detail: 'Menerbitkan token QR unik per booking yang terkonfirmasi dan mengirim notifikasi status reservasi/pengembalian.',
      fixes: ['F-07'],
    },
    {
      id: 'act_fm',
      kind: 'actor',
      x: 1350,
      y: 785,
      width: 56,
      height: 100,
      title: 'Facility Manager\n(Manajemen)',
      fill: '#f5f3ff',
      stroke: '#6d28d9',
      detail: 'Penanggung jawab aset kampus. Mengakses dashboard utilisasi, biaya pemeliharaan, dan ekspor laporan.',
      fixes: ['F-15', 'F-16'],
    },

    // Left column UCs (primary user-facing)
    { id: 'uc01', kind: 'usecase', x: 350, y: 140, width: 255, height: 54, title: 'UC-01: Login SSO BINUSIAN', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-08'] },
    { id: 'uc02', kind: 'usecase', x: 350, y: 208, width: 255, height: 50, title: 'UC-02: Logout Sistem', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text },
    { id: 'uc04', kind: 'usecase', x: 350, y: 274, width: 255, height: 56, title: 'UC-04: Ajukan Reservasi Lapangan', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-14'] },
    { id: 'uc06', kind: 'usecase', x: 350, y: 344, width: 255, height: 52, title: 'UC-06: Batalkan Reservasi (≥ 2 jam)', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-14', 'F-19'], detail: 'Mandiri (bukan extend UC-04) karena terjadi pada waktu berbeda setelah booking dibuat.' },
    { id: 'uc08', kind: 'usecase', x: 350, y: 410, width: 255, height: 52, title: 'UC-08: Lihat & Unduh QR Reservasi', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-07', 'F-14'] },
    { id: 'uc09', kind: 'usecase', x: 350, y: 476, width: 255, height: 52, title: 'UC-09: Lihat Riwayat Reservasi', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text },
    { id: 'uc10', kind: 'usecase', x: 350, y: 544, width: 255, height: 54, title: 'UC-10: Ajukan Reservasi Berkala /\nTurnamen (UKM)', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-18'] },
    { id: 'uc11', kind: 'usecase', x: 350, y: 616, width: 255, height: 52, title: 'UC-11: Ajukan Peminjaman Alat', fill: AMBER.fill, stroke: AMBER.stroke, textColor: AMBER.text, fixes: ['F-14'] },
    { id: 'uc12', kind: 'usecase', x: 350, y: 684, width: 255, height: 52, title: 'UC-12: Lapor Kerusakan & Unggah Foto', fill: ROSE.fill, stroke: ROSE.stroke, textColor: ROSE.text },
    { id: 'uc13', kind: 'usecase', x: 350, y: 750, width: 255, height: 52, title: 'UC-13: Pantau Status Kerusakan', fill: ROSE.fill, stroke: ROSE.stroke, textColor: ROSE.text, fixes: ['F-14'] },

    // Right column UCs (included/extended + Admin & FM)
    { id: 'uc03', kind: 'usecase', x: 870, y: 222, width: 280, height: 54, title: 'UC-03: Cek Ketersediaan Jadwal', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-14'], detail: 'Dapat diakses langsung oleh User dan selalu di-<<include>> oleh UC-04.' },
    { id: 'uc05', kind: 'usecase', x: 870, y: 298, width: 280, height: 54, title: 'UC-05: Validasi Anti-Bentrok Jadwal', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-06', 'F-14'] },
    { id: 'uc07', kind: 'usecase', x: 870, y: 376, width: 280, height: 56, title: 'UC-07: Pindai QR & Check-In\n(Toleransi 15 menit)', fill: BLUE.fill, stroke: BLUE.stroke, textColor: BLUE.text, fixes: ['F-07', 'F-12', 'F-14'], detail: 'Dilakukan oleh Petugas/Administrator saat pengguna tiba di GOR — bukan extend UC-04.' },
    { id: 'uc14', kind: 'usecase', x: 870, y: 468, width: 280, height: 54, title: 'UC-14: Kelola & Setujui Reservasi Khusus', fill: VIOLET.fill, stroke: VIOLET.stroke, textColor: VIOLET.text, fixes: ['F-06', 'F-17'] },
    { id: 'uc15', kind: 'usecase', x: 870, y: 540, width: 280, height: 54, title: 'UC-15: Kelola Master Fasilitas,\nJam Operasional & Jadwal', fill: VIOLET.fill, stroke: VIOLET.stroke, textColor: VIOLET.text, fixes: ['F-17', 'F-19'] },
    { id: 'uc16', kind: 'usecase', x: 870, y: 616, width: 280, height: 54, title: 'UC-16: Kelola Stok, Serah Terima &\nVerifikasi Kembali Alat', fill: AMBER.fill, stroke: AMBER.stroke, textColor: AMBER.text, fixes: ['F-14'] },
    { id: 'uc17', kind: 'usecase', x: 870, y: 690, width: 280, height: 54, title: 'UC-17: Verifikasi & Tindak Lanjut\nKerusakan Fasilitas', fill: ROSE.fill, stroke: ROSE.stroke, textColor: ROSE.text, fixes: ['F-14'] },
    { id: 'uc18', kind: 'usecase', x: 870, y: 786, width: 280, height: 58, title: 'UC-18: Lihat Dashboard & Buat Laporan\n(Harian / Mingguan / Bulanan)', fill: VIOLET.fill, stroke: VIOLET.stroke, textColor: VIOLET.text, fixes: ['F-16'] },
    { id: 'uc19', kind: 'usecase', x: 870, y: 896, width: 280, height: 52, title: 'UC-19: Ekspor Laporan (PDF / Excel)', fill: VIOLET.fill, stroke: VIOLET.stroke, textColor: VIOLET.text },

    // Legend & scope note at bottom
    {
      id: 'uc_legend',
      kind: 'legend',
      x: 280,
      y: 1024,
      width: 510,
      height: 76,
      title: 'Legenda Warna Modul',
      lines: [
        'Biru: Reservasi, Jadwal & Akses QR (FR-01–FR-04)  ·  Kuning: Inventaris Alat (FR-05)',
        'Merah Muda: Kerusakan & Pemeliharaan (FR-06)  ·  Ungu: Admin & Laporan (FR-07–FR-08)',
      ],
      fill: SLATE.fill,
      stroke: '#94a3b8',
      isContainer: true,
      fixes: ['F-14'],
    },
    {
      id: 'uc_note',
      kind: 'note',
      x: 810,
      y: 1024,
      width: 430,
      height: 76,
      title: 'Catatan Cakupan & Keputusan (F-08, F-15)',
      lines: [
        '• Tamu Eksternal tidak login SSO mandiri; pengajuan melalui Admin / UKM.',
        '• QR diterbitkan per Booking saat Confirmed (bukan per pengguna statis).',
      ],
      fill: '#fefce8',
      stroke: '#ca8a04',
      textColor: '#713f12',
      isContainer: true,
      fixes: ['F-07', 'F-08', 'F-15'],
    },
  ],
  edges: [
    // Actor inheritance
    { id: 'e_inh_ukm', source: 'act_ukm', target: 'act_user', exitX: 0.5, exitY: 0, entryX: 0.5, entryY: 1, endMarker: 'hollowTriangle', stroke: '#0f172a' },
    { id: 'e_inh_admin', source: 'act_admin', target: 'act_ukm', exitX: 0.5, exitY: 0, entryX: 0.5, entryY: 1, endMarker: 'hollowTriangle', stroke: '#0f172a' },

    // User associations
    { id: 'e_u_01', source: 'act_user', target: 'uc01', exitX: 1, exitY: 0.3, entryX: 0, entryY: 0.5, stroke: '#475569', waypoints: [{ x: 225, y: 300 }, { x: 225, y: 167 }] },
    { id: 'e_u_02', source: 'act_user', target: 'uc02', exitX: 1, exitY: 0.35, entryX: 0, entryY: 0.5, stroke: '#475569', waypoints: [{ x: 235, y: 305 }, { x: 235, y: 233 }] },
    { id: 'e_u_04', source: 'act_user', target: 'uc04', exitX: 1, exitY: 0.42, entryX: 0, entryY: 0.5, stroke: '#475569' },
    { id: 'e_u_06', source: 'act_user', target: 'uc06', exitX: 1, exitY: 0.5, entryX: 0, entryY: 0.5, stroke: '#475569', waypoints: [{ x: 250, y: 320 }, { x: 250, y: 370 }] },
    { id: 'e_u_08', source: 'act_user', target: 'uc08', exitX: 1, exitY: 0.55, entryX: 0, entryY: 0.5, stroke: '#475569', waypoints: [{ x: 242, y: 325 }, { x: 242, y: 436 }] },
    { id: 'e_u_09', source: 'act_user', target: 'uc09', exitX: 1, exitY: 0.62, entryX: 0, entryY: 0.5, stroke: '#475569', waypoints: [{ x: 232, y: 332 }, { x: 232, y: 502 }] },
    { id: 'e_u_11', source: 'act_user', target: 'uc11', exitX: 1, exitY: 0.72, entryX: 0, entryY: 0.5, stroke: '#b45309', waypoints: [{ x: 215, y: 342 }, { x: 215, y: 642 }] },
    { id: 'e_u_12', source: 'act_user', target: 'uc12', exitX: 1, exitY: 0.8, entryX: 0, entryY: 0.5, stroke: '#be123c', waypoints: [{ x: 205, y: 350 }, { x: 205, y: 710 }] },
    { id: 'e_u_13', source: 'act_user', target: 'uc13', exitX: 1, exitY: 0.85, entryX: 0, entryY: 0.5, stroke: '#be123c', waypoints: [{ x: 195, y: 355 }, { x: 195, y: 776 }] },

    // Direct UC-03 access from User via top route
    { id: 'e_u_03', source: 'act_user', target: 'uc03', exitX: 0.5, exitY: 0, entryX: 0.5, entryY: 0, stroke: '#1d4ed8', waypoints: [{ x: 138, y: 118 }, { x: 1010, y: 118 }] },

    // UKM / Pembina
    { id: 'e_ukm_10', source: 'act_ukm', target: 'uc10', exitX: 1, exitY: 0.45, entryX: 0, entryY: 0.5, stroke: '#1d4ed8' },

    // Admin / Petugas associations routed neatly along bottom corridor
    { id: 'e_adm_07', source: 'act_admin', target: 'uc07', exitX: 1, exitY: 0.22, entryX: 0, entryY: 0.5, stroke: '#1d4ed8', waypoints: [{ x: 255, y: 792 }, { x: 255, y: 830 }, { x: 760, y: 830 }, { x: 760, y: 404 }] },
    { id: 'e_adm_14', source: 'act_admin', target: 'uc14', exitX: 1, exitY: 0.35, entryX: 0, entryY: 0.5, stroke: '#6d28d9', waypoints: [{ x: 245, y: 805 }, { x: 245, y: 842 }, { x: 778, y: 842 }, { x: 778, y: 495 }] },
    { id: 'e_adm_15', source: 'act_admin', target: 'uc15', exitX: 1, exitY: 0.48, entryX: 0, entryY: 0.5, stroke: '#6d28d9', waypoints: [{ x: 235, y: 818 }, { x: 235, y: 854 }, { x: 796, y: 854 }, { x: 796, y: 567 }] },
    { id: 'e_adm_16', source: 'act_admin', target: 'uc16', exitX: 1, exitY: 0.6, entryX: 0, entryY: 0.5, stroke: '#b45309', waypoints: [{ x: 225, y: 830 }, { x: 225, y: 866 }, { x: 814, y: 866 }, { x: 814, y: 643 }] },
    { id: 'e_adm_17', source: 'act_admin', target: 'uc17', exitX: 1, exitY: 0.72, entryX: 0, entryY: 0.5, stroke: '#be123c', waypoints: [{ x: 215, y: 842 }, { x: 215, y: 878 }, { x: 832, y: 878 }, { x: 832, y: 717 }] },
    { id: 'e_adm_18', source: 'act_admin', target: 'uc18', exitX: 1, exitY: 0.85, entryX: 0, entryY: 0.75, stroke: '#6d28d9', waypoints: [{ x: 205, y: 855 }, { x: 205, y: 890 }, { x: 846, y: 890 }, { x: 846, y: 830 }] },

    // External systems & Facility Manager
    { id: 'e_sso_01', source: 'uc01', target: 'act_sso', exitX: 1, exitY: 0.5, entryX: 0, entryY: 0.45, stroke: '#334155', waypoints: [{ x: 1290, y: 167 }, { x: 1290, y: 175 }] },
    { id: 'e_qr_08', source: 'uc08', target: 'act_qr', exitX: 1, exitY: 0.5, entryX: 0, entryY: 0.6, stroke: '#1d4ed8', waypoints: [{ x: 705, y: 436 }, { x: 705, y: 446 }, { x: 1280, y: 446 }, { x: 1280, y: 440 }] },
    { id: 'e_qr_07', source: 'uc07', target: 'act_qr', exitX: 1, exitY: 0.5, entryX: 0, entryY: 0.35, stroke: '#1d4ed8' },
    { id: 'e_fm_18', source: 'act_fm', target: 'uc18', exitX: 0, exitY: 0.4, entryX: 1, entryY: 0.5, stroke: '#6d28d9' },
    { id: 'e_fm_19', source: 'act_fm', target: 'uc19', exitX: 0, exitY: 0.7, entryX: 1, entryY: 0.5, stroke: '#6d28d9', waypoints: [{ x: 1280, y: 855 }, { x: 1280, y: 922 }] },

    // UML include & extend relationships
    { id: 'e_inc_03', source: 'uc04', target: 'uc03', exitX: 1, exitY: 0.3, entryX: 0, entryY: 0.5, dashed: true, endMarker: 'openArrow', stroke: '#1d4ed8', label: '«include»', waypoints: [{ x: 730, y: 291 }, { x: 730, y: 249 }] },
    { id: 'e_inc_05', source: 'uc04', target: 'uc05', exitX: 1, exitY: 0.68, entryX: 0, entryY: 0.5, dashed: true, endMarker: 'openArrow', stroke: '#1d4ed8', label: '«include»', waypoints: [{ x: 730, y: 312 }, { x: 730, y: 325 }] },
    { id: 'e_inc_10_05', source: 'uc10', target: 'uc05', exitX: 1, exitY: 0.5, entryX: 0, entryY: 0.8, dashed: true, endMarker: 'openArrow', stroke: '#1d4ed8', label: '«include»', waypoints: [{ x: 675, y: 571 }, { x: 675, y: 341 }] },
    { id: 'e_ext_19', source: 'uc19', target: 'uc18', exitX: 0.5, exitY: 0, entryX: 0.5, entryY: 1, dashed: true, endMarker: 'openArrow', stroke: '#6d28d9', label: '«extend»' },
  ],
};
