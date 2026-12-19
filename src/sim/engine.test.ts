import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLE_USERS, createInitialState, addDaysIso } from './seed';
import {
  advanceDamageStatusAction,
  approveOrRejectBooking,
  borrowEquipmentAction,
  cancelBookingAction,
  completeBookingAction,
  findOccupyingBooking,
  returnEquipmentAction,
  scanQrCheckIn,
  submitBookingAction,
  submitDamageReportAction,
} from './engine';

test('regular booking auto-confirms with QR token and blocks duplicate slot', () => {
  const s0 = createInitialState();
  const date = addDaysIso(3);
  const r1 = submitBookingAction(s0, ROLE_USERS.Student, {
    facilityId: 'fac-basket',
    date,
    timeSlotStart: '08:00',
    timeSlotEnd: '09:00',
    bookingType: 'Regular',
    purpose: 'Latihan pagi',
  });
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  assert.equal(r1.booking.status, 'Confirmed');
  assert.ok(r1.booking.qrToken?.startsWith('SIMGOR-'));

  const r2 = submitBookingAction(r1.next, ROLE_USERS.Student, {
    facilityId: 'fac-basket',
    date,
    timeSlotStart: '08:00',
    timeSlotEnd: '09:00',
    bookingType: 'Regular',
    purpose: 'Coba bentrok',
  });
  assert.equal(r2.ok, false);
});

test('UKM booking holds slot as Pending, admin approval issues QR, cancel frees slot', () => {
  const s0 = createInitialState();
  const date = addDaysIso(4);
  const res = submitBookingAction(s0, ROLE_USERS.UKMCoordinator, {
    facilityId: 'fac-futsal',
    date,
    timeSlotStart: '13:00',
    timeSlotEnd: '14:00',
    bookingType: 'UKM',
    purpose: 'Latihan UKM',
  });
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.booking.status, 'Pending');
  assert.equal(res.booking.qrToken, undefined);

  const approved = approveOrRejectBooking(res.next, res.booking.bookingId, 'approve', 'Marwento');
  assert.equal(approved.ok, true);
  if (!approved.ok) return;
  const approvedB = approved.next.bookings.find((b) => b.bookingId === res.booking.bookingId)!;
  assert.equal(approvedB.status, 'Confirmed');
  assert.ok(approvedB.qrToken);

  const cancelled = cancelBookingAction(approved.next, res.booking.bookingId);
  assert.equal(cancelled.ok, true);
  if (!cancelled.ok) return;
  assert.equal(findOccupyingBooking(cancelled.next.bookings, 'fac-futsal', date, '13:00'), undefined);
});

test('check-in and complete keep slot occupied (markPast, F-13b)', () => {
  const s0 = createInitialState();
  const target = s0.bookings.find((b) => b.bookingId === 'BKG-2612-001')!;
  const scanned = scanQrCheckIn(s0, target.qrToken!, 'Marwento');
  assert.equal(scanned.ok, true);
  if (!scanned.ok) return;
  assert.equal(scanned.booking.status, 'CheckedIn');

  const completed = completeBookingAction(scanned.next, target.bookingId);
  const compB = completed.bookings.find((b) => b.bookingId === target.bookingId)!;
  assert.equal(compB.status, 'Completed');
  assert.ok(findOccupyingBooking(completed.bookings, target.facilityId, target.date, target.timeSlotStart));
});

test('equipment borrow decrements stock and return restores stock', () => {
  const s0 = createInitialState();
  const before = s0.equipment.find((e) => e.equipmentId === 'eq-01')!.availableQty;
  const bad = borrowEquipmentAction(s0, ROLE_USERS.Student, 'eq-01', 99);
  assert.equal(bad.ok, false);

  const ok = borrowEquipmentAction(s0, ROLE_USERS.Student, 'eq-01', 2);
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.next.equipment.find((e) => e.equipmentId === 'eq-01')!.availableQty, before - 2);

  const ret = returnEquipmentAction(ok.next, ok.loan.loanId, 'Baik', 'Marwento');
  assert.equal(ret.equipment.find((e) => e.equipmentId === 'eq-01')!.availableQty, before);
});

test('damage report progresses through Reported -> Verified -> InProgress -> Resolved', () => {
  const s0 = createInitialState();
  const created = submitDamageReportAction(s0, ROLE_USERS.Student, {
    facilityId: 'fac-voli',
    title: 'Net voli sobek',
    description: 'Sobek di bagian tengah net.',
    severity: 'Medium',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const id = created.next.damageReports[0].reportId;
  const s1 = advanceDamageStatusAction(created.next, id, 'Marwento');
  assert.equal(s1.damageReports[0].status, 'Verified');
  const s2 = advanceDamageStatusAction(s1, id, 'Marwento');
  assert.equal(s2.damageReports[0].status, 'InProgress');
  const s3 = advanceDamageStatusAction(s2, id, 'Marwento', 350000, 'Diganti baru');
  assert.equal(s3.damageReports[0].status, 'Resolved');
  assert.equal(s3.damageReports[0].maintenanceCost, 350000);
});
