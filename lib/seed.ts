import type {
  Attendance,
  AttendanceStatus,
  AuditEntry,
  Collection,
  Correction,
  DB,
  Employee,
  Holiday,
  Notif,
  Ping,
  Punch,
  Settings,
  Shift,
  Site,
  Visit,
  WorkMode,
} from './types';
import { distanceM, parseHM, rand, uid, ymd } from './utils';

const AREAS = [
  'Indiranagar, Bengaluru 560038',
  'Koramangala 6th Block, Bengaluru 560095',
  'Whitefield Main Rd, Bengaluru 560066',
  'HSR Layout Sector 2, Bengaluru 560102',
  'Jayanagar 4th Block, Bengaluru 560011',
  'Peenya Industrial Area, Bengaluru 560058',
  'Electronic City Phase 1, Bengaluru 560100',
  'Marathahalli Bridge, Bengaluru 560037',
  'Rajajinagar 2nd Stage, Bengaluru 560010',
  'Hebbal Ring Road, Bengaluru 560024',
];

const CUSTOMERS = [
  'Sunrise Traders',
  'Meridian Hardware',
  'Bluepeak Electricals',
  'Gokul Provisions',
  'Anand Auto Spares',
  'Vertex Interiors',
  'Sagar Steel Works',
  'Nova Pharma Distributors',
  'Crestline Furnishings',
  'Prime Cable & Wires',
];

const CONTACTS = [
  'Suresh Babu',
  'Meena Raghavan',
  'Imran Sheikh',
  'Deepak Chauhan',
  'Latha Krishnan',
  'Rohit Salunkhe',
  'Nisha Pillai',
  'Arun Kumar',
];

const PURPOSES = [
  'Payment collection',
  'Order pickup',
  'Product demo',
  'Service complaint',
  'Stock verification',
  'New client onboarding',
];

export const SITES: Site[] = [
  {
    id: 'site_hq',
    name: 'Aurelia HQ \u2014 Indiranagar',
    address: '#42, 100 Feet Road, Indiranagar, Bengaluru 560038',
    lat: 12.9784,
    lng: 77.6408,
    radius: 150,
    type: 'Office',
  },
  {
    id: 'site_wf',
    name: 'Whitefield Branch',
    address: 'Prestige Tech Park, Whitefield, Bengaluru 560066',
    lat: 12.9698,
    lng: 77.75,
    radius: 200,
    type: 'Office',
  },
  {
    id: 'site_wh',
    name: 'Peenya Distribution Warehouse',
    address: 'Plot 18, Peenya Industrial Area, Bengaluru 560058',
    lat: 13.028,
    lng: 77.52,
    radius: 300,
    type: 'Warehouse',
  },
  {
    id: 'site_kor',
    name: 'Koramangala Customer Hub',
    address: '80 Feet Road, Koramangala, Bengaluru 560095',
    lat: 12.9352,
    lng: 77.6245,
    radius: 250,
    type: 'Customer Site',
  },
];

export const SHIFTS: Shift[] = [
  {
    id: 'sh_gen',
    name: 'General (09:30 \u2013 18:30)',
    start: '09:30',
    end: '18:30',
    graceMinutes: 15,
    halfDayHours: 4,
    fullDayHours: 8,
    workingDays: [1, 2, 3, 4, 5, 6],
  },
  {
    id: 'sh_morn',
    name: 'Morning (07:00 \u2013 15:00)',
    start: '07:00',
    end: '15:00',
    graceMinutes: 10,
    halfDayHours: 4,
    fullDayHours: 8,
    workingDays: [1, 2, 3, 4, 5, 6],
  },
  {
    id: 'sh_field',
    name: 'Field Flex (10:00 \u2013 19:00)',
    start: '10:00',
    end: '19:00',
    graceMinutes: 30,
    halfDayHours: 4,
    fullDayHours: 8,
    workingDays: [1, 2, 3, 4, 5],
  },
];

const mk = (
  n: number,
  empId: string,
  name: string,
  email: string,
  phone: string,
  department: string,
  designation: string,
  manager: string,
  shiftId: string,
  siteId: string,
  password: string,
  extra: Partial<Employee> = {}
): Employee => ({
  id: `emp_${empId}`,
  empId,
  name,
  email,
  phone,
  department,
  designation,
  manager,
  shiftId,
  siteId,
  photo: `https://i.pravatar.cc/240?img=${n}`,
  active: true,
  role: 'employee',
  password,
  mustChangePassword: false,
  failedAttempts: 0,
  locked: false,
  biometric: false,
  devices: [
    { id: uid('dev'), name: 'Pixel 7a \u00b7 Android 14', lastActive: new Date().toISOString(), trusted: true, current: true },
  ],
  joinedOn: '2023-06-12',
  ...extra,
});

export const EMPLOYEES: Employee[] = [
  {
    id: 'emp_ADM01',
    empId: 'ADM01',
    name: 'Ravindra Nair',
    email: 'ravindra.nair@aurelia.co',
    phone: '9845012340',
    department: 'Operations',
    designation: 'Operations Head',
    manager: '\u2014',
    shiftId: 'sh_gen',
    siteId: 'site_hq',
    photo: 'https://i.pravatar.cc/240?img=12',
    active: true,
    role: 'admin',
    password: 'admin123',
    mustChangePassword: false,
    failedAttempts: 0,
    locked: false,
    biometric: false,
    devices: [
      { id: 'dev_admin', name: 'Admin Web Console', lastActive: new Date().toISOString(), trusted: true, current: true },
    ],
    joinedOn: '2021-02-01',
  },
  mk(33, 'EMP1001', 'Aditya Verma', 'aditya.verma@aurelia.co', '9845011001', 'Field Sales', 'Senior Field Executive', 'Ravindra Nair', 'sh_field', 'site_hq', 'emp123'),
  mk(5, 'EMP1002', 'Priya Sharma', 'priya.sharma@aurelia.co', '9845011002', 'Field Sales', 'Field Executive', 'Ravindra Nair', 'sh_field', 'site_hq', 'emp123'),
  mk(14, 'EMP1003', 'Rahul Mehta', 'rahul.mehta@aurelia.co', '9845011003', 'Collections', 'Collections Officer', 'Ravindra Nair', 'sh_gen', 'site_wf', 'emp123'),
  mk(9, 'EMP1004', 'Sneha Iyer', 'sneha.iyer@aurelia.co', '9845011004', 'Accounts', 'Accounts Executive', 'Ravindra Nair', 'sh_gen', 'site_hq', 'emp123'),
  mk(52, 'EMP1005', 'Karthik Reddy', 'karthik.reddy@aurelia.co', '9845011005', 'Logistics', 'Route Supervisor', 'Ravindra Nair', 'sh_morn', 'site_wh', 'emp123'),
  mk(45, 'EMP1006', 'Fatima Khan', 'fatima.khan@aurelia.co', '9845011006', 'Field Sales', 'Field Executive', 'Ravindra Nair', 'sh_field', 'site_wf', 'emp123'),
  mk(60, 'EMP1007', 'Vikram Singh', 'vikram.singh@aurelia.co', '9845011007', 'Logistics', 'Delivery Lead', 'Ravindra Nair', 'sh_morn', 'site_wh', 'emp123', {
    locked: true,
    failedAttempts: 5,
  }),
  mk(31, 'EMP1008', 'Ananya Gupta', 'ananya.gupta@aurelia.co', '9845011008', 'Support', 'Customer Support', 'Ravindra Nair', 'sh_gen', 'site_hq', 'Temp@123', {
    mustChangePassword: true,
    joinedOn: '2025-01-08',
  }),
];

export const HOLIDAYS: Holiday[] = [
  { date: '2025-01-26', name: 'Republic Day' },
  { date: '2025-08-15', name: 'Independence Day' },
  { date: '2025-10-02', name: 'Gandhi Jayanti' },
  { date: '2025-11-01', name: 'Kannada Rajyotsava' },
  { date: '2025-12-25', name: 'Christmas' },
];

export const DEFAULT_SETTINGS: Settings = {
  trackingIntervalSec: 300,
  defaultRadius: 200,
  sessionTimeoutMin: 45,
  maxFailedAttempts: 5,
  highValueThreshold: 25000,
  staleMinutes: 30,
  routeTracking: true,
  requireSelfie: true,
  serverTimeOnly: true,
  mockDetection: true,
  deviceBinding: true,
  autoSync: true,
};

const jitter = (seed: string, scale: number) => (rand(seed) - 0.5) * scale;

const punch = (
  time: Date,
  lat: number,
  lng: number,
  address: string,
  accuracy: number,
  site: Site,
  opts: Partial<Punch> = {}
): Punch => {
  const d = distanceM(lat, lng, site.lat, site.lng);
  return {
    time: time.toISOString(),
    serverTime: time.toISOString(),
    lat,
    lng,
    address,
    accuracy,
    selfie: null,
    distance: d,
    inside: d <= site.radius,
    mock: false,
    offline: false,
    ...opts,
  };
};

export function buildSeed(): DB {
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const attendance: Attendance[] = [];
  const visits: Visit[] = [];
  const collections: Collection[] = [];
  const pings: Ping[] = [];
  const notifs: Notif[] = [];
  const audit: AuditEntry[] = [];
  const corrections: Correction[] = [];

  const staff = EMPLOYEES.filter((e) => e.role === 'employee');
  const siteOf = (e: Employee) => SITES.find((s) => s.id === e.siteId) || SITES[0];
  const shiftOf = (e: Employee) => SHIFTS.find((s) => s.id === e.shiftId) || SHIFTS[0];

  let receiptSeq = 1041;

  // ---- history: previous 24 days ----
  for (let d = 24; d >= 1; d--) {
    const day = new Date(today);
    day.setDate(day.getDate() - d);
    const dateStr = ymd(day);

    staff.forEach((e, idx) => {
      const shift = shiftOf(e);
      const site = siteOf(e);
      const seed = `${e.empId}-${dateStr}`;
      const r = rand(seed);
      const holiday = HOLIDAYS.find((h) => h.date === dateStr);
      let status: AttendanceStatus;
      let workMode: WorkMode = 'Office';

      if (holiday) status = 'Holiday';
      else if (!shift.workingDays.includes(day.getDay())) status = 'Weekly Off';
      else if (r < 0.04) status = 'Absent';
      else if (r < 0.09) status = 'Paid Leave';
      else if (r < 0.13) status = 'Work from Home';
      else if (r < 0.22) status = 'Late';
      else if (r < 0.34) status = 'Field Work';
      else if (r < 0.38) status = 'Half Day';
      else if (r < 0.42) status = 'Missed Checkout';
      else status = 'Present';

      if (status === 'Work from Home') workMode = 'Work from Home';
      else if (status === 'Field Work') workMode = 'Field Work';
      else if (e.department === 'Field Sales' && r > 0.7) workMode = 'Customer Site';

      const rec: Attendance = {
        id: `att_${e.empId}_${dateStr}`,
        employeeId: e.id,
        date: dateStr,
        shiftId: shift.id,
        status,
        workMode,
        remarks: '',
        workedMinutes: 0,
        lateMinutes: 0,
        earlyMinutes: 0,
        overtimeMinutes: 0,
        offline: false,
        syncState: 'synced',
        outsideGeofence: false,
        approval: 'auto',
        flags: [],
      };

      const noPunch = ['Absent', 'Paid Leave', 'Unpaid Leave', 'Weekly Off', 'Holiday'];
      if (!noPunch.includes(status)) {
        const start = parseHM(day, shift.start);
        const lateBy = status === 'Late' ? 25 + Math.floor(rand(seed + 'l') * 45) : Math.floor(rand(seed + 'e') * 12) - 6;
        const inTime = new Date(start.getTime() + lateBy * 60000);
        const workMins =
          status === 'Half Day'
            ? 200 + Math.floor(rand(seed + 'h') * 60)
            : 465 + Math.floor(rand(seed + 'w') * 130);
        const outTime = new Date(inTime.getTime() + workMins * 60000);

        const far = workMode === 'Field Work' || workMode === 'Customer Site';
        const inLat = site.lat + jitter(seed + 'a', far ? 0.06 : 0.0016);
        const inLng = site.lng + jitter(seed + 'b', far ? 0.06 : 0.0016);
        const acc = 6 + Math.floor(rand(seed + 'c') * (far ? 40 : 14));
        const addr = AREAS[Math.floor(rand(seed + 'd') * AREAS.length)];

        rec.checkIn = punch(inTime, inLat, inLng, addr, acc, site, {
          offline: rand(seed + 'off') < 0.06,
        });
        rec.outsideGeofence = !rec.checkIn.inside;
        if (rec.outsideGeofence) {
          rec.checkIn.reason = far ? 'Client visit scheduled before office reporting' : 'Traffic diversion \u2014 reported from nearby point';
          rec.approval = rand(seed + 'ap') < 0.5 ? 'approved' : 'pending';
          if (rec.approval === 'pending') rec.status = 'Pending Approval';
        }
        if (rec.checkIn.offline) {
          rec.offline = true;
          rec.syncState = 'synced';
          rec.flags.push('Offline capture \u00b7 synced');
        }

        if (status !== 'Missed Checkout') {
          rec.checkOut = punch(
            outTime,
            inLat + jitter(seed + 'x', far ? 0.05 : 0.001),
            inLng + jitter(seed + 'y', far ? 0.05 : 0.001),
            AREAS[Math.floor(rand(seed + 'z') * AREAS.length)],
            acc + 3,
            site
          );
          rec.workedMinutes = workMins;
          const sched = parseHM(day, shift.end);
          rec.earlyMinutes = Math.max(0, Math.round((sched.getTime() - outTime.getTime()) / 60000));
          rec.overtimeMinutes = Math.max(0, Math.round((outTime.getTime() - sched.getTime()) / 60000));
        } else {
          rec.flags.push('Checkout not recorded');
        }
        rec.lateMinutes = Math.max(0, lateBy - shift.graceMinutes);
        if (acc > 35) rec.flags.push('Low GPS accuracy');
      }

      attendance.push(rec);

      // visits on field days
      if (workMode === 'Field Work' || workMode === 'Customer Site') {
        const count = 1 + Math.floor(rand(seed + 'v') * 3);
        for (let i = 0; i < count; i++) {
          const vs = `${seed}-v${i}`;
          const arrive = new Date((rec.checkIn ? new Date(rec.checkIn.time).getTime() : day.getTime()) + (60 + i * 140) * 60000);
          const cust = CUSTOMERS[Math.floor(rand(vs) * CUSTOMERS.length)];
          visits.push({
            id: `vis_${e.empId}_${dateStr}_${i}`,
            employeeId: e.id,
            attendanceId: rec.id,
            customerName: cust,
            address: AREAS[Math.floor(rand(vs + 'a') * AREAS.length)],
            lat: site.lat + jitter(vs + 'la', 0.08),
            lng: site.lng + jitter(vs + 'ln', 0.08),
            arrival: arrive.toISOString(),
            departure: new Date(arrive.getTime() + (35 + Math.floor(rand(vs + 'd') * 60)) * 60000).toISOString(),
            purpose: PURPOSES[Math.floor(rand(vs + 'p') * PURPOSES.length)],
            details: 'Discussed pending invoices, verified stock levels and confirmed next dispatch schedule.',
            contactName: CONTACTS[Math.floor(rand(vs + 'c') * CONTACTS.length)],
            contactPhone: `98${Math.floor(10000000 + rand(vs + 'ph') * 89999999)}`,
            remarks: 'Customer requested revised quotation by end of week.',
            photo: null,
            createdAt: arrive.toISOString(),
          });

          // collections tied to some visits
          if (rand(vs + 'm') < 0.55) {
            const amt = Math.round((1500 + rand(vs + 'amt') * 48000) / 50) * 50;
            const methods = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'] as const;
            const method = methods[Math.floor(rand(vs + 'me') * methods.length)];
            const st = rand(vs + 'st');
            const status: Collection['status'] =
              st < 0.5 ? 'Verified' : st < 0.7 ? 'Deposited' : st < 0.85 ? 'Pending Deposit' : st < 0.93 ? 'Submitted' : 'Rejected';
            collections.push({
              id: `col_${e.empId}_${dateStr}_${i}`,
              receiptNo: `RCPT-${receiptSeq++}`,
              employeeId: e.id,
              attendanceId: rec.id,
              amount: amt,
              customerName: cust,
              customerPhone: `98${Math.floor(10000000 + rand(vs + 'ph') * 89999999)}`,
              invoiceNo: `INV-${2400 + Math.floor(rand(vs + 'iv') * 900)}`,
              paidAt: new Date(arrive.getTime() + 20 * 60000).toISOString(),
              method,
              txnRef: method === 'Cash' ? '\u2014' : method === 'Cheque' ? `CHQ${Math.floor(100000 + rand(vs + 'tx') * 899999)}` : `TXN${Math.floor(100000000 + rand(vs + 'tx') * 899999999)}`,
              lat: site.lat + jitter(vs + 'la', 0.08),
              lng: site.lng + jitter(vs + 'ln', 0.08),
              locationLabel: cust,
              remarks: 'Collected against outstanding invoice.',
              proof: null,
              status,
              verifiedBy: status === 'Verified' || status === 'Deposited' || status === 'Pending Deposit' ? 'Ravindra Nair' : undefined,
              verifiedAt: status === 'Verified' || status === 'Deposited' || status === 'Pending Deposit' ? new Date(arrive.getTime() + 26 * 3600000).toISOString() : undefined,
              rejectReason: status === 'Rejected' ? 'Receipt image unreadable \u2014 please re-upload.' : undefined,
              depositRef: status === 'Deposited' ? `DEP-${Math.floor(50000 + rand(vs + 'dp') * 40000)}` : undefined,
              createdAt: new Date(arrive.getTime() + 25 * 60000).toISOString(),
            });
          }
        }
      }
    });
  }

  // ---- today ----
  const todayStr = ymd(today);
  const minsAgo = (m: number) => new Date(now.getTime() - m * 60000);

  const todayPlan: Record<string, { mode: 'in' | 'leave' | 'absent' | 'none'; workMode?: WorkMode; late?: boolean; outside?: boolean; stale?: number }> = {
    EMP1001: { mode: 'none' },
    EMP1002: { mode: 'in', workMode: 'Field Work', stale: 4 },
    EMP1003: { mode: 'in', workMode: 'Customer Site', late: true, outside: true, stale: 9 },
    EMP1004: { mode: 'leave' },
    EMP1005: { mode: 'in', workMode: 'Office', stale: 62 },
    EMP1006: { mode: 'in', workMode: 'Field Work', stale: 12 },
    EMP1007: { mode: 'absent' },
    EMP1008: { mode: 'in', workMode: 'Work from Home', stale: 20 },
  };

  staff.forEach((e) => {
    const plan = todayPlan[e.empId] || { mode: 'none' };
    if (plan.mode === 'none') return;
    const shift = shiftOf(e);
    const site = siteOf(e);
    const rec: Attendance = {
      id: `att_${e.empId}_${todayStr}`,
      employeeId: e.id,
      date: todayStr,
      shiftId: shift.id,
      status: 'Present',
      workMode: plan.workMode || 'Office',
      remarks: '',
      workedMinutes: 0,
      lateMinutes: 0,
      earlyMinutes: 0,
      overtimeMinutes: 0,
      offline: false,
      syncState: 'synced',
      outsideGeofence: false,
      approval: 'auto',
      flags: [],
    };

    if (plan.mode === 'leave') {
      rec.status = 'Paid Leave';
      attendance.push(rec);
      return;
    }
    if (plan.mode === 'absent') {
      rec.status = 'Absent';
      attendance.push(rec);
      return;
    }

    const inAt = minsAgo(150 + Math.floor(rand(e.empId + 'today') * 120));
    const far = plan.workMode === 'Field Work' || plan.workMode === 'Customer Site';
    const off = plan.outside ? 0.02 : far ? 0.0018 : 0.0012;
    const lat = site.lat + jitter(e.empId + 'tla', off);
    const lng = site.lng + jitter(e.empId + 'tln', off);
    rec.checkIn = punch(inAt, lat, lng, AREAS[Math.floor(rand(e.empId + 'tad') * AREAS.length)], 8 + Math.floor(rand(e.empId + 'tac') * 22), site, {
      reason: plan.outside ? 'Started day directly at customer location' : undefined,
    });
    rec.outsideGeofence = !rec.checkIn.inside;
    rec.workedMinutes = Math.round((now.getTime() - inAt.getTime()) / 60000);
    if (plan.late) {
      rec.status = 'Late';
      rec.lateMinutes = 38;
    }
    if (plan.workMode === 'Work from Home') rec.status = 'Work from Home';
    else if (plan.workMode === 'Field Work' && !plan.late) rec.status = 'Field Work';
    if (rec.outsideGeofence && rec.approval === 'auto') rec.approval = 'pending';
    attendance.push(rec);

    // live pings for currently checked-in staff
    const staleMin = plan.stale ?? 5;
    const total = 14;
    for (let i = total; i >= 0; i--) {
      const at = new Date(now.getTime() - (staleMin + i * 11) * 60000);
      if (at < inAt) continue;
      const t = (total - i) / total;
      pings.push({
        id: `png_${e.empId}_${i}`,
        employeeId: e.id,
        at: at.toISOString(),
        lat: lat + jitter(`${e.empId}p${i}`, far ? 0.02 : 0.0009) + (far ? t * 0.012 : 0),
        lng: lng + jitter(`${e.empId}q${i}`, far ? 0.02 : 0.0009) + (far ? t * 0.016 : 0),
        accuracy: 6 + Math.floor(rand(`${e.empId}acc${i}`) * 34),
        battery: Math.max(12, 96 - (total - i) * 3),
      });
    }

    // a couple of today's visits + collections for field staff
    if (far) {
      const cust = CUSTOMERS[Math.floor(rand(e.empId + 'tc') * CUSTOMERS.length)];
      const arr = new Date(inAt.getTime() + 50 * 60000);
      visits.push({
        id: `vis_${e.empId}_${todayStr}_0`,
        employeeId: e.id,
        attendanceId: rec.id,
        customerName: cust,
        address: AREAS[Math.floor(rand(e.empId + 'tva') * AREAS.length)],
        lat: lat + jitter(e.empId + 'vla', 0.03),
        lng: lng + jitter(e.empId + 'vln', 0.03),
        arrival: arr.toISOString(),
        departure: new Date(arr.getTime() + 55 * 60000).toISOString(),
        purpose: 'Payment collection',
        details: 'Collected part payment against overdue invoices; balance promised next week.',
        contactName: CONTACTS[Math.floor(rand(e.empId + 'tcn') * CONTACTS.length)],
        contactPhone: `98${Math.floor(10000000 + rand(e.empId + 'tcp') * 89999999)}`,
        remarks: 'Customer requested updated ledger statement.',
        photo: null,
        createdAt: arr.toISOString(),
      });
      const amt = Math.round((5000 + rand(e.empId + 'tam') * 60000) / 100) * 100;
      collections.push({
        id: `col_${e.empId}_${todayStr}_0`,
        receiptNo: `RCPT-${receiptSeq++}`,
        employeeId: e.id,
        attendanceId: rec.id,
        amount: amt,
        customerName: cust,
        customerPhone: `98${Math.floor(10000000 + rand(e.empId + 'tcp') * 89999999)}`,
        invoiceNo: `INV-${3100 + Math.floor(rand(e.empId + 'tiv') * 500)}`,
        paidAt: new Date(arr.getTime() + 30 * 60000).toISOString(),
        method: amt > 30000 ? 'Bank Transfer' : 'Cash',
        txnRef: amt > 30000 ? `TXN${Math.floor(100000000 + rand(e.empId + 'ttx') * 899999999)}` : '\u2014',
        lat,
        lng,
        locationLabel: cust,
        remarks: 'Part payment received.',
        proof: null,
        status: 'Submitted',
        createdAt: new Date(arr.getTime() + 32 * 60000).toISOString(),
      });
    }
  });

  // ---- corrections ----
  const aditya = staff[0];
  const rahul = staff.find((s) => s.empId === 'EMP1003')!;
  const missed = attendance.find((a) => a.employeeId === aditya.id && a.status === 'Missed Checkout');
  corrections.push({
    id: 'cor_1',
    employeeId: rahul.id,
    type: 'Missed Checkout',
    targetId: attendance.find((a) => a.employeeId === rahul.id && a.status === 'Missed Checkout')?.id || '',
    targetLabel: 'Attendance \u00b7 missed checkout',
    original: 'Checkout: not recorded',
    requested: 'Checkout: 07:15 PM at Whitefield Branch',
    reason: 'Phone battery drained while returning from customer site.',
    doc: null,
    createdAt: new Date(now.getTime() - 20 * 3600000).toISOString(),
    status: 'Pending',
  });
  if (missed) {
    corrections.push({
      id: 'cor_2',
      employeeId: aditya.id,
      type: 'Missed Checkout',
      targetId: missed.id,
      targetLabel: `Attendance \u00b7 ${missed.date}`,
      original: 'Checkout: not recorded',
      requested: 'Checkout: 06:50 PM',
      reason: 'Network unavailable at basement warehouse.',
      doc: null,
      createdAt: new Date(now.getTime() - 3 * 24 * 3600000).toISOString(),
      status: 'Approved',
      adminRemarks: 'Verified with warehouse register.',
      decidedAt: new Date(now.getTime() - 2 * 24 * 3600000).toISOString(),
    });
  }
  corrections.push({
    id: 'cor_3',
    employeeId: staff.find((s) => s.empId === 'EMP1006')!.id,
    type: 'Incorrect Money Entry',
    targetId: collections[0]?.id || '',
    targetLabel: collections[0]?.receiptNo || 'Collection',
    original: 'Amount: \u20B912,000',
    requested: 'Amount: \u20B921,000',
    reason: 'Typing error while entering the collected amount.',
    doc: null,
    createdAt: new Date(now.getTime() - 6 * 3600000).toISOString(),
    status: 'Pending',
  });

  // ---- notifications ----
  const n = (
    audience: Notif['audience'],
    title: string,
    body: string,
    kind: Notif['kind'],
    minsBack: number,
    employeeId?: string
  ): Notif => ({
    id: uid('ntf'),
    audience,
    employeeId,
    title,
    body,
    kind,
    createdAt: new Date(now.getTime() - minsBack * 60000).toISOString(),
    read: minsBack > 600,
  });

  notifs.push(
    n('employee', 'Check-in reminder', 'Your Field Flex shift starts at 10:00 AM. Remember to check in.', 'info', 45, aditya.id),
    n('employee', 'Collection verified', 'RCPT-1043 for \u20B918,500 was verified by Ravindra Nair.', 'money', 190, aditya.id),
    n('employee', 'Correction approved', 'Your missed-checkout correction request was approved.', 'success', 2880, aditya.id),
    n('employee', 'Deposit reminder', 'You have cash collections pending deposit. Please deposit before 6:00 PM.', 'warn', 320, aditya.id),
    n('employee', 'New device login', 'A login was detected from Pixel 7a \u00b7 Android 14.', 'warn', 1400, aditya.id),
    n('admin', 'Outside-geofence attendance', 'Rahul Mehta checked in 1.8 km away from Whitefield Branch.', 'warn', 130),
    n('admin', 'Stale employee location', 'Karthik Reddy has not sent a location update in over 60 minutes.', 'danger', 62),
    n('admin', 'New correction request', 'Rahul Mehta requested a missed-checkout correction.', 'info', 1200),
    n('admin', 'High-value collection', 'A collection above \u20B925,000 was submitted and awaits verification.', 'money', 95),
    n('admin', 'Late arrival', 'Rahul Mehta checked in 38 minutes after shift start.', 'warn', 210)
  );

  // ---- audit ----
  const auditEntries = [
    { actor: 'Ravindra Nair', actorRole: 'admin' as const, action: 'VERIFY_COLLECTION', entity: 'Collection', entityId: 'RCPT-1043', details: 'Verified \u20B918,500 collected from Sunrise Traders', mins: 190 },
    { actor: 'Ravindra Nair', actorRole: 'admin' as const, action: 'APPROVE_CORRECTION', entity: 'Correction', entityId: 'cor_2', details: 'Approved missed-checkout correction for Aditya Verma', mins: 2880 },
    { actor: 'Ravindra Nair', actorRole: 'admin' as const, action: 'LOCK_ACCOUNT', entity: 'Employee', entityId: 'EMP1007', details: 'Account locked after 5 failed login attempts', mins: 400 },
    { actor: 'Aditya Verma', actorRole: 'employee' as const, action: 'CHECK_OUT', entity: 'Attendance', entityId: 'att_EMP1001', details: 'Checked out at Indiranagar, accuracy 11 m', mins: 1000 },
    { actor: 'Priya Sharma', actorRole: 'employee' as const, action: 'CHECK_IN', entity: 'Attendance', entityId: 'att_EMP1002', details: 'Checked in inside geofence, accuracy 9 m', mins: 210 },
    { actor: 'System', actorRole: 'admin' as const, action: 'OFFLINE_SYNC', entity: 'Attendance', entityId: 'att_EMP1006', details: 'Offline attendance synchronised, original timestamp preserved', mins: 540 },
    { actor: 'Ravindra Nair', actorRole: 'admin' as const, action: 'UPDATE_GEOFENCE', entity: 'Site', entityId: 'site_wf', details: 'Attendance radius changed from 150 m to 200 m', mins: 4320 },
  ];
  auditEntries.forEach((a) =>
    audit.push({
      id: uid('aud'),
      at: new Date(now.getTime() - a.mins * 60000).toISOString(),
      actor: a.actor,
      actorRole: a.actorRole,
      action: a.action,
      entity: a.entity,
      entityId: a.entityId,
      details: a.details,
    })
  );

  return {
    employees: EMPLOYEES,
    shifts: SHIFTS,
    sites: SITES,
    attendance,
    visits,
    collections,
    corrections,
    notifs,
    audit,
    pings,
    holidays: HOLIDAYS,
    settings: DEFAULT_SETTINGS,
    consent: {},
  };
}
