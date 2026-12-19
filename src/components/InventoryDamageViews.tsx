import React, { useState } from 'react';
import { Package, Upload, Wrench } from 'lucide-react';
import { DamageSeverity, EquipmentLoan, SimGorState, SimUser } from '../sim/types';

/* ------------------- INVENTORY VIEW (FR-05) ------------------- */

interface InventoryViewProps {
  state: SimGorState;
  user: SimUser;
  onBorrow: (equipmentId: string, qty: number, bookingId?: string) => { ok: true; loan: EquipmentLoan } | { ok: false; error: string };
  onReturn: (loanId: string, condition: 'Baik' | 'Rusak' | 'Hilang') => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  state,
  user,
  onBorrow,
  onReturn,
}) => {
  const [selectedEq, setSelectedEq] = useState(state.equipment[0]?.equipmentId ?? '');
  const [qty, setQty] = useState(1);
  const [bookingId, setBookingId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const isAdmin = user.role === 'Administrator' || user.role === 'FacilityManager';
  const myConfirmedBookings = state.bookings.filter(
    (b) => b.userId === user.userId && (b.status === 'Confirmed' || b.status === 'CheckedIn')
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOkMsg(null);
    const res = onBorrow(selectedEq, qty, bookingId || undefined);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOkMsg(`Peminjaman ${res.loan.loanId} berhasil dicatat (${res.loan.qty}x ${res.loan.equipmentName}).`);
    setQty(1);
    setBookingId('');
  };

  return (
    <div className="space-y-6 max-w-[1440px]">
      <div>
        <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Peminjaman Alat</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Katalog inventaris olahraga GOR dengan kode QR aset, cek stok real-time, dan riwayat pengembalian (FR-05).
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-6 items-start">
        {/* Equipment Catalog */}
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Stok Inventaris Tersedia</h2>
            <span className="text-xs text-slate-500 tabular-nums">{state.equipment.length} jenis alat</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4">QR Aset</th>
                  <th className="py-2.5 px-4">Nama Alat</th>
                  <th className="py-2.5 px-4">Kategori</th>
                  <th className="py-2.5 px-4 text-right">Stok</th>
                  <th className="py-2.5 px-4">Kondisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.equipment.map((item) => (
                  <tr
                    key={item.equipmentId}
                    onClick={() => setSelectedEq(item.equipmentId)}
                    className={`cursor-pointer transition-colors ${
                      selectedEq === item.equipmentId ? 'bg-[#eff8fc]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {item.qrAssetCode}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{item.name}</td>
                    <td className="py-3 px-4 text-slate-600">{item.category}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className={item.availableQty > 0 ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                        {item.availableQty}
                      </span>
                      <span className="text-slate-400"> / {item.totalQty}</span>
                    </td>
                    <td className={`py-3 px-4 font-medium ${item.conditionStatus === 'Baik' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {item.conditionStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Borrow Form */}
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Package className="h-4 w-4 text-[#f3931b]" />
            Ajukan Peminjaman Alat
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="eq-select" className="block text-xs font-semibold text-slate-700 mb-1">
                Pilih Alat
              </label>
              <select
                id="eq-select"
                value={selectedEq}
                onChange={(e) => setSelectedEq(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#0090d4] focus:outline-none"
              >
                {state.equipment.map((item) => (
                  <option key={item.equipmentId} value={item.equipmentId}>
                    {item.name} (Sisa: {item.availableQty})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eq-qty" className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah Unit
              </label>
              <input
                id="eq-qty"
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#0090d4] focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="eq-bkg" className="block text-xs font-semibold text-slate-700 mb-1">
                Tautkan ke Reservasi (Opsional)
              </label>
              <select
                id="eq-bkg"
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#0090d4] focus:outline-none"
              >
                <option value="">Peminjaman Mandiri</option>
                {myConfirmedBookings.map((b) => (
                  <option key={b.bookingId} value={b.bookingId}>
                    {b.bookingId} · {b.date} {b.timeSlotStart}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {okMsg && (
              <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                {okMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded bg-[#f3931b] py-2.5 text-xs font-bold text-white hover:bg-[#d97e0d] transition-colors"
            >
              Catat Peminjaman
            </button>
          </form>
        </section>
      </div>

      {/* Loans Table */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Riwayat Peminjaman &amp; Pengembalian</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4">Kode</th>
                <th className="py-2.5 px-4">Peminjam</th>
                <th className="py-2.5 px-4">Alat &amp; Jumlah</th>
                <th className="py-2.5 px-4">Jatuh Tempo</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Denda</th>
                {isAdmin && <th className="py-2.5 px-4 text-right">Verifikasi Kembali</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.loans.map((l) => (
                <tr key={l.loanId} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900">{l.loanId}</td>
                  <td className="py-3 px-4 text-slate-700">{l.userName}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {l.equipmentName} ({l.qty}x)
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600 tabular-nums">{l.dueAt}</td>
                  <td
                    className={`py-3 px-4 font-bold ${
                      l.status === 'Returned'
                        ? 'text-emerald-700'
                        : l.status === 'Overdue' || l.status === 'Lost' || l.status === 'Damaged'
                        ? 'text-red-600'
                        : 'text-[#0090d4]'
                    }`}
                  >
                    {l.status}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {l.penaltyAmount > 0 ? `Rp ${l.penaltyAmount.toLocaleString('id-ID')}` : '—'}
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {l.status === 'Active' || l.status === 'Overdue' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onReturn(l.loanId, 'Baik')}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Baik
                          </button>
                          <button
                            type="button"
                            onClick={() => onReturn(l.loanId, 'Rusak')}
                            className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                          >
                            Rusak
                          </button>
                          <button
                            type="button"
                            onClick={() => onReturn(l.loanId, 'Hilang')}
                            className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                          >
                            Hilang
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400">Selesai</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* ------------------- DAMAGE REPORT VIEW (FR-06) ------------------- */

interface DamageReportViewProps {
  state: SimGorState;
  user: SimUser;
  onSubmitReport: (input: {
    facilityId: string;
    title: string;
    description: string;
    severity: DamageSeverity;
    photoDataUrl?: string;
  }) => { ok: true } | { ok: false; error: string };
  onAdvanceStatus: (reportId: string, maintenanceCost?: number) => void;
}

const DAMAGE_STEP_LABEL: Record<string, string> = {
  Reported: 'Verifikasi',
  Verified: 'Mulai Perbaikan',
  InProgress: 'Tandai Selesai',
};

export const DamageReportView: React.FC<DamageReportViewProps> = ({
  state,
  user,
  onSubmitReport,
  onAdvanceStatus,
}) => {
  const [facilityId, setFacilityId] = useState(state.facilities[0]?.facilityId ?? 'fac-basket');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<DamageSeverity>('Medium');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const isAdmin = user.role === 'Administrator' || user.role === 'FacilityManager';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOkMsg(null);
    const res = onSubmitReport({ facilityId, title, description, severity, photoDataUrl });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setTitle('');
    setDescription('');
    setPhotoDataUrl(undefined);
    setOkMsg('Laporan kerusakan berhasil dikirim dan berstatus Reported.');
  };

  return (
    <div className="space-y-6 max-w-[1440px]">
      <div>
        <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Laporan Kerusakan</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Laporkan kerusakan fasilitas dengan foto bukti dan pantau progres perbaikan hingga Resolved (FR-06).
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.6fr] gap-6 items-start">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#f3931b]" />
            Kirim Laporan Baru
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="dmg-fac" className="block text-xs font-semibold text-slate-700 mb-1">
                Fasilitas
              </label>
              <select
                id="dmg-fac"
                value={facilityId}
                onChange={(e) => setFacilityId(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#0090d4] focus:outline-none"
              >
                {state.facilities.map((f) => (
                  <option key={f.facilityId} value={f.facilityId}>{f.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dmg-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Kerusakan
              </label>
              <input
                id="dmg-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Jaring gawang futsal robek"
                className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#0090d4] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Urgensi</label>
              <div className="flex gap-2">
                {(['Low', 'Medium', 'High'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSeverity(s)}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                      severity === s
                        ? 'bg-[#f3931b] text-white font-semibold'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="dmg-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Deskripsi Detail
              </label>
              <textarea
                id="dmg-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan posisi dan kondisi kerusakan..."
                className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#0090d4] focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center justify-center gap-2 rounded border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-600 cursor-pointer hover:border-[#0090d4]">
                <Upload className="h-4 w-4" />
                <span>{photoDataUrl ? 'Foto siap diunggah (klik untuk ganti)' : 'Unggah Foto Bukti (Opsional)'}</span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
              {photoDataUrl && (
                <img
                  src={photoDataUrl}
                  alt="Pratinjau foto kerusakan"
                  className="mt-2 h-28 w-full rounded object-cover border border-slate-200"
                />
              )}
            </div>

            {error && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {okMsg && (
              <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                {okMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded bg-[#f3931b] py-2.5 text-xs font-bold text-white hover:bg-[#d97e0d] transition-colors"
            >
              Kirim Laporan Kerusakan
            </button>
          </form>
        </section>

        {/* Reports Tracker */}
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">Pelacakan Status Laporan</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {state.damageReports.map((d) => {
              const facName = state.facilities.find((f) => f.facilityId === d.facilityId)?.name ?? d.facilityId;
              const nextLabel = DAMAGE_STEP_LABEL[d.status];
              return (
                <div key={d.reportId} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono font-bold text-slate-800">{d.reportId}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold text-[#0090d4]">{facName}</span>
                      <span className="text-slate-400">·</span>
                      <span className={d.severity === 'High' ? 'font-bold text-red-600' : d.severity === 'Medium' ? 'font-semibold text-amber-700' : 'text-slate-600'}>
                        {d.severity}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900">{d.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{d.description}</p>
                    <div className="mt-2 text-[11px] text-slate-500 tabular-nums">
                      Pelapor: {d.reporterName} ({d.reportedAt})
                      {d.maintenanceCost > 0 ? ` · Biaya: Rp ${d.maintenanceCost.toLocaleString('id-ID')}` : ''}
                    </div>
                    {d.photoDataUrl && (
                      <img
                        src={d.photoDataUrl}
                        alt={d.title}
                        className="mt-2.5 h-24 w-40 rounded object-cover border border-slate-200"
                      />
                    )}
                    {/* Clean linear progress indicator */}
                    <div className="mt-3 flex items-center gap-1.5 text-[11px]">
                      {(['Reported', 'Verified', 'InProgress', 'Resolved'] as const).map((step, idx) => {
                        const order = ['Reported', 'Verified', 'InProgress', 'Resolved'].indexOf(d.status);
                        const active = idx <= order;
                        return (
                          <React.Fragment key={step}>
                            <span className={active ? 'font-bold text-emerald-700' : 'text-slate-400'}>
                              {step}
                            </span>
                            {idx < 3 && <span className="text-slate-300">→</span>}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                  {isAdmin && nextLabel && (
                    <button
                      type="button"
                      onClick={() =>
                        onAdvanceStatus(d.reportId, d.status === 'InProgress' ? d.maintenanceCost || 450000 : undefined)
                      }
                      className="rounded bg-[#0090d4] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0077b2] whitespace-nowrap shrink-0"
                    >
                      {nextLabel}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
