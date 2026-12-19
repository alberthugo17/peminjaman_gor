import React, { useMemo, useState } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { findOccupyingBooking, generateHourlySlots } from '../sim/engine';
import { BookingRecord, BookingType, SimGorState, SimUser } from '../sim/types';
import { addDaysIso, getTodayIso } from '../sim/seed';

interface BookingViewProps {
  state: SimGorState;
  user: SimUser;
  onSubmitBooking: (input: {
    facilityId: string;
    date: string;
    timeSlotStart: string;
    timeSlotEnd: string;
    bookingType: BookingType;
    purpose: string;
  }) => { ok: true; booking: BookingRecord } | { ok: false; error: string };
  onShowQr: (booking: BookingRecord) => void;
}

export const BookingView: React.FC<BookingViewProps> = ({
  state,
  user,
  onSubmitBooking,
  onShowQr,
}) => {
  const [facilityId, setFacilityId] = useState(state.facilities[0]?.facilityId ?? 'fac-basket');
  const [date, setDate] = useState(addDaysIso(1));
  const [selectedSlot, setSelectedSlot] = useState<{ start: string; end: string } | null>(null);
  const [bookingType, setBookingType] = useState<BookingType>(
    user.role === 'UKMCoordinator' ? 'UKM' : 'Regular'
  );
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successBooking, setSuccessBooking] = useState<BookingRecord | null>(null);

  const facility = state.facilities.find((f) => f.facilityId === facilityId) ?? state.facilities[0];
  const slots = useMemo(
    () => generateHourlySlots(facility.openTime, facility.closeTime),
    [facility.openTime, facility.closeTime]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedSlot) {
      setError('Pilih salah satu slot jam yang tersedia terlebih dahulu.');
      return;
    }
    const res = onSubmitBooking({
      facilityId,
      date,
      timeSlotStart: selectedSlot.start,
      timeSlotEnd: selectedSlot.end,
      bookingType,
      purpose,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSuccessBooking(res.booking);
    setSelectedSlot(null);
    setPurpose('');
  };

  return (
    <div className="space-y-6 max-w-[1440px]">
      <div>
        <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Reservasi Lapangan</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Cek ketersediaan slot real-time dengan validasi anti double-booking (FR-02 &amp; FR-03). Jam operasional {facility.openTime}–{facility.closeTime} WIB.
        </p>
      </div>

      {/* Court selector row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {state.facilities.map((fac) => {
          const active = fac.facilityId === facilityId;
          return (
            <button
              key={fac.facilityId}
              type="button"
              onClick={() => {
                setFacilityId(fac.facilityId);
                setSelectedSlot(null);
                setError(null);
              }}
              className={`rounded-lg border p-4 text-left transition-colors ${
                active
                  ? 'border-[#0090d4] bg-[#eff8fc]'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">{fac.shortName}</span>
                <span className={`text-[11px] font-semibold ${fac.isActive ? 'text-emerald-700' : 'text-red-600'}`}>
                  {fac.isActive ? 'Aktif' : 'Perbaikan'}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-600">{fac.name}</div>
              <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {fac.location}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3 w-3" /> {fac.openTime}–{fac.closeTime}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-6 items-start">
        {/* Live Slot Availability Grid */}
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{facility.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">Kapasitas {facility.capacity} orang · Durasi {facility.slotDurationMin} menit/slot</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium">Tanggal:</span>
              <input
                type="date"
                min={getTodayIso()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedSlot(null);
                  setError(null);
                }}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0090d4] focus:outline-none tabular-nums"
              />
            </label>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {slots.map((slot) => {
              const occupied = findOccupyingBooking(state.bookings, facilityId, date, slot.start);
              const isSelected = selectedSlot?.start === slot.start;
              return (
                <button
                  key={slot.start}
                  type="button"
                  disabled={Boolean(occupied)}
                  onClick={() => {
                    setSelectedSlot(slot);
                    setError(null);
                  }}
                  className={`rounded-lg border px-3 py-3 text-left transition-colors ${
                    occupied
                      ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                      : isSelected
                      ? 'border-[#f3931b] bg-[#fff7ed] text-slate-900'
                      : 'border-slate-200 bg-white hover:border-[#0090d4] text-slate-800'
                  }`}
                >
                  <div className="font-mono text-xs font-bold tabular-nums">
                    {slot.start}–{slot.end}
                  </div>
                  <div
                    className={`mt-1 text-[11px] font-medium ${
                      occupied
                        ? occupied.status === 'Pending'
                          ? 'text-amber-700'
                          : 'text-slate-500'
                        : isSelected
                        ? 'text-[#d97e0d]'
                        : 'text-emerald-700'
                    }`}
                  >
                    {occupied ? occupied.status : isSelected ? 'Dipilih' : 'Tersedia'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-5 text-[11.5px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-emerald-600 bg-white" /> Tersedia
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[#f3931b] bg-[#fff7ed]" /> Dipilih
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-slate-100" /> Terisi / Pending Hold
            </span>
          </div>
        </section>

        {/* Booking Form */}
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CalendarCheck2 className="h-4 w-4 text-[#0090d4]" />
            Form Pengajuan Reservasi
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="rounded bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Lapangan</span>
                <span className="font-semibold text-slate-800">{facility.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span className="font-mono text-slate-800 tabular-nums">{date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Slot Jam</span>
                <span className="font-mono font-semibold text-[#0090d4] tabular-nums">
                  {selectedSlot ? `${selectedSlot.start}–${selectedSlot.end} WIB` : 'Belum dipilih'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Reservasi
              </label>
              <div className="flex flex-wrap gap-2">
                {(['Regular', 'UKM', 'Tournament'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setBookingType(t)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      bookingType === t
                        ? 'bg-[#f3931b] text-white font-semibold'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {bookingType === 'Regular'
                  ? 'Langsung Confirmed dan QR Code unik otomatis diterbitkan.'
                  : 'Status Pending (slot ditahan sementara) menunggu persetujuan Administrator.'}
              </p>
            </div>

            <div>
              <label htmlFor="booking-purpose" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tujuan Pemakaian
              </label>
              <textarea
                id="booking-purpose"
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Contoh: Latihan rutin basket mahasiswa angkatan 2026..."
                className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0090d4] focus:outline-none"
              />
            </div>

            {error && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded bg-[#f3931b] py-2.5 text-xs font-bold text-white hover:bg-[#d97e0d] transition-colors"
            >
              {bookingType === 'Regular' ? 'Konfirmasi & Terbitkan QR' : 'Ajukan Reservasi Khusus'}
            </button>
          </form>

          {successBooking && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                {successBooking.status === 'Confirmed'
                  ? 'Reservasi Berhasil Dikonfirmasi!'
                  : 'Pengajuan Disimpan (Menunggu Approval)'}
              </div>
              <p className="mt-1 text-emerald-700">
                Kode: <span className="font-mono font-semibold">{successBooking.bookingId}</span>
                {successBooking.qrToken ? ` · QR: ${successBooking.qrToken}` : ''}
              </p>
              {successBooking.qrToken && (
                <button
                  type="button"
                  onClick={() => onShowQr(successBooking)}
                  className="mt-2.5 rounded bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800"
                >
                  Lihat QR Pass
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
