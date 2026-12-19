import React, { useState } from 'react';
import { Check, Download, Printer, QrCode, ShieldCheck, X } from 'lucide-react';
import { buildCsvExport, computeUtilizationByFacility } from '../sim/engine';
import { BookingRecord, SimGorState } from '../sim/types';
import { triggerDownload } from '../diagrams';

/* ------------------- ADMIN VERIFICATION VIEW (FR-07) ------------------- */

interface AdminViewProps {
  state: SimGorState;
  onApproveReject: (bookingId: string, decision: 'approve' | 'reject', reason?: string) => void;
  onScanQr: (token: string) => { ok: true; booking: BookingRecord } | { ok: false; error: string };
  onCompleteBooking: (bookingId: string) => void;
  onToggleFacility: (facilityId: string) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  state,
  onApproveReject,
  onScanQr,
  onCompleteBooking,
  onToggleFacility,
}) => {
  const [qrInput, setQrInput] = useState('');
  const [scanMsg, setScanMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  const pendingBookings = state.bookings.filter((b) => b.status === 'Pending');
  const activeCheckedIn = state.bookings.filter((b) => b.status === 'CheckedIn');

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim()) return;
    const res = onScanQr(qrInput);
    if (!res.ok) {
      setScanMsg({ ok: false, text: res.error });
    } else {
      setScanMsg({
        ok: true,
        text: `Check-In berhasil: ${res.booking.bookingId} (${res.booking.userName}) → CheckedIn.`,
      });
      setQrInput('');
    }
  };

  return (
    <div className="space-y-6 max-w-[1440px]">
      <div>
        <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Verifikasi &amp; Admin</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Persetujuan reservasi khusus (UKM/Turnamen), pemindai QR Check-In petugas, dan manajemen fasilitas (FR-07).
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6 items-start">
        {/* Pending Approvals */}
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Antrean Persetujuan Khusus</h2>
            <span className="rounded bg-[#f3931b] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
              {pendingBookings.length} Pending
            </span>
          </div>
          {pendingBookings.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tidak ada pengajuan reservasi yang menunggu persetujuan.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingBookings.map((b) => {
                const fac = state.facilities.find((f) => f.facilityId === b.facilityId)?.name ?? b.facilityId;
                return (
                  <div key={b.bookingId} className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono font-bold text-slate-800">
                          {b.bookingId} · <span className="text-[#f3931b]">{b.bookingType}</span>
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-slate-900">{fac}</div>
                        <div className="text-xs text-slate-600 tabular-nums">
                          {b.date} · {b.timeSlotStart}–{b.timeSlotEnd} WIB · Pemohon: {b.userName}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">{b.purpose}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onApproveReject(b.bookingId, 'approve')}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onApproveReject(b.bookingId, 'reject', rejectReasons[b.bookingId]);
                            setRejectReasons((prev) => {
                              const next = { ...prev };
                              delete next[b.bookingId];
                              return next;
                            });
                          }}
                          aria-label={`Tolak reservasi ${b.bookingId} (Rejected)`}
                          className="inline-flex items-center gap-1 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          <X className="h-3.5 w-3.5" /> Tolak
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={rejectReasons[b.bookingId] ?? ''}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({ ...prev, [b.bookingId]: e.target.value }))
                      }
                      placeholder="Alasan penolakan (opsional jika menolak)..."
                      className="w-full rounded border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-[#0090d4] focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* QR Check-In Scanner Simulator */}
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#0090d4]" />
            Pemindai QR Check-In Petugas
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Masukkan token QR dari reservasi berstatus Confirmed (contoh: <code className="font-mono text-slate-700">SIMGOR-BK01-8F4A</code>).
          </p>
          <form onSubmit={handleScan} className="mt-3.5 space-y-3">
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="SIMGOR-XXXX-XXXX"
              aria-label="Token QR reservasi"
              className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs uppercase text-slate-800 focus:border-[#0090d4] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded bg-[#0090d4] py-2 text-xs font-bold text-white hover:bg-[#0077b2]"
            >
              Verifikasi &amp; Check-In
            </button>
          </form>
          {scanMsg && (
            <div
              className={`mt-3 rounded border px-3 py-2 text-xs font-medium ${
                scanMsg.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {scanMsg.text}
            </div>
          )}

          {activeCheckedIn.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="text-xs font-bold text-slate-800 mb-2">Sesi Sedang Berlangsung</div>
              <div className="space-y-2">
                {activeCheckedIn.map((b) => (
                  <div key={b.bookingId} className="flex items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded p-2.5">
                    <div>
                      <div className="font-mono font-semibold text-slate-900">{b.bookingId}</div>
                      <div className="text-[11px] text-slate-500">{b.userName}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCompleteBooking(b.bookingId)}
                      className="rounded bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-900"
                    >
                      Selesaikan
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Master Facilities Control */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#0090d4]" />
          <h2 className="text-sm font-bold text-slate-900">Kelola Master Fasilitas &amp; Status Operasional</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {state.facilities.map((fac) => (
            <div key={fac.facilityId} className="p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-slate-900">{fac.name}</div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {fac.location} · {fac.openTime}–{fac.closeTime} WIB
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleFacility(fac.facilityId)}
                className={`rounded py-1.5 text-xs font-semibold transition-colors ${
                  fac.isActive
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
                }`}
              >
                {fac.isActive ? 'Aktif (Klik untuk Nonaktifkan)' : 'Maintenance (Aktifkan Kembali)'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

/* ------------------- OPERATIONAL REPORTS VIEW (FR-08) ------------------- */

interface ReportsViewProps {
  state: SimGorState;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ state }) => {
  const [reportType, setReportType] = useState<'Harian' | 'Mingguan' | 'Bulanan'>('Bulanan');
  const utilization = computeUtilizationByFacility(state);

  const totalMaintCost = state.damageReports.reduce((acc, d) => acc + d.maintenanceCost, 0);
  const totalBookings = state.bookings.length;
  const totalLoans = state.loans.length;
  const avgUtil = Math.round(utilization.reduce((acc, r) => acc + r.activeRate, 0) / utilization.length);

  const handleExportCsv = () => {
    const csv = buildCsvExport(state);
    triggerDownload(`Laporan-SIM-GOR-${reportType.toLowerCase()}.csv`, csv, 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-6 max-w-[1440px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Laporan Operasional</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Rekapitulasi utilisasi lapangan, sirkulasi inventaris alat, dan biaya pemeliharaan (FR-08).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded bg-[#f3931b] px-4 py-2 text-xs font-bold text-white hover:bg-[#d97e0d]"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor Excel (CSV)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Period Filter Pills */}
      <div className="flex items-center gap-2 no-print">
        {(['Harian', 'Mingguan', 'Bulanan'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setReportType(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              reportType === t
                ? 'bg-[#f3931b] text-white font-semibold'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Clean KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
        <div className="bg-white p-5">
          <div className="text-xs text-slate-500">Total Reservasi ({reportType})</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{totalBookings}</div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs text-slate-500">Rata-rata Okupansi</div>
          <div className="mt-1 text-2xl font-bold text-[#f3931b] tabular-nums">{avgUtil}%</div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs text-slate-500">Total Transaksi Alat</div>
          <div className="mt-1 text-2xl font-bold text-[#0090d4] tabular-nums">{totalLoans}</div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs text-slate-500">Biaya Pemeliharaan</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            Rp {totalMaintCost.toLocaleString('id-ID')}
          </div>
        </div>
      </div>

      {/* Utilization Table */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Ringkasan Utilisasi per Lapangan</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Fasilitas</th>
                <th className="py-3 px-4 text-right">Total Booking</th>
                <th className="py-3 px-4 text-right">Rata-rata</th>
                <th className="py-3 px-4 text-right">Okupansi Aktif</th>
                <th className="py-3 px-4 w-64">Visualisasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {utilization.map((row) => (
                <tr key={row.facilityId}>
                  <td className="py-3 px-4 font-semibold text-slate-900">{row.label}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{row.totalBookings}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500">{row.avgRate}%</td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#f3931b]">{row.activeRate}%</td>
                  <td className="py-3 px-4">
                    <div className="h-3 w-full rounded-sm bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#f3931b]" style={{ width: `${row.activeRate}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
