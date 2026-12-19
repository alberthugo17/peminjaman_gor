import React, { useMemo, useState } from 'react';
import { ChevronDown, QrCode, Users } from 'lucide-react';
import { computeUtilizationByFacility } from '../sim/engine';
import { BookingRecord, SimGorState, SimUser } from '../sim/types';
import { NavPageId } from './BinusShell';

interface DashboardViewProps {
  state: SimGorState;
  user: SimUser;
  onNavigate: (page: NavPageId) => void;
  onShowQr: (booking: BookingRecord) => void;
  onMarkAllRead: () => void;
}

type TaskFilter = 'Semua' | 'Reservasi' | 'Check-In' | 'Alat' | 'Kerusakan';

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  user,
  onNavigate,
  onShowQr,
  onMarkAllRead,
}) => {
  const [period, setPeriod] = useState<'2026-ganjil' | 'minggu-ini' | 'bulan-ini'>('2026-ganjil');
  const [selectedFacility, setSelectedFacility] = useState<string>('all');
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('Semua');

  const utilizationData = useMemo(() => {
    const base = computeUtilizationByFacility(state);
    const mult = period === 'minggu-ini' ? 0.92 : period === 'bulan-ini' ? 1.0 : 1.06;
    const rows =
      selectedFacility === 'all'
        ? base
        : base.filter((r) => r.facilityId === selectedFacility);
    return rows.map((r) => ({
      ...r,
      avgRate: Math.min(95, Math.round(r.avgRate * (period === 'minggu-ini' ? 0.85 : 1))),
      activeRate: Math.min(98, Math.round(r.activeRate * mult)),
    }));
  }, [state, period, selectedFacility]);

  const nextBooking = useMemo(() => {
    const mine = state.bookings
      .filter(
        (b) =>
          (user.role === 'Administrator' || user.role === 'FacilityManager'
            ? true
            : b.userId === user.userId) &&
          (b.status === 'Confirmed' || b.status === 'CheckedIn' || b.status === 'Pending')
      )
      .sort((a, b) => `${a.date} ${a.timeSlotStart}`.localeCompare(`${b.date} ${b.timeSlotStart}`));
    return mine[0] ?? null;
  }, [state.bookings, user]);

  const tasks = useMemo(() => {
    const list: Array<{ id: string; category: Exclude<TaskFilter, 'Semua'>; title: string; detail: string; action: NavPageId }> = [];
    const pendingB = state.bookings.filter((b) => b.status === 'Pending');
    const overdueL = state.loans.filter((l) => l.status === 'Overdue' || l.status === 'Active');
    const openDmg = state.damageReports.filter((d) => d.status !== 'Resolved');
    const confirmedMine = state.bookings.filter((b) => b.status === 'Confirmed' && b.userId === user.userId);

    for (const b of confirmedMine) {
      const fName = state.facilities.find((f) => f.facilityId === b.facilityId)?.shortName ?? '';
      list.push({
        id: `t-ci-${b.bookingId}`,
        category: 'Check-In',
        title: `Siapkan QR Check-In — ${fName}`,
        detail: `${b.date} · ${b.timeSlotStart}–${b.timeSlotEnd} WIB`,
        action: 'my-qr',
      });
    }
    for (const b of pendingB) {
      const fName = state.facilities.find((f) => f.facilityId === b.facilityId)?.shortName ?? '';
      list.push({
        id: `t-bk-${b.bookingId}`,
        category: 'Reservasi',
        title: `Menunggu Approval: ${b.bookingType} ${fName}`,
        detail: `${b.userName} · ${b.date} ${b.timeSlotStart}`,
        action: user.role === 'Administrator' ? 'admin' : 'my-qr',
      });
    }
    for (const l of overdueL) {
      list.push({
        id: `t-ln-${l.loanId}`,
        category: 'Alat',
        title: `${l.status === 'Overdue' ? 'Terlambat' : 'Dipinjam'}: ${l.equipmentName} (${l.qty}x)`,
        detail: `Jatuh tempo: ${l.dueAt}`,
        action: 'inventory',
      });
    }
    for (const d of openDmg) {
      list.push({
        id: `t-dm-${d.reportId}`,
        category: 'Kerusakan',
        title: `${d.title}`,
        detail: `Status: ${d.status} · Prioritas ${d.severity}`,
        action: 'damage',
      });
    }

    return taskFilter === 'Semua' ? list : list.filter((t) => t.category === taskFilter);
  }, [state, user, taskFilter]);

  const unreadFeedCount = state.feed.filter((f) => f.unread).length;
  const facilityNameById = (id: string) => state.facilities.find((f) => f.facilityId === id)?.name ?? id;

  return (
    <div className="space-y-6 max-w-[1440px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Dashboard</h1>
        <button
          type="button"
          onClick={() => onNavigate('booking')}
          className="rounded bg-[#f3931b] px-4 py-2 text-xs font-bold text-white hover:bg-[#d97e0d] transition-colors whitespace-nowrap"
        >
          + Reservasi Lapangan
        </button>
      </div>

      {/* Top 2-Column Row matching BINUSMAYA (My Progress | Upcoming Class) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.85fr_1fr] gap-6 items-stretch">
        {/* Left: Utilisasi Lapangan */}
        <section className="flex flex-col">
          <h2 className="mb-2.5 text-[15px] font-normal text-[#555555]">Utilisasi Lapangan</h2>
          <div className="flex-1 rounded-lg border border-slate-200 bg-white p-4 sm:p-5 flex flex-col">
            {/* Dual bordered dropdown filters matching BINUSMAYA screenshot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <div className="relative">
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as typeof period)}
                  aria-label="Pilih periode utilisasi"
                  className="w-full appearance-none rounded border border-slate-300 bg-white py-2 pl-3.5 pr-11 text-[13px] text-slate-700 focus:border-[#0090d4] focus:outline-none"
                >
                  <option value="2026-ganjil">2026, Semester Ganjil</option>
                  <option value="bulan-ini">Desember 2026 (Bulanan)</option>
                  <option value="minggu-ini">Minggu Ini (7 Hari)</option>
                </select>
                <span className="pointer-events-none absolute inset-y-2 right-9 w-px bg-slate-200" />
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>

              <div className="relative">
                <select
                  value={selectedFacility}
                  onChange={(e) => setSelectedFacility(e.target.value)}
                  aria-label="Filter fasilitas GOR"
                  className="w-full appearance-none rounded border border-slate-300 bg-white py-2 pl-3.5 pr-11 text-[13px] text-slate-700 focus:border-[#0090d4] focus:outline-none"
                >
                  <option value="all">Semua Lapangan</option>
                  {state.facilities.map((f) => (
                    <option key={f.facilityId} value={f.facilityId}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute inset-y-2 right-9 w-px bg-slate-200" />
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {/* Horizontal Bar Chart (Gray #C7C7C7 vs BINUS Orange #F3931B) */}
            <div className="flex-1 rounded border border-slate-200 p-4 flex flex-col justify-between min-h-[250px]">
              <div>
                {/* Axis header */}
                <div className="hidden sm:grid sm:grid-cols-[185px_1fr] items-center mb-2 gap-3">
                  <div />
                  <div className="flex justify-between text-[11px] text-slate-500 tabular-nums border-b border-slate-400 pb-1">
                    <span>0%</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Rows */}
                <div className="space-y-4">
                  {utilizationData.map((row) => (
                    <div
                      key={row.facilityId}
                      className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-start sm:items-center gap-1.5 sm:gap-3"
                    >
                      <div className="flex items-baseline justify-between sm:block sm:text-right text-[12px] leading-snug text-slate-600 sm:pr-2">
                        <span className="font-medium sm:font-normal">{row.label}</span>
                        <div className="text-[10.5px] text-slate-400 tabular-nums">
                          {row.totalBookings} reservasi
                        </div>
                      </div>
                      <div className="relative py-1 border-l border-slate-400">
                        {/* Vertical guide lines */}
                        <div className="pointer-events-none absolute inset-0 flex justify-between">
                          <span className="w-px h-full bg-transparent" />
                          <span className="w-px h-full bg-slate-100" />
                          <span className="w-px h-full bg-slate-100" />
                          <span className="w-px h-full bg-slate-100" />
                          <span className="w-px h-full bg-slate-100" />
                        </div>
                        <div className="relative space-y-1">
                          <div
                            className="h-4 bg-[#c7c7c7] transition-all duration-300"
                            style={{ width: `${row.avgRate}%` }}
                            title={`Rata-rata GOR: ${row.avgRate}%`}
                          />
                          <div
                            className="h-4 bg-[#f3931b] transition-all duration-300"
                            style={{ width: `${row.activeRate}%` }}
                            title={`Okupansi Aktif: ${row.activeRate}%`}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex sm:hidden justify-between text-[10.5px] text-slate-500 tabular-nums border-t border-slate-300 pt-1 mt-2">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Legend footer matching screenshot */}
              <div className="mt-5 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-around gap-4 text-[11.5px] text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-3.5 w-3.5 bg-[#c7c7c7]" />
                  <span>Rata-rata Periode</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-3.5 w-3.5 bg-[#f3931b]" />
                  <span>Okupansi Aktif</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Reservasi Berikutnya (matching Upcoming Class card) */}
        <section className="flex flex-col">
          <h2 className="mb-2.5 text-[15px] font-normal text-[#555555]">Reservasi Berikutnya</h2>
          <div className="flex-1 rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-center">
            {nextBooking ? (
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#eff8fc] text-[#0090d4]">
                  <QrCode className="h-6 w-6" />
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#f3931b]">
                  {nextBooking.status === 'CheckedIn' ? 'Checked-In' : nextBooking.status} · {nextBooking.bookingType}
                </div>
                <h3 className="mt-1 text-[16px] font-bold text-slate-800">
                  {facilityNameById(nextBooking.facilityId)}
                </h3>
                <p className="mt-1 text-[13px] text-slate-600 tabular-nums">
                  {nextBooking.date} · {nextBooking.timeSlotStart}–{nextBooking.timeSlotEnd} WIB
                </p>
                <p className="mt-2 text-xs text-slate-500 max-w-xs leading-relaxed">
                  {nextBooking.purpose}
                </p>
                {nextBooking.qrToken && (
                  <div className="mt-4 font-mono text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-1.5">
                    {nextBooking.qrToken}
                  </div>
                )}
                <div className="mt-5 flex items-center gap-2">
                  {nextBooking.qrToken && (
                    <button
                      type="button"
                      onClick={() => onShowQr(nextBooking)}
                      className="rounded bg-[#f3931b] px-4 py-2 text-xs font-bold text-white hover:bg-[#d97e0d] transition-colors"
                    >
                      Tampilkan QR Pass
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('my-qr')}
                    className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Kelola Jadwal
                  </button>
                </div>
                <p className="mt-5 text-[11.5px] italic text-slate-400">
                  Tunjukkan QR ke petugas GOR maks. +15 menit setelah slot mulai.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center py-4">
                {/* Soft gray organic illustration echoing BINUSMAYA empty state */}
                <svg viewBox="0 0 220 180" className="w-44 h-36 mb-4" aria-hidden="true">
                  <path
                    d="M42,95 C30,45 78,18 128,28 C178,38 198,85 172,128 C148,166 78,172 52,135 Z"
                    fill="#d9d9d9"
                  />
                  <polygon points="88,48 158,36 142,102 74,108" fill="#ffffff" />
                  <path d="M98,108 C118,125 142,118 134,138 C126,154 156,150 168,142" fill="none" stroke="#ffffff" strokeWidth="4" strokeDasharray="7 6" strokeLinecap="round" />
                </svg>
                <div className="text-[15px] font-bold text-slate-800">Tidak ada reservasi aktif</div>
                <p className="mt-1.5 text-xs text-slate-500 max-w-[230px] leading-relaxed">
                  &ldquo;Jadwal teratur membuat olahraga lebih konsisten dan nyaman.&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('booking')}
                  className="mt-4 rounded bg-[#0090d4] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077b2]"
                >
                  Pilih Slot Lapangan
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bottom 2-Column Row matching BINUSMAYA (To Do List | Latest Forum Posts) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.25fr_1.45fr] gap-6 items-start">
        {/* Left: Daftar Pengingat (matching To Do List pill filter row) */}
        <section>
          <h2 className="mb-2.5 text-[15px] font-normal text-[#555555]">Daftar Tugas &amp; Pengingat</h2>
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="text-[13px] font-bold text-slate-800 mb-3 tabular-nums">
              {tasks.length} Tugas dalam 7 Hari.
            </div>
            <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-100">
              {(['Semua', 'Check-In', 'Reservasi', 'Alat', 'Kerusakan'] as const).map((tab) => {
                const active = taskFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTaskFilter(tab)}
                    className={`rounded-full px-4 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#f3931b] text-white font-semibold'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {tasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Tidak ada pengingat pada kategori ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 mt-1 max-h-[260px] overflow-y-auto">
                {tasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-slate-800 truncate">
                        {t.title}
                      </div>
                      <div className="text-[11.5px] text-slate-500 mt-0.5 tabular-nums">
                        {t.category} · {t.detail}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(t.action)}
                      className="rounded border border-slate-200 px-3 py-1 text-[11px] font-semibold text-[#0090d4] hover:bg-[#eff8fc] shrink-0 whitespace-nowrap"
                    >
                      Lihat
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Aktivitas Terbaru (matching Latest Forum Posts) */}
        <section id="simgor-activity-feed">
          <h2 className="mb-2.5 text-[15px] font-normal text-[#555555]">Aktivitas &amp; Notifikasi Terbaru</h2>
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
              <span className="text-[13px] font-bold text-slate-800">
                Semua aktivitas periode ini
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {unreadFeedCount}
                </span>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-[12px] text-slate-600 hover:text-[#0090d4] whitespace-nowrap"
                >
                  Tandai dibaca
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[330px] overflow-y-auto">
              {state.feed.map((item) => (
                <div key={item.id} className="px-5 py-4 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-3 h-2 w-2 rounded-full shrink-0 ${
                        item.unread ? 'bg-red-600' : 'bg-transparent'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="h-9 w-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 text-xs font-bold shrink-0">
                      {item.author
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[12px] leading-snug">
                          <span className="font-bold text-slate-900">{item.author}</span>
                          <span className="mx-1.5 text-slate-400">•</span>
                          <span className="font-medium text-[#f3931b]">{item.authorRole}</span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Users className="h-3.5 w-3.5" />
                          GOR
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {item.timestamp}
                      </div>
                      <div className="mt-2 text-[13.5px] font-bold text-slate-900">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
