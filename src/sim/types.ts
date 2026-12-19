export type UserRole =
  | 'Student'
  | 'UKMCoordinator'
  | 'Administrator'
  | 'FacilityManager';

export type FacilityType = 'Basketball' | 'Futsal' | 'Volleyball' | 'Badminton';

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'CheckedIn'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled'
  | 'Expired';

export type BookingType = 'Regular' | 'UKM' | 'Tournament';

export type LoanStatus = 'Active' | 'Returned' | 'Overdue' | 'Lost' | 'Damaged';

export type DamageStatus = 'Reported' | 'Verified' | 'InProgress' | 'Resolved';

export type DamageSeverity = 'Low' | 'Medium' | 'High';

export interface SimUser {
  userId: string;
  binusianId: string;
  ssoSubjectId: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  subtitle: string;
  campus: string;
  assignedHall?: string;
}

export interface SportsFacility {
  facilityId: string;
  name: string;
  shortName: string;
  facilityType: FacilityType;
  location: string;
  capacity: number;
  openTime: string; // "06:00"
  closeTime: string; // "19:00"
  slotDurationMin: number;
  isActive: boolean;
}

export interface BookingRecord {
  bookingId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  facilityId: string;
  date: string; // YYYY-MM-DD
  timeSlotStart: string; // "08:00"
  timeSlotEnd: string; // "09:00"
  bookingType: BookingType;
  purpose: string;
  status: BookingStatus;
  seriesId?: string;
  qrToken?: string;
  qrExpiresAt?: string;
  checkedInAt?: string;
  checkedInBy?: string;
  rejectionReason?: string;
  cancelledAt?: string;
  createdAt: string;
}

export interface EquipmentItem {
  equipmentId: string;
  qrAssetCode: string;
  name: string;
  category: string;
  totalQty: number;
  availableQty: number;
  conditionStatus: 'Baik' | 'Perlu Cek' | 'Maintenance';
}

export interface EquipmentLoan {
  loanId: string;
  userId: string;
  userName: string;
  equipmentId: string;
  equipmentName: string;
  qty: number;
  bookingId?: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt?: string;
  status: LoanStatus;
  conditionBorrow: string;
  conditionReturn?: string;
  penaltyAmount: number;
  penaltyNote?: string;
  verifiedBy?: string;
}

export interface DamageReport {
  reportId: string;
  reporterId: string;
  reporterName: string;
  reporterRole: string;
  facilityId: string;
  title: string;
  description: string;
  severity: DamageSeverity;
  status: DamageStatus;
  photoDataUrl?: string;
  resolutionNote?: string;
  maintenanceCost: number;
  reportedAt: string;
  resolvedAt?: string;
  assignedAdmin?: string;
}

export interface ActivityFeedItem {
  id: string;
  author: string;
  authorRole: string;
  title: string;
  subtitle: string;
  timestamp: string;
  unread: boolean;
  category: 'booking' | 'loan' | 'damage' | 'system';
}

export interface SimGorState {
  currentRole: UserRole;
  facilities: SportsFacility[];
  bookings: BookingRecord[];
  equipment: EquipmentItem[];
  loans: EquipmentLoan[];
  damageReports: DamageReport[];
  feed: ActivityFeedItem[];
}
