export type Role = 'admin' | 'employee';

export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'Half Day'
  | 'Weekly Off'
  | 'Holiday'
  | 'Paid Leave'
  | 'Unpaid Leave'
  | 'Work from Home'
  | 'Field Work'
  | 'Missed Checkout'
  | 'Pending Approval';

export type WorkMode = 'Office' | 'Field Work' | 'Customer Site' | 'Work from Home';

export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Other';

export type CollectionStatus =
  | 'Draft'
  | 'Submitted'
  | 'Verified'
  | 'Rejected'
  | 'Pending Deposit'
  | 'Deposited';

export type CorrectionType =
  | 'Missed Check-in'
  | 'Missed Checkout'
  | 'Incorrect Time'
  | 'Incorrect Status'
  | 'Incorrect Work Location'
  | 'Incorrect Site Visit'
  | 'Incorrect Money Entry';

export interface Device {
  id: string;
  name: string;
  lastActive: string;
  trusted: boolean;
  current?: boolean;
}

export interface Employee {
  id: string;
  empId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  manager: string;
  shiftId: string;
  siteId: string;
  photo: string;
  active: boolean;
  role: Role;
  password: string;
  mustChangePassword: boolean;
  failedAttempts: number;
  locked: boolean;
  biometric: boolean;
  devices: Device[];
  joinedOn: string;
}

export interface Shift {
  id: string;
  name: string;
  start: string; // HH:mm
  end: string; // HH:mm
  graceMinutes: number;
  halfDayHours: number;
  fullDayHours: number;
  workingDays: number[]; // 0=Sun
}

export interface Site {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  radius: number;
  type: 'Office' | 'Customer Site' | 'Warehouse';
}

export interface Punch {
  time: string;
  serverTime: string;
  lat: number;
  lng: number;
  address: string;
  accuracy: number;
  selfie?: string | null;
  distance: number;
  inside: boolean;
  reason?: string;
  mock: boolean;
  offline: boolean;
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: string; // yyyy-mm-dd
  shiftId: string;
  status: AttendanceStatus;
  workMode: WorkMode;
  remarks: string;
  checkIn?: Punch;
  checkOut?: Punch;
  workedMinutes: number;
  lateMinutes: number;
  earlyMinutes: number;
  overtimeMinutes: number;
  offline: boolean;
  syncState: 'synced' | 'pending';
  outsideGeofence: boolean;
  approval: 'auto' | 'pending' | 'approved' | 'rejected';
  flags: string[];
  adminNote?: string;
}

export interface Visit {
  id: string;
  employeeId: string;
  attendanceId: string;
  customerName: string;
  address: string;
  lat: number;
  lng: number;
  arrival: string;
  departure?: string | null;
  purpose: string;
  details: string;
  contactName: string;
  contactPhone: string;
  remarks: string;
  photo?: string | null;
  createdAt: string;
}

export interface Collection {
  id: string;
  receiptNo: string;
  employeeId: string;
  attendanceId: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  invoiceNo: string;
  paidAt: string;
  method: PaymentMethod;
  txnRef: string;
  lat: number;
  lng: number;
  locationLabel: string;
  remarks: string;
  proof?: string | null;
  status: CollectionStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectReason?: string;
  depositRef?: string;
  createdAt: string;
}

export interface Correction {
  id: string;
  employeeId: string;
  type: CorrectionType;
  targetId: string;
  targetLabel: string;
  original: string;
  requested: string;
  reason: string;
  doc?: string | null;
  createdAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminRemarks?: string;
  decidedAt?: string;
}

export interface Notif {
  id: string;
  audience: 'employee' | 'admin';
  employeeId?: string;
  title: string;
  body: string;
  kind: 'info' | 'success' | 'warn' | 'danger' | 'money';
  createdAt: string;
  read: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  actorRole: Role;
  action: string;
  entity: string;
  entityId: string;
  details: string;
}

export interface Ping {
  id: string;
  employeeId: string;
  at: string;
  lat: number;
  lng: number;
  accuracy: number;
  battery: number;
}

export interface Holiday {
  date: string;
  name: string;
}

export interface Settings {
  trackingIntervalSec: number;
  defaultRadius: number;
  sessionTimeoutMin: number;
  maxFailedAttempts: number;
  highValueThreshold: number;
  staleMinutes: number;
  routeTracking: boolean;
  requireSelfie: boolean;
  serverTimeOnly: boolean;
  mockDetection: boolean;
  deviceBinding: boolean;
  autoSync: boolean;
}

export interface DB {
  employees: Employee[];
  shifts: Shift[];
  sites: Site[];
  attendance: Attendance[];
  visits: Visit[];
  collections: Collection[];
  corrections: Correction[];
  notifs: Notif[];
  audit: AuditEntry[];
  pings: Ping[];
  holidays: Holiday[];
  settings: Settings;
  consent: Record<string, boolean>;
}
