import { BookingRecord, BookingType, DamageSeverity, EquipmentLoan, SimGorState, SimUser } from './types';

export function generateHourlySlots(openTime: string, closeTime: string): Array<{ start: string; end: string }> {
  const startH = parseInt(openTime.split(':')[0], 10);
  const endH = parseInt(closeTime.split(':')[0], 10);
  const slots: Array<{ start: string; end: string }> = [];
  for (let h = startH; h < endH; h++) {
    slots.push({
      start: `${String(h).padStart(2, '0')}:00`,
      end: `${String(h + 1).padStart(2, '0')}:00`,
    });
  }
  return slots;
}

export function generateQrToken(facilityCode: string, seq: number): string {
  const hash = Math.abs((seq * 2654435761) >>> 0).toString(16).toUpperCase().slice(0, 4).padStart(4, '0');
  const code = facilityCode.slice(0, 2).toUpperCase();
  return `SIMGOR-${code}${String(seq).padStart(2, '0')}-${hash}`;
}

/**
 * Checks whether a slot is occupied by an active booking (Pending hold, Confirmed, CheckedIn, or Completed past).
 * Cancelled, Rejected, and Expired bookings free the slot (F-06, F-13).
 */
export function findOccupyingBooking(
  bookings: BookingRecord[],
  facilityId: string,
  date: string,
  timeSlotStart: string
): BookingRecord | undefined {
  return bookings.find(
    (b) =>
      b.facilityId === facilityId &&
      b.date === date &&
      b.timeSlotStart === timeSlotStart &&
      (b.status === 'Pending' ||
        b.status === 'Confirmed' ||
        b.status === 'CheckedIn' ||
        b.status === 'Completed')
  );
}

export function submitBookingAction(
  state: SimGorState,
  user: SimUser,
  input: {
    facilityId: string;
    date: string;
    timeSlotStart: string;
    timeSlotEnd: string;
    bookingType: BookingType;
    purpose: string;
  }
): { ok: true; next: SimGorState; booking: BookingRecord } | { ok: false; error: string } {
  if (!input.purpose.trim()) {
    return { ok: false, error: 'Tujuan pemakaian wajib diisi.' };
  }
  const facility = state.facilities.find((f) => f.facilityId === input.facilityId);
  if (!facility || !facility.isActive) {
    return { ok: false, error: 'Fasilitas sedang tidak aktif atau dalam pemeliharaan.' };
  }
  const conflict = findOccupyingBooking(state.bookings, input.facilityId, input.date, input.timeSlotStart);
  if (conflict) {
    return {
      ok: false,
      error: `Slot bentrok: sudah digunakan (${conflict.status}) oleh ${conflict.userName}.`,
    };
  }

  const seq = state.bookings.length + 1;
  const bookingId = `BKG-2612-${String(seq).padStart(3, '0')}`;
  const needsApproval = input.bookingType === 'UKM' || input.bookingType === 'Tournament';
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const qrStartMin = parseInt(input.timeSlotStart.split(':')[1], 10) + 15;
  const qrExpH = input.timeSlotStart.split(':')[0];

  const booking: BookingRecord = {
    bookingId,
    userId: user.userId,
    userName: user.name,
    userRole: user.role,
    facilityId: input.facilityId,
    date: input.date,
    timeSlotStart: input.timeSlotStart,
    timeSlotEnd: input.timeSlotEnd,
    bookingType: input.bookingType,
    purpose: input.purpose.trim(),
    status: needsApproval ? 'Pending' : 'Confirmed',
    qrToken: needsApproval ? undefined : generateQrToken(facility.shortName, seq),
    qrExpiresAt: needsApproval ? undefined : `${input.date} ${qrExpH}:${String(qrStartMin).padStart(2, '0')}`,
    createdAt: nowStr,
  };

  return {
    ok: true,
    booking,
    next: {
      ...state,
      bookings: [booking, ...state.bookings],
      feed: [
        {
          id: `fd-${Date.now()}`,
          author: user.name.toUpperCase(),
          authorRole: user.roleLabel,
          title: needsApproval
            ? `Pengajuan Reservasi ${input.bookingType} (${bookingId})`
            : `Reservasi Dikonfirmasi & QR Terbit (${bookingId})`,
          subtitle: `${facility.name} · ${input.date} ${input.timeSlotStart}–${input.timeSlotEnd} WIB`,
          timestamp: `${nowStr} UTC+7`,
          unread: true,
          category: 'booking',
        },
        ...state.feed,
      ],
    },
  };
}

export function cancelBookingAction(
  state: SimGorState,
  bookingId: string
): { ok: true; next: SimGorState } | { ok: false; error: string } {
  const b = state.bookings.find((x) => x.bookingId === bookingId);
  if (!b) return { ok: false, error: 'Reservasi tidak ditemukan.' };
  if (b.status !== 'Pending' && b.status !== 'Confirmed') {
    return { ok: false, error: `Reservasi dengan status ${b.status} tidak dapat dibatalkan.` };
  }
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  return {
    ok: true,
    next: {
      ...state,
      bookings: state.bookings.map((x) =>
        x.bookingId === bookingId ? { ...x, status: 'Cancelled', cancelledAt: nowStr } : x
      ),
    },
  };
}

export function approveOrRejectBooking(
  state: SimGorState,
  bookingId: string,
  decision: 'approve' | 'reject',
  adminName: string,
  reason?: string
): { ok: true; next: SimGorState } | { ok: false; error: string } {
  const b = state.bookings.find((x) => x.bookingId === bookingId);
  if (!b || b.status !== 'Pending') {
    return { ok: false, error: 'Hanya reservasi berstatus Pending yang dapat diproses.' };
  }
  const facility = state.facilities.find((f) => f.facilityId === b.facilityId);
  const seq = state.bookings.indexOf(b) + 1;
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  if (decision === 'approve') {
    const token = generateQrToken(facility?.shortName ?? 'GR', seq + 50);
    return {
      ok: true,
      next: {
        ...state,
        bookings: state.bookings.map((x) =>
          x.bookingId === bookingId
            ? {
                ...x,
                status: 'Confirmed',
                qrToken: token,
                qrExpiresAt: `${x.date} ${x.timeSlotStart.split(':')[0]}:15`,
              }
            : x
        ),
        feed: [
          {
            id: `fd-${Date.now()}`,
            author: adminName.toUpperCase(),
            authorRole: 'Administrator',
            title: `Reservasi ${bookingId} Disetujui & QR Diterbitkan`,
            subtitle: `${facility?.name ?? ''} · ${b.date} ${b.timeSlotStart} WIB`,
            timestamp: `${nowStr} UTC+7`,
            unread: true,
            category: 'booking',
          },
          ...state.feed,
        ],
      },
    };
  }

  return {
    ok: true,
    next: {
      ...state,
      bookings: state.bookings.map((x) =>
        x.bookingId === bookingId
          ? {
              ...x,
              status: 'Rejected',
              rejectionReason: reason?.trim() || 'Jadwal berbenturan dengan agenda kampus.',
            }
          : x
      ),
    },
  };
}

export function scanQrCheckIn(
  state: SimGorState,
  qrToken: string,
  adminName: string
): { ok: true; next: SimGorState; booking: BookingRecord } | { ok: false; error: string } {
  const token = qrToken.trim().toUpperCase();
  const b = state.bookings.find((x) => x.qrToken?.toUpperCase() === token);
  if (!b) return { ok: false, error: `Token QR "${token}" tidak ditemukan.` };
  if (b.status !== 'Confirmed') {
    return { ok: false, error: `Token tidak aktif (status saat ini: ${b.status}).` };
  }
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const updated: BookingRecord = {
    ...b,
    status: 'CheckedIn',
    checkedInAt: nowStr,
    checkedInBy: adminName,
  };
  return {
    ok: true,
    booking: updated,
    next: {
      ...state,
      bookings: state.bookings.map((x) => (x.bookingId === b.bookingId ? updated : x)),
    },
  };
}

export function completeBookingAction(state: SimGorState, bookingId: string): SimGorState {
  // F-13b: Completed archives the slot (markPast) — NEVER reopens availability.
  return {
    ...state,
    bookings: state.bookings.map((x) =>
      x.bookingId === bookingId && x.status === 'CheckedIn'
        ? { ...x, status: 'Completed' }
        : x
    ),
  };
}

export function borrowEquipmentAction(
  state: SimGorState,
  user: SimUser,
  equipmentId: string,
  qty: number,
  bookingId?: string
): { ok: true; next: SimGorState; loan: EquipmentLoan } | { ok: false; error: string } {
  const item = state.equipment.find((e) => e.equipmentId === equipmentId);
  if (!item) return { ok: false, error: 'Alat tidak ditemukan.' };
  if (qty <= 0 || !Number.isInteger(qty)) return { ok: false, error: 'Jumlah minimal 1 unit.' };
  if (item.availableQty < qty) {
    return { ok: false, error: `Stok tidak mencukupi. Tersedia hanya ${item.availableQty} unit.` };
  }
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 1);
  const dueStr = `${dueDate.toISOString().slice(0, 10)} 18:00`;

  const loan: EquipmentLoan = {
    loanId: `LN-2612-${String(state.loans.length + 1).padStart(2, '0')}`,
    userId: user.userId,
    userName: user.name,
    equipmentId,
    equipmentName: item.name,
    qty,
    bookingId: bookingId || undefined,
    borrowedAt: nowStr,
    dueAt: dueStr,
    status: 'Active',
    conditionBorrow: 'Baik',
    penaltyAmount: 0,
  };

  return {
    ok: true,
    loan,
    next: {
      ...state,
      equipment: state.equipment.map((e) =>
        e.equipmentId === equipmentId ? { ...e, availableQty: e.availableQty - qty } : e
      ),
      loans: [loan, ...state.loans],
    },
  };
}

export function returnEquipmentAction(
  state: SimGorState,
  loanId: string,
  condition: 'Baik' | 'Rusak' | 'Hilang',
  adminName: string
): SimGorState {
  const loan = state.loans.find((l) => l.loanId === loanId);
  if (!loan || (loan.status !== 'Active' && loan.status !== 'Overdue')) return state;
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const penalty =
    condition === 'Hilang' ? 150000 * loan.qty : condition === 'Rusak' ? 50000 : loan.penaltyAmount;
  const restoreQty = condition === 'Baik' ? loan.qty : 0;

  return {
    ...state,
    equipment: state.equipment.map((e) =>
      e.equipmentId === loan.equipmentId
        ? { ...e, availableQty: Math.min(e.totalQty, e.availableQty + restoreQty) }
        : e
    ),
    loans: state.loans.map((l) =>
      l.loanId === loanId
        ? {
            ...l,
            returnedAt: nowStr,
            status: condition === 'Baik' ? 'Returned' : condition === 'Rusak' ? 'Damaged' : 'Lost',
            conditionReturn: condition,
            penaltyAmount: penalty,
            penaltyNote:
              condition === 'Baik'
                ? l.penaltyNote
                : `Pengembalian ${condition.toLowerCase()} — denda tercatat`,
            verifiedBy: adminName,
          }
        : l
    ),
  };
}

export function submitDamageReportAction(
  state: SimGorState,
  user: SimUser,
  input: {
    facilityId: string;
    title: string;
    description: string;
    severity: DamageSeverity;
    photoDataUrl?: string;
  }
): { ok: true; next: SimGorState } | { ok: false; error: string } {
  if (!input.title.trim() || !input.description.trim()) {
    return { ok: false, error: 'Judul dan deskripsi kerusakan wajib diisi.' };
  }
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const reportId = `DMG-2612-${String(state.damageReports.length + 1).padStart(2, '0')}`;
  return {
    ok: true,
    next: {
      ...state,
      damageReports: [
        {
          reportId,
          reporterId: user.userId,
          reporterName: user.name,
          reporterRole: user.roleLabel,
          facilityId: input.facilityId,
          title: input.title.trim(),
          description: input.description.trim(),
          severity: input.severity,
          status: 'Reported',
          photoDataUrl: input.photoDataUrl,
          maintenanceCost: 0,
          reportedAt: nowStr,
        },
        ...state.damageReports,
      ],
      feed: [
        {
          id: `fd-${Date.now()}`,
          author: user.name.toUpperCase(),
          authorRole: user.roleLabel,
          title: `Laporan Kerusakan Baru (${reportId})`,
          subtitle: input.title.trim(),
          timestamp: `${nowStr} UTC+7`,
          unread: true,
          category: 'damage',
        },
        ...state.feed,
      ],
    },
  };
}

export function advanceDamageStatusAction(
  state: SimGorState,
  reportId: string,
  adminName: string,
  maintenanceCost?: number,
  resolutionNote?: string
): SimGorState {
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  return {
    ...state,
    damageReports: state.damageReports.map((d) => {
      if (d.reportId !== reportId) return d;
      if (d.status === 'Reported') return { ...d, status: 'Verified', assignedAdmin: adminName };
      if (d.status === 'Verified') return { ...d, status: 'InProgress', assignedAdmin: adminName };
      if (d.status === 'InProgress') {
        return {
          ...d,
          status: 'Resolved',
          assignedAdmin: adminName,
          resolvedAt: nowStr,
          maintenanceCost: maintenanceCost ?? d.maintenanceCost,
          resolutionNote: resolutionNote || 'Perbaikan selesai dan fasilitas siap digunakan kembali.',
        };
      }
      return d;
    }),
  };
}

export function computeUtilizationByFacility(state: SimGorState): Array<{
  facilityId: string;
  label: string;
  avgRate: number;
  activeRate: number;
  totalBookings: number;
}> {
  return state.facilities.map((fac) => {
    const facBookings = state.bookings.filter((b) => b.facilityId === fac.facilityId);
    const active = facBookings.filter((b) =>
      b.status === 'Confirmed' || b.status === 'CheckedIn' || b.status === 'Completed' || b.status === 'Pending'
    ).length;
    const baseSlots = 13; // 06:00–19:00
    const avgRate = Math.min(95, Math.round((facBookings.length / 8) * 38 + 22));
    const activeRate = Math.min(96, Math.round((active / baseSlots) * 100 + 28));
    return {
      facilityId: fac.facilityId,
      label: fac.name,
      avgRate,
      activeRate,
      totalBookings: facBookings.length,
    };
  });
}

export function buildCsvExport(state: SimGorState): string {
  const header = ['BookingID', 'Tanggal', 'Slot', 'Fasilitas', 'Pemesan', 'Tipe', 'Status', 'QRToken'].join(',');
  const rows = state.bookings.map((b) => {
    const fac = state.facilities.find((f) => f.facilityId === b.facilityId)?.name ?? b.facilityId;
    return [
      b.bookingId,
      b.date,
      `${b.timeSlotStart}-${b.timeSlotEnd}`,
      `"${fac}"`,
      `"${b.userName}"`,
      b.bookingType,
      b.status,
      b.qrToken ?? '',
    ].join(',');
  });
  return [header, ...rows].join('\n');
}
