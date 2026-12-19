import React, { useMemo, useState } from 'react';
import { QrCode, XCircle } from 'lucide-react';
import { BookingRecord, BookingStatus, SimGorState, SimUser } from '../sim/types';

interface MyBookingsQrViewProps {
  state: SimGorState;
  user: SimUser;
  onShowQr: (booking: BookingRecord) => void;
  onCancelBooking: (bookingId: string) => void;
}

const STATUS_STYLE: Record<BookingStatus, string> = {
  Pending: 'text-amber-700',
  Confirmed: 'text-[#0090d4]',
  CheckedIn: 'text-emerald-700',
  Completed: 'text-slate-600',
  Rejected: 'text-red-700',
  Cancelled: 'text-red-600',
  Expired: 'text-orange-700',
};

export const MyBookingsQrView: React.FC<MyBookingsQrViewProps> = ({
  state,
  user,
  onShowQr,
  onCancelBooking,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Semua' | BookingStatus>('Semua');

  const isPrivileged = user.role === 'Administrator' || user.role === 'FacilityManager';

  const rows = useMemo(() => {
    return state.bookings.filter((b) => {
      if (!isPrivileged && b.userId !== user.userId) return false;
      if (statusFilter !== 'Semua' && b.status !== statusFilter) return false;
      return true;
    });
  }, [state.bookings, user, isPrivileged, statusFilter]);

  return (
    <div className="space-y-5 max-w-[1440px]">
      <div>
        <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Jadwal &amp; QR Saya</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          {isPrivileged
            ? 'Seluruh riwayat reservasi lapangan GOR BINUS@Malang.'
            : 'QR Code diterbitkan unik per booking saat berstatus Confirmed. Pembatalan membuka slot kembali secara otomatis.'}
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 px-5 py-3.5 border-b border-slate-200">
          {(['Semua', 'Confirmed', 'Pending', 'CheckedIn', 'Completed', 'Cancelled', 'Rejected', 'Expired'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#f3931b] text-white font-semibold'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Lapangan</th>
                <th className="py-3 px-4">Jadwal</th>
                <th className="py-3 px-4">Pemesan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Token QR</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Tidak ada data reservasi untuk filter ini.
                  </td>
                </tr>
              ) : (
                rows.map((b) => {
                  const facName = state.facilities.find((f) => f.facilityId === b.facilityId)?.name ?? b.facilityId;
                  const canCancel = b.status === 'Pending' || b.status === 'Confirmed';
                  return (
                    <tr key={b.bookingId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {b.bookingId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{facName}</div>
                        <div className="text-[11px] text-slate-500">{b.bookingType} · {b.purpose}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {b.date} · {b.timeSlotStart}–{b.timeSlotEnd}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{b.userName}</td>
                      <td className={`py-3 px-4 font-bold whitespace-nowrap ${STATUS_STYLE[b.status]}`}>
                        {b.status}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {b.qrToken ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {b.qrToken && (
                            <button
                              type="button"
                              onClick={() => onShowQr(b)}
                              className="inline-flex items-center gap-1 rounded border border-[#0090d4] bg-[#eff8fc] px-2.5 py-1 text-[11px] font-semibold text-[#0090d4] hover:bg-[#0090d4] hover:text-white transition-colors"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              QR Pass
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => onCancelBooking(b.bookingId)}
                              className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Batalkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
