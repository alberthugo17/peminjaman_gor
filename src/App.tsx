/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Copy, Check, X, RotateCcw } from 'lucide-react';
import {
  advanceDamageStatusAction,
  approveOrRejectBooking,
  borrowEquipmentAction,
  cancelBookingAction,
  completeBookingAction,
  returnEquipmentAction,
  scanQrCheckIn,
  submitBookingAction,
  submitDamageReportAction,
} from './sim/engine';
import { ROLE_USERS, createInitialState } from './sim/seed';
import { BookingRecord, BookingType, DamageSeverity, SimGorState, UserRole } from './sim/types';
import { BinusShell, NavPageId } from './components/BinusShell';
import { DashboardView } from './components/DashboardView';
import { BookingView } from './components/BookingView';
import { MyBookingsQrView } from './components/MyBookingsQrView';
import { DamageReportView, InventoryView } from './components/InventoryDamageViews';
import { AdminView, ReportsView } from './components/AdminReportsViews';
import { QrCodeSvg } from './components/QrCodeSvg';

const STORAGE_KEY = 'simgor_binus_state_v1';

function loadInitialState(): SimGorState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<SimGorState>;
    if (
      parsed &&
      parsed.currentRole &&
      Array.isArray(parsed.facilities) &&
      Array.isArray(parsed.bookings) &&
      Array.isArray(parsed.equipment) &&
      Array.isArray(parsed.loans) &&
      Array.isArray(parsed.damageReports) &&
      Array.isArray(parsed.feed)
    ) {
      return parsed as SimGorState;
    }
  } catch {
    // Fallback to clean seed data if localStorage is unavailable or corrupted.
  }
  return createInitialState();
}

export default function App() {
  const [state, setState] = useState<SimGorState>(loadInitialState);
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [qrModalBooking, setQrModalBooking] = useState<BookingRecord | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const user = ROLE_USERS[state.currentRole];

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts.
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Close QR modal on Escape
  useEffect(() => {
    if (!qrModalBooking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrModalBooking(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrModalBooking]);

  const unreadCount = useMemo(
    () => state.feed.filter((f) => f.unread).length,
    [state.feed]
  );

  const pendingCount = useMemo(
    () => state.bookings.filter((b) => b.status === 'Pending').length,
    [state.bookings]
  );

  const handleChangeRole = useCallback(
    (nextRole: UserRole) => {
      setState((prev) => ({ ...prev, currentRole: nextRole }));
      const nextUser = ROLE_USERS[nextRole];
      if (activePage === 'admin' && nextRole !== 'Administrator' && nextRole !== 'FacilityManager') {
        setActivePage('dashboard');
      }
      showToast(`Peran aktif beralih ke ${nextUser.roleLabel} (${nextUser.name}).`, 'info');
    },
    [activePage, showToast]
  );

  const handleOpenNotifications = useCallback(() => {
    setActivePage('dashboard');
    window.setTimeout(() => {
      const feedSection = document.getElementById('simgor-activity-feed');
      if (feedSection) {
        feedSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
  }, []);

  const handleMarkAllRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      feed: prev.feed.map((f) => (f.unread ? { ...f, unread: false } : f)),
    }));
    showToast('Semua aktivitas ditandai telah dibaca.', 'success');
  }, [showToast]);

  const handleSubmitBooking = useCallback(
    (input: {
      facilityId: string;
      date: string;
      timeSlotStart: string;
      timeSlotEnd: string;
      bookingType: BookingType;
      purpose: string;
    }) => {
      const res = submitBookingAction(state, user, input);
      if (res.ok) {
        setState(res.next);
        showToast(
          res.booking.status === 'Confirmed'
            ? `Reservasi ${res.booking.bookingId} dikonfirmasi & QR diterbitkan.`
            : `Pengajuan ${res.booking.bookingId} menunggu persetujuan Admin.`,
          'success'
        );
        return { ok: true as const, booking: res.booking };
      }
      return { ok: false as const, error: res.error };
    },
    [state, user, showToast]
  );

  const handleCancelBooking = useCallback(
    (bookingId: string) => {
      const res = cancelBookingAction(state, bookingId);
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      setState(res.next);
      if (qrModalBooking?.bookingId === bookingId) {
        setQrModalBooking(null);
      }
      showToast(`Reservasi ${bookingId} dibatalkan dan slot kembali tersedia.`, 'info');
    },
    [state, qrModalBooking, showToast]
  );

  const handleApproveReject = useCallback(
    (bookingId: string, decision: 'approve' | 'reject', reason?: string) => {
      const res = approveOrRejectBooking(state, bookingId, decision, user.name, reason);
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      setState(res.next);
      showToast(
        decision === 'approve'
          ? `Reservasi ${bookingId} disetujui & QR Code diterbitkan.`
          : `Reservasi ${bookingId} ditolak (Rejected).`,
        decision === 'approve' ? 'success' : 'info'
      );
    },
    [state, user.name, showToast]
  );

  const handleScanQr = useCallback(
    (token: string) => {
      const res = scanQrCheckIn(state, token, user.name);
      if (!res.ok) {
        showToast(res.error, 'error');
        return { ok: false as const, error: res.error };
      }
      setState(res.next);
      showToast(`Check-In berhasil untuk ${res.booking.bookingId}.`, 'success');
      return { ok: true as const, booking: res.booking };
    },
    [state, user.name, showToast]
  );

  const handleCompleteBooking = useCallback(
    (bookingId: string) => {
      setState((prev) => completeBookingAction(prev, bookingId));
      showToast(`Sesi ${bookingId} diselesaikan dan diarsipkan.`, 'success');
    },
    [showToast]
  );

  const handleToggleFacility = useCallback(
    (facilityId: string) => {
      setState((prev) => ({
        ...prev,
        facilities: prev.facilities.map((f) =>
          f.facilityId === facilityId ? { ...f, isActive: !f.isActive } : f
        ),
      }));
      showToast('Status operasional fasilitas diperbarui.', 'info');
    },
    [showToast]
  );

  const handleBorrowEquipment = useCallback(
    (equipmentId: string, qty: number, bookingId?: string) => {
      const res = borrowEquipmentAction(state, user, equipmentId, qty, bookingId);
      if (!res.ok) return { ok: false as const, error: res.error };
      setState(res.next);
      showToast(`Peminjaman ${res.loan.loanId} berhasil dicatat.`, 'success');
      return { ok: true as const, loan: res.loan };
    },
    [state, user, showToast]
  );

  const handleReturnEquipment = useCallback(
    (loanId: string, condition: 'Baik' | 'Rusak' | 'Hilang') => {
      setState((prev) => returnEquipmentAction(prev, loanId, condition, user.name));
      showToast(`Pengembalian ${loanId} dicatat dengan kondisi ${condition}.`, 'success');
    },
    [user.name, showToast]
  );

  const handleSubmitDamageReport = useCallback(
    (input: {
      facilityId: string;
      title: string;
      description: string;
      severity: DamageSeverity;
      photoDataUrl?: string;
    }) => {
      const res = submitDamageReportAction(state, user, input);
      if (!res.ok) return { ok: false as const, error: res.error };
      setState(res.next);
      showToast('Laporan kerusakan dikirim dengan status Reported.', 'success');
      return { ok: true as const };
    },
    [state, user, showToast]
  );

  const handleAdvanceDamageStatus = useCallback(
    (reportId: string, maintenanceCost?: number) => {
      setState((prev) => advanceDamageStatusAction(prev, reportId, user.name, maintenanceCost));
      showToast(`Status laporan ${reportId} diperbarui.`, 'success');
    },
    [user.name, showToast]
  );

  const handleResetDemo = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    setActivePage('dashboard');
    setQrModalBooking(null);
    showToast('Data demo berhasil dikembalikan ke kondisi awal.', 'info');
  }, [showToast]);

  const handleCopyToken = async (token: string) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 1800);
    } catch {
      showToast('Salin token manual: ' + token, 'info');
    }
  };

  const facilityName = (id: string) =>
    state.facilities.find((f) => f.facilityId === id)?.name ?? id;

  return (
    <BinusShell
      activePage={activePage}
      onNavigate={setActivePage}
      currentRole={state.currentRole}
      onChangeRole={handleChangeRole}
      unreadCount={unreadCount}
      pendingCount={pendingCount}
      onOpenNotifications={handleOpenNotifications}
    >
      {activePage === 'dashboard' && (
        <DashboardView
          state={state}
          user={user}
          onNavigate={setActivePage}
          onShowQr={(b) => {
            setCopiedToken(false);
            setQrModalBooking(b);
          }}
          onMarkAllRead={handleMarkAllRead}
        />
      )}

      {activePage === 'booking' && (
        <BookingView
          state={state}
          user={user}
          onSubmitBooking={handleSubmitBooking}
          onShowQr={(b) => {
            setCopiedToken(false);
            setQrModalBooking(b);
          }}
        />
      )}

      {activePage === 'my-qr' && (
        <MyBookingsQrView
          state={state}
          user={user}
          onShowQr={(b) => {
            setCopiedToken(false);
            setQrModalBooking(b);
          }}
          onCancelBooking={handleCancelBooking}
        />
      )}

      {activePage === 'inventory' && (
        <InventoryView
          state={state}
          user={user}
          onBorrow={handleBorrowEquipment}
          onReturn={handleReturnEquipment}
        />
      )}

      {activePage === 'damage' && (
        <DamageReportView
          state={state}
          user={user}
          onSubmitReport={handleSubmitDamageReport}
          onAdvanceStatus={handleAdvanceDamageStatus}
        />
      )}

      {activePage === 'admin' && (
        <AdminView
          state={state}
          onApproveReject={handleApproveReject}
          onScanQr={handleScanQr}
          onCompleteBooking={handleCompleteBooking}
          onToggleFacility={handleToggleFacility}
        />
      )}

      {activePage === 'reports' && <ReportsView state={state} />}

      {/* Subtle footer utility bar to reset dummy data */}
      <footer className="mt-8 pt-4 border-t border-slate-200 max-w-[1440px] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 no-print">
        <span>SIM-GOR BINUS@Malang · Prototype Data Dummy (tersimpan di browser lokal)</span>
        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-[#0090d4] transition-colors"
        >
          <RotateCcw className="h-3 w-3" />
          Reset Data Demo
        </button>
      </footer>

      {/* QR Pass Modal */}
      {qrModalBooking && qrModalBooking.qrToken && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQrModalBooking(null);
          }}
        >
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#0090d4] px-5 py-3.5 text-white">
              <div>
                <h2 id="qr-modal-title" className="text-sm font-bold leading-tight">
                  QR Pass Akses GOR
                </h2>
                <div className="text-[11px] text-white/85 font-mono">{qrModalBooking.bookingId}</div>
              </div>
              <button
                type="button"
                onClick={() => setQrModalBooking(null)}
                aria-label="Tutup QR Pass"
                className="rounded p-1 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 flex flex-col items-center text-center">
              <QrCodeSvg value={qrModalBooking.qrToken} size={184} />

              <div className="mt-4 w-full flex items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="font-mono text-xs font-bold text-slate-900 tracking-wide">
                  {qrModalBooking.qrToken}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyToken(qrModalBooking.qrToken!)}
                  className="inline-flex items-center gap-1 rounded bg-white border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {copiedToken ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" /> Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Salin
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 w-full text-left text-xs space-y-1.5 border-t border-slate-100 pt-3">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Fasilitas</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {facilityName(qrModalBooking.facilityId)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Pemesan</span>
                  <span className="text-slate-800">{qrModalBooking.userName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Jadwal</span>
                  <span className="font-mono text-slate-800 tabular-nums">
                    {qrModalBooking.date} · {qrModalBooking.timeSlotStart}–{qrModalBooking.timeSlotEnd}
                  </span>
                </div>
                {qrModalBooking.qrExpiresAt && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Batas Check-In</span>
                    <span className="font-mono text-[#f3931b] font-semibold tabular-nums">
                      {qrModalBooking.qrExpiresAt} WIB
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Status</span>
                  <span className="font-bold text-[#0090d4]">{qrModalBooking.status}</span>
                </div>
              </div>

              <p className="mt-3 text-[11px] text-slate-500">
                Tunjukkan token ini kepada petugas GOR saat memasuki lapangan (+15 menit toleransi).
              </p>

              <button
                type="button"
                onClick={() => setQrModalBooking(null)}
                className="mt-4 w-full rounded bg-[#f3931b] py-2 text-xs font-bold text-white hover:bg-[#d97e0d]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : toast.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-[#0090d4]/30 bg-white text-slate-800'
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.tone === 'success'
                ? 'text-emerald-600'
                : toast.tone === 'error'
                ? 'text-red-600'
                : 'text-[#0090d4]'
            }`}
          />
          <span>{toast.text}</span>
        </div>
      )}
    </BinusShell>
  );
}
