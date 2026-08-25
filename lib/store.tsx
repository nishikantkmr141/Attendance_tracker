import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildSeed } from './seed';
import type {
  Attendance,
  AttendanceStatus,
  AuditEntry,
  Collection,
  Correction,
  DB,
  Employee,
  Notif,
  Ping,
  Punch,
  Settings,
  Shift,
  Site,
  Visit,
  WorkMode,
} from './types';
import { parseHM, serverNow, setServerSkew, uid, ymd } from './utils';

const DB_KEY = '@fieldpulse/db/v1';
const SESSION_KEY = '@fieldpulse/session/v1';

export interface Session {
  employeeId: string;
  role: 'admin' | 'employee';
  token: string;
  loginAt: string;
  expiresAt: string;
  device: string;
}

interface Ctx {
  ready: boolean;
  db: DB;
  session: Session | null;
  me: Employee | null;
  login: (user: string, pass: string) => { ok: boolean; error?: string; mustChange?: boolean };
  logout: (all?: boolean) => void;
  touchSession: () => void;
  changePassword: (oldPass: string, newPass: string) => { ok: boolean; error?: string };
  requestPasswordReset: (user: string) => { ok: boolean; message: string };
  setBiometric: (on: boolean) => void;
  biometricLogin: () => { ok: boolean; error?: string };

  todayRecord: (employeeId?: string) => Attendance | undefined;
  checkIn: (p: {
    workMode: WorkMode;
    remarks: string;
    lat: number;
    lng: number;
    address: string;
    accuracy: number;
    selfie?: string | null;
    reason?: string;
    offline?: boolean;
    mock?: boolean;
  }) => { ok: boolean; error?: string; record?: Attendance };
  checkOut: (p: {
    remarks: string;
    lat: number;
    lng: number;
    address: string;
    accuracy: number;
    reason?: string;
    offline?: boolean;
  }) => { ok: boolean; error?: string };
  syncPending: () => number;

  addVisit: (v: Omit<Visit, 'id' | 'employeeId' | 'attendanceId' | 'createdAt'>) => { ok: boolean; error?: string };
  closeVisit: (id: string) => void;
  addCollection: (
    c: Omit<Collection, 'id' | 'receiptNo' | 'employeeId' | 'attendanceId' | 'createdAt' | 'status'>,
    status: 'Draft' | 'Submitted'
  ) => { ok: boolean; receiptNo?: string; error?: string };
  submitCollection: (id: string) => void;
  setCollectionStatus: (id: string, status: Collection['status'], note?: string) => void;

  addCorrection: (c: Omit<Correction, 'id' | 'employeeId' | 'createdAt' | 'status'>) => void;
  decideCorrection: (id: string, approve: boolean, remarks: string) => void;

  addPing: (p: Omit<Ping, 'id'>) => void;
  markNotifRead: (id: string) => void;
  markAllRead: (audience: 'employee' | 'admin', employeeId?: string) => void;
  pushNotif: (n: Omit<Notif, 'id' | 'createdAt' | 'read'>) => void;

  saveEmployee: (e: Employee) => void;
  addEmployee: (e: Partial<Employee>) => { ok: boolean; tempPassword?: string; error?: string };
  toggleEmployeeActive: (id: string) => void;
  unlockEmployee: (id: string) => void;
  adminResetPassword: (id: string) => string;
  adminCorrectAttendance: (id: string, patch: Partial<Attendance>, reason: string) => void;

  saveSite: (s: Site) => void;
  deleteSite: (id: string) => void;
  saveShift: (s: Shift) => void;
  updateSettings: (p: Partial<Settings>) => void;
  setConsent: (v: boolean) => void;
  resetDemo: () => void;
  log: (action: string, entity: string, entityId: string, details: string) => void;
}

const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

const genToken = () => `tk_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(() => buildSeed());
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // simulate a small clock skew so "server time" differs from device time
  useEffect(() => {
    setServerSkew(0);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [raw, rawSes] = await Promise.all([
          AsyncStorage.getItem(DB_KEY),
          AsyncStorage.getItem(SESSION_KEY),
        ]);
        if (raw) {
          const parsed = JSON.parse(raw) as DB & { _day?: string };
          // rebuild demo data if it was seeded on a different calendar day
          if (parsed._day === ymd(new Date())) {
            setDb(parsed);
          }
        }
        if (rawSes) {
          const s = JSON.parse(rawSes) as Session;
          if (new Date(s.expiresAt).getTime() > Date.now()) setSession(s);
          else await AsyncStorage.removeItem(SESSION_KEY);
        }
      } catch {
        /* start fresh */
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(DB_KEY, JSON.stringify({ ...db, _day: ymd(new Date()) })).catch(() => {});
    }, 350);
  }, [db, ready]);

  const me = useMemo(
    () => (session ? db.employees.find((e) => e.id === session.employeeId) || null : null),
    [session, db.employees]
  );

  const log = useCallback(
    (action: string, entity: string, entityId: string, details: string) => {
      setDb((d) => {
        const actor = session ? d.employees.find((e) => e.id === session.employeeId) : null;
        const entry: AuditEntry = {
          id: uid('aud'),
          at: serverNow().toISOString(),
          actor: actor?.name || 'System',
          actorRole: actor?.role || 'admin',
          action,
          entity,
          entityId,
          details,
        };
        return { ...d, audit: [entry, ...d.audit].slice(0, 400) };
      });
    },
    [session]
  );

  const pushNotif = useCallback((n: Omit<Notif, 'id' | 'createdAt' | 'read'>) => {
    setDb((d) => ({
      ...d,
      notifs: [
        { ...n, id: uid('ntf'), createdAt: serverNow().toISOString(), read: false },
        ...d.notifs,
      ].slice(0, 200),
    }));
  }, []);

  /* ------------------------------------------------------------------ auth */
  const login: Ctx['login'] = useCallback(
    (user, pass) => {
      const key = user.trim().toLowerCase();
      const emp = db.employees.find(
        (e) => e.empId.toLowerCase() === key || e.email.toLowerCase() === key || e.name.toLowerCase() === key
      );
      if (!emp) return { ok: false, error: 'No account found for that Employee ID.' };
      if (!emp.active) return { ok: false, error: 'This account is deactivated. Contact your administrator.' };
      if (emp.locked) return { ok: false, error: 'Account locked after repeated failed attempts. Ask admin to unlock.' };
      if (emp.password !== pass) {
        const attempts = emp.failedAttempts + 1;
        const locked = attempts >= db.settings.maxFailedAttempts;
        setDb((d) => ({
          ...d,
          employees: d.employees.map((e) => (e.id === emp.id ? { ...e, failedAttempts: attempts, locked } : e)),
          notifs: locked
            ? [
                {
                  id: uid('ntf'),
                  audience: 'admin' as const,
                  title: 'Account locked',
                  body: `${emp.name} (${emp.empId}) was locked after ${attempts} failed login attempts.`,
                  kind: 'danger' as const,
                  createdAt: serverNow().toISOString(),
                  read: false,
                },
                ...d.notifs,
              ]
            : d.notifs,
        }));
        return {
          ok: false,
          error: locked
            ? 'Account locked after too many failed attempts.'
            : `Incorrect password. ${db.settings.maxFailedAttempts - attempts} attempt(s) left.`,
        };
      }

      const now = serverNow();
      const s: Session = {
        employeeId: emp.id,
        role: emp.role,
        token: genToken(),
        loginAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + db.settings.sessionTimeoutMin * 60000).toISOString(),
        device: 'Pixel 7a \u00b7 Android 14',
      };
      setSession(s);
      AsyncStorage.setItem(SESSION_KEY, JSON.stringify(s)).catch(() => {});
      setDb((d) => ({
        ...d,
        employees: d.employees.map((e) =>
          e.id === emp.id
            ? {
                ...e,
                failedAttempts: 0,
                devices: e.devices.map((dv) => ({ ...dv, lastActive: now.toISOString() })),
              }
            : e
        ),
        audit: [
          {
            id: uid('aud'),
            at: now.toISOString(),
            actor: emp.name,
            actorRole: emp.role,
            action: 'LOGIN',
            entity: 'Session',
            entityId: s.token.slice(0, 10),
            details: `Signed in from ${s.device}`,
          },
          ...d.audit,
        ].slice(0, 400),
      }));
      return { ok: true, mustChange: emp.mustChangePassword };
    },
    [db.employees, db.settings]
  );

  const logout = useCallback(
    (all?: boolean) => {
      if (session) {
        const emp = db.employees.find((e) => e.id === session.employeeId);
        log('LOGOUT', 'Session', session.token.slice(0, 10), all ? 'Signed out of all devices' : `Signed out (${emp?.name || ''})`);
        if (all) {
          setDb((d) => ({
            ...d,
            employees: d.employees.map((e) =>
              e.id === session.employeeId ? { ...e, devices: e.devices.filter((dv) => dv.current) } : e
            ),
          }));
        }
      }
      setSession(null);
      AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    },
    [session, db.employees, log]
  );

  const touchSession = useCallback(() => {
    setSession((s) => {
      if (!s) return s;
      const next = { ...s, expiresAt: new Date(Date.now() + db.settings.sessionTimeoutMin * 60000).toISOString() };
      AsyncStorage.setItem(SESSION_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, [db.settings.sessionTimeoutMin]);

  const changePassword: Ctx['changePassword'] = useCallback(
    (oldPass, newPass) => {
      if (!me) return { ok: false, error: 'Not signed in.' };
      if (me.password !== oldPass) return { ok: false, error: 'Current password is incorrect.' };
      if (newPass.length < 8) return { ok: false, error: 'New password must be at least 8 characters.' };
      if (!/[A-Z]/.test(newPass) || !/[0-9]/.test(newPass))
        return { ok: false, error: 'Use at least one capital letter and one number.' };
      if (newPass === oldPass) return { ok: false, error: 'New password must be different.' };
      setDb((d) => ({
        ...d,
        employees: d.employees.map((e) =>
          e.id === me.id ? { ...e, password: newPass, mustChangePassword: false } : e
        ),
      }));
      log('CHANGE_PASSWORD', 'Employee', me.empId, 'Password changed by employee');
      return { ok: true };
    },
    [me, log]
  );

  const requestPasswordReset: Ctx['requestPasswordReset'] = useCallback(
    (user) => {
      const key = user.trim().toLowerCase();
      const emp = db.employees.find((e) => e.empId.toLowerCase() === key || e.email.toLowerCase() === key);
      if (!emp) return { ok: false, message: 'No account matches that Employee ID or email.' };
      pushNotif({
        audience: 'admin',
        title: 'Password reset requested',
        body: `${emp.name} (${emp.empId}) requested a password reset.`,
        kind: 'info',
      });
      return {
        ok: true,
        message: `A reset link was sent to ${emp.email.replace(/(.{2}).+(@.+)/, '$1\u2022\u2022\u2022\u2022$2')}. Your administrator can also reset it.`,
      };
    },
    [db.employees, pushNotif]
  );

  const setBiometric = useCallback(
    (on: boolean) => {
      if (!me) return;
      setDb((d) => ({ ...d, employees: d.employees.map((e) => (e.id === me.id ? { ...e, biometric: on } : e)) }));
      log(on ? 'ENABLE_BIOMETRIC' : 'DISABLE_BIOMETRIC', 'Employee', me.empId, on ? 'Biometric unlock enabled' : 'Biometric unlock disabled');
    },
    [me, log]
  );

  const biometricLogin: Ctx['biometricLogin'] = useCallback(() => {
    const emp = db.employees.find((e) => e.biometric && !e.locked && e.active);
    if (!emp) return { ok: false, error: 'No account has biometric unlock enabled on this device yet.' };
    return login(emp.empId, emp.password);
  }, [db.employees, login]);

  /* ------------------------------------------------------ attendance engine */
  const todayRecord = useCallback(
    (employeeId?: string) => {
      const id = employeeId || session?.employeeId;
      if (!id) return undefined;
      const t = ymd(serverNow());
      return db.attendance.find((a) => a.employeeId === id && a.date === t);
    },
    [db.attendance, session]
  );

  const siteFor = useCallback(
    (emp: Employee) => db.sites.find((s) => s.id === emp.siteId) || db.sites[0],
    [db.sites]
  );

  const checkIn: Ctx['checkIn'] = useCallback(
    (p) => {
      if (!me) return { ok: false, error: 'Not signed in.' };
      const existing = todayRecord(me.id);
      if (existing?.checkIn) return { ok: false, error: 'You have already checked in today.' };
      const site = siteFor(me);
      const shift = db.shifts.find((s) => s.id === me.shiftId) || db.shifts[0];
      const now = serverNow();
      const dist = Math.round(
        Math.hypot((p.lat - site.lat) * 111320, (p.lng - site.lng) * 111320 * Math.cos((site.lat * Math.PI) / 180))
      );
      const inside = dist <= site.radius;
      if (!inside && !p.reason) return { ok: false, error: 'You are outside the allowed radius. A reason is required.' };

      const punch: Punch = {
        time: now.toISOString(),
        serverTime: now.toISOString(),
        lat: p.lat,
        lng: p.lng,
        address: p.address,
        accuracy: p.accuracy,
        selfie: p.selfie ?? null,
        distance: dist,
        inside,
        reason: p.reason,
        mock: !!p.mock,
        offline: !!p.offline,
      };

      const start = parseHM(now, shift.start);
      const lateBy = Math.round((now.getTime() - start.getTime()) / 60000);
      const lateMinutes = Math.max(0, lateBy - shift.graceMinutes);
      let status: AttendanceStatus =
        p.workMode === 'Work from Home' ? 'Work from Home' : p.workMode === 'Field Work' ? 'Field Work' : lateMinutes > 0 ? 'Late' : 'Present';
      if (!inside) status = 'Pending Approval';

      const flags: string[] = [];
      if (p.accuracy > 40) flags.push('Low GPS accuracy');
      if (p.mock) flags.push('Mock location suspected');
      if (p.offline) flags.push('Captured offline');
      if (!inside) flags.push('Outside geofence');

      const rec: Attendance = existing
        ? { ...existing }
        : {
            id: `att_${me.empId}_${ymd(now)}`,
            employeeId: me.id,
            date: ymd(now),
            shiftId: shift.id,
            status,
            workMode: p.workMode,
            remarks: p.remarks,
            workedMinutes: 0,
            lateMinutes,
            earlyMinutes: 0,
            overtimeMinutes: 0,
            offline: !!p.offline,
            syncState: p.offline ? 'pending' : 'synced',
            outsideGeofence: !inside,
            approval: inside ? 'auto' : 'pending',
            flags,
          };
      rec.checkIn = punch;
      rec.status = status;
      rec.workMode = p.workMode;
      rec.remarks = p.remarks;
      rec.lateMinutes = lateMinutes;
      rec.offline = !!p.offline;
      rec.syncState = p.offline ? 'pending' : 'synced';
      rec.outsideGeofence = !inside;
      rec.approval = inside ? 'auto' : 'pending';
      rec.flags = flags;

      setDb((d) => ({
        ...d,
        attendance: [rec, ...d.attendance.filter((a) => a.id !== rec.id)],
        pings: [
          { id: uid('png'), employeeId: me.id, at: now.toISOString(), lat: p.lat, lng: p.lng, accuracy: p.accuracy, battery: 92 },
          ...d.pings,
        ],
        notifs: [
          {
            id: uid('ntf'),
            audience: 'employee' as const,
            employeeId: me.id,
            title: p.offline ? 'Attendance saved offline' : 'Attendance submitted',
            body: p.offline
              ? 'Check-in stored on device and marked Pending Sync.'
              : `Checked in at ${new Date(punch.time).toLocaleTimeString()} \u00b7 ${inside ? 'inside' : 'outside'} geofence.`,
            kind: (p.offline ? 'warn' : 'success') as Notif['kind'],
            createdAt: now.toISOString(),
            read: false,
          },
          ...(!inside
            ? [
                {
                  id: uid('ntf'),
                  audience: 'admin' as const,
                  title: 'Outside-geofence attendance',
                  body: `${me.name} checked in ${dist} m from ${site.name}. Reason: ${p.reason}`,
                  kind: 'warn' as const,
                  createdAt: now.toISOString(),
                  read: false,
                },
              ]
            : []),
          ...(lateMinutes > 0
            ? [
                {
                  id: uid('ntf'),
                  audience: 'admin' as const,
                  title: 'Late arrival',
                  body: `${me.name} checked in ${lateMinutes} min after shift start.`,
                  kind: 'warn' as const,
                  createdAt: now.toISOString(),
                  read: false,
                },
              ]
            : []),
          ...d.notifs,
        ].slice(0, 200),
      }));
      log('CHECK_IN', 'Attendance', rec.id, `Checked in \u00b7 ${p.workMode} \u00b7 ${dist} m from ${site.name} \u00b7 accuracy ${p.accuracy} m${p.offline ? ' \u00b7 offline' : ''}`);
      return { ok: true, record: rec };
    },
    [me, db.shifts, siteFor, todayRecord, log]
  );

  const checkOut: Ctx['checkOut'] = useCallback(
    (p) => {
      if (!me) return { ok: false, error: 'Not signed in.' };
      const rec = todayRecord(me.id);
      if (!rec?.checkIn) return { ok: false, error: 'You have not checked in today.' };
      if (rec.checkOut) return { ok: false, error: 'You have already checked out today.' };
      const site = siteFor(me);
      const shift = db.shifts.find((s) => s.id === rec.shiftId) || db.shifts[0];
      const now = serverNow();
      const dist = Math.round(
        Math.hypot((p.lat - site.lat) * 111320, (p.lng - site.lng) * 111320 * Math.cos((site.lat * Math.PI) / 180))
      );
      const worked = Math.max(1, Math.round((now.getTime() - new Date(rec.checkIn.time).getTime()) / 60000));
      const schedEnd = parseHM(now, shift.end);
      const early = Math.max(0, Math.round((schedEnd.getTime() - now.getTime()) / 60000));
      const ot = Math.max(0, Math.round((now.getTime() - schedEnd.getTime()) / 60000));
      let status = rec.status;
      if (worked < shift.halfDayHours * 60) status = 'Half Day';
      else if (status === 'Pending Approval') status = 'Pending Approval';

      const updated: Attendance = {
        ...rec,
        checkOut: {
          time: now.toISOString(),
          serverTime: now.toISOString(),
          lat: p.lat,
          lng: p.lng,
          address: p.address,
          accuracy: p.accuracy,
          selfie: null,
          distance: dist,
          inside: dist <= site.radius,
          reason: p.reason,
          mock: false,
          offline: !!p.offline,
        },
        workedMinutes: worked,
        earlyMinutes: early,
        overtimeMinutes: ot,
        status,
        remarks: p.remarks || rec.remarks,
        syncState: p.offline ? 'pending' : rec.syncState,
      };

      setDb((d) => ({
        ...d,
        attendance: d.attendance.map((a) => (a.id === rec.id ? updated : a)),
        visits: d.visits.map((v) => (v.attendanceId === rec.id && !v.departure ? { ...v, departure: now.toISOString() } : v)),
        notifs: [
          {
            id: uid('ntf'),
            audience: 'employee' as const,
            employeeId: me.id,
            title: 'Checked out',
            body: `Total working hours today: ${Math.floor(worked / 60)}h ${worked % 60}m. Location sharing stopped.`,
            kind: 'success' as const,
            createdAt: now.toISOString(),
            read: false,
          },
          ...d.notifs,
        ].slice(0, 200),
      }));
      log('CHECK_OUT', 'Attendance', rec.id, `Checked out \u00b7 worked ${worked} min \u00b7 ${dist} m from ${site.name}`);
      return { ok: true };
    },
    [me, db.shifts, siteFor, todayRecord, log]
  );

  const syncPending: Ctx['syncPending'] = useCallback(() => {
    const pending = db.attendance.filter((a) => a.syncState === 'pending');
    if (!pending.length) return 0;
    const now = serverNow();
    setDb((d) => ({
      ...d,
      attendance: d.attendance.map((a) =>
        a.syncState === 'pending'
          ? { ...a, syncState: 'synced', flags: Array.from(new Set([...a.flags, 'Offline capture \u00b7 synced'])) }
          : a
      ),
      notifs: [
        {
          id: uid('ntf'),
          audience: 'employee' as const,
          employeeId: session?.employeeId,
          title: 'Offline attendance synchronised',
          body: `${pending.length} offline record(s) uploaded. Original timestamps preserved.`,
          kind: 'success' as const,
          createdAt: now.toISOString(),
          read: false,
        },
        ...d.notifs,
      ].slice(0, 200),
    }));
    log('OFFLINE_SYNC', 'Attendance', pending.map((p) => p.id).join(','), `${pending.length} offline record(s) synchronised with original timestamps`);
    return pending.length;
  }, [db.attendance, session, log]);

  /* ---------------------------------------------------------------- visits */
  const addVisit: Ctx['addVisit'] = useCallback(
    (v) => {
      if (!me) return { ok: false, error: 'Not signed in.' };
      const rec = todayRecord(me.id);
      if (!rec?.checkIn || rec.checkOut) return { ok: false, error: 'Work locations can only be added during an active shift.' };
      const visit: Visit = { ...v, id: uid('vis'), employeeId: me.id, attendanceId: rec.id, createdAt: serverNow().toISOString() };
      setDb((d) => ({ ...d, visits: [visit, ...d.visits] }));
      log('ADD_VISIT', 'Visit', visit.id, `Work location added: ${visit.customerName} \u00b7 ${visit.purpose}`);
      pushNotif({ audience: 'admin', title: 'New site visit logged', body: `${me.name} logged a visit at ${visit.customerName}.`, kind: 'info' });
      return { ok: true };
    },
    [me, todayRecord, log, pushNotif]
  );

  const closeVisit = useCallback(
    (id: string) => {
      setDb((d) => ({
        ...d,
        visits: d.visits.map((v) => (v.id === id ? { ...v, departure: serverNow().toISOString() } : v)),
      }));
      log('CLOSE_VISIT', 'Visit', id, 'Departure time recorded');
    },
    [log]
  );

  /* ----------------------------------------------------------- collections */
  const addCollection: Ctx['addCollection'] = useCallback(
    (c, status) => {
      if (!me) return { ok: false, error: 'Not signed in.' };
      const rec = todayRecord(me.id);
      const seq = 1000 + db.collections.length + 7;
      const receiptNo = `RCPT-${seq}`;
      const item: Collection = {
        ...c,
        id: uid('col'),
        receiptNo,
        employeeId: me.id,
        attendanceId: rec?.id || '',
        createdAt: serverNow().toISOString(),
        status,
      };
      setDb((d) => ({ ...d, collections: [item, ...d.collections] }));
      log('ADD_COLLECTION', 'Collection', receiptNo, `${status} \u00b7 \u20B9${c.amount} from ${c.customerName} via ${c.method}`);
      if (status === 'Submitted') {
        pushNotif({
          audience: 'admin',
          title: c.amount >= db.settings.highValueThreshold ? 'High-value collection' : 'New money-received entry',
          body: `${me.name} submitted ${receiptNo} \u00b7 \u20B9${c.amount} from ${c.customerName}.`,
          kind: 'money',
        });
      }
      return { ok: true, receiptNo };
    },
    [me, db.collections.length, db.settings.highValueThreshold, todayRecord, log, pushNotif]
  );

  const submitCollection = useCallback(
    (id: string) => {
      setDb((d) => ({ ...d, collections: d.collections.map((c) => (c.id === id ? { ...c, status: 'Submitted' } : c)) }));
      const c = db.collections.find((x) => x.id === id);
      if (c) {
        log('SUBMIT_COLLECTION', 'Collection', c.receiptNo, `Submitted for verification \u00b7 \u20B9${c.amount}`);
        pushNotif({ audience: 'admin', title: 'New money-received entry', body: `${c.receiptNo} \u00b7 \u20B9${c.amount} awaits verification.`, kind: 'money' });
      }
    },
    [db.collections, log, pushNotif]
  );

  const setCollectionStatus: Ctx['setCollectionStatus'] = useCallback(
    (id, status, note) => {
      const now = serverNow().toISOString();
      setDb((d) => ({
        ...d,
        collections: d.collections.map((c) =>
          c.id === id
            ? {
                ...c,
                status,
                verifiedBy: status === 'Verified' ? me?.name : c.verifiedBy,
                verifiedAt: status === 'Verified' ? now : c.verifiedAt,
                rejectReason: status === 'Rejected' ? note : c.rejectReason,
                depositRef: status === 'Deposited' ? note || `DEP-${Math.floor(50000 + Math.random() * 40000)}` : c.depositRef,
              }
            : c
        ),
      }));
      const c = db.collections.find((x) => x.id === id);
      if (c) {
        log(`COLLECTION_${status.toUpperCase().replace(/ /g, '_')}`, 'Collection', c.receiptNo, `${status}${note ? ` \u00b7 ${note}` : ''}`);
        pushNotif({
          audience: 'employee',
          employeeId: c.employeeId,
          title: status === 'Rejected' ? 'Money entry rejected' : `Money entry ${status.toLowerCase()}`,
          body: `${c.receiptNo} \u00b7 \u20B9${c.amount}${note ? ` \u2014 ${note}` : ''}`,
          kind: status === 'Rejected' ? 'danger' : 'money',
        });
      }
    },
    [db.collections, me, log, pushNotif]
  );

  /* ---------------------------------------------------------- corrections */
  const addCorrection: Ctx['addCorrection'] = useCallback(
    (c) => {
      if (!me) return;
      const item: Correction = { ...c, id: uid('cor'), employeeId: me.id, createdAt: serverNow().toISOString(), status: 'Pending' };
      setDb((d) => ({ ...d, corrections: [item, ...d.corrections] }));
      log('REQUEST_CORRECTION', 'Correction', item.id, `${c.type} \u00b7 ${c.targetLabel}`);
      pushNotif({ audience: 'admin', title: 'New correction request', body: `${me.name} requested a ${c.type.toLowerCase()} correction.`, kind: 'info' });
    },
    [me, log, pushNotif]
  );

  const decideCorrection: Ctx['decideCorrection'] = useCallback(
    (id, approve, remarks) => {
      const cor = db.corrections.find((c) => c.id === id);
      setDb((d) => ({
        ...d,
        corrections: d.corrections.map((c) =>
          c.id === id ? { ...c, status: approve ? 'Approved' : 'Rejected', adminRemarks: remarks, decidedAt: serverNow().toISOString() } : c
        ),
      }));
      if (cor) {
        log(approve ? 'APPROVE_CORRECTION' : 'REJECT_CORRECTION', 'Correction', cor.id, `${cor.type} \u00b7 ${remarks} \u00b7 original record preserved`);
        pushNotif({
          audience: 'employee',
          employeeId: cor.employeeId,
          title: approve ? 'Correction approved' : 'Correction rejected',
          body: `${cor.type}: ${remarks}`,
          kind: approve ? 'success' : 'danger',
        });
      }
    },
    [db.corrections, log, pushNotif]
  );

  /* ------------------------------------------------------------ misc data */
  const addPing = useCallback((p: Omit<Ping, 'id'>) => {
    setDb((d) => ({ ...d, pings: [{ ...p, id: uid('png') }, ...d.pings].slice(0, 600) }));
  }, []);

  const markNotifRead = useCallback((id: string) => {
    setDb((d) => ({ ...d, notifs: d.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  }, []);

  const markAllRead: Ctx['markAllRead'] = useCallback((audience, employeeId) => {
    setDb((d) => ({
      ...d,
      notifs: d.notifs.map((n) =>
        n.audience === audience && (audience === 'admin' || !n.employeeId || n.employeeId === employeeId) ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const saveEmployee = useCallback(
    (e: Employee) => {
      setDb((d) => ({ ...d, employees: d.employees.map((x) => (x.id === e.id ? e : x)) }));
      log('UPDATE_EMPLOYEE', 'Employee', e.empId, `Profile updated \u00b7 ${e.designation}, ${e.department}`);
    },
    [log]
  );

  const addEmployee: Ctx['addEmployee'] = useCallback(
    (p) => {
      if (!p.name || !p.empId) return { ok: false, error: 'Name and Employee ID are required.' };
      if (db.employees.some((e) => e.empId.toLowerCase() === p.empId!.toLowerCase()))
        return { ok: false, error: 'That Employee ID already exists.' };
      const tempPassword = `Temp@${Math.floor(1000 + Math.random() * 8999)}`;
      const emp: Employee = {
        id: uid('emp'),
        empId: p.empId!,
        name: p.name!,
        email: p.email || `${p.empId!.toLowerCase()}@aurelia.co`,
        phone: p.phone || '',
        department: p.department || 'Field Sales',
        designation: p.designation || 'Field Executive',
        manager: p.manager || 'Ravindra Nair',
        shiftId: p.shiftId || db.shifts[0].id,
        siteId: p.siteId || db.sites[0].id,
        photo: `https://i.pravatar.cc/240?u=${p.empId}`,
        active: true,
        role: 'employee',
        password: tempPassword,
        mustChangePassword: true,
        failedAttempts: 0,
        locked: false,
        biometric: false,
        devices: [],
        joinedOn: ymd(serverNow()),
      };
      setDb((d) => ({ ...d, employees: [...d.employees, emp] }));
      log('CREATE_EMPLOYEE', 'Employee', emp.empId, `Created ${emp.name} \u00b7 ${emp.designation} \u00b7 temporary password issued`);
      return { ok: true, tempPassword };
    },
    [db.employees, db.shifts, db.sites, log]
  );

  const toggleEmployeeActive = useCallback(
    (id: string) => {
      const emp = db.employees.find((e) => e.id === id);
      setDb((d) => ({ ...d, employees: d.employees.map((e) => (e.id === id ? { ...e, active: !e.active } : e)) }));
      if (emp) log(emp.active ? 'DEACTIVATE_EMPLOYEE' : 'ACTIVATE_EMPLOYEE', 'Employee', emp.empId, `${emp.name} ${emp.active ? 'deactivated' : 'activated'}`);
    },
    [db.employees, log]
  );

  const unlockEmployee = useCallback(
    (id: string) => {
      const emp = db.employees.find((e) => e.id === id);
      setDb((d) => ({ ...d, employees: d.employees.map((e) => (e.id === id ? { ...e, locked: false, failedAttempts: 0 } : e)) }));
      if (emp) log('UNLOCK_ACCOUNT', 'Employee', emp.empId, `${emp.name} account unlocked`);
    },
    [db.employees, log]
  );

  const adminResetPassword = useCallback(
    (id: string) => {
      const temp = `Temp@${Math.floor(1000 + Math.random() * 8999)}`;
      const emp = db.employees.find((e) => e.id === id);
      setDb((d) => ({
        ...d,
        employees: d.employees.map((e) => (e.id === id ? { ...e, password: temp, mustChangePassword: true, locked: false, failedAttempts: 0 } : e)),
      }));
      if (emp) {
        log('RESET_PASSWORD', 'Employee', emp.empId, `Temporary password issued to ${emp.name}`);
        pushNotif({ audience: 'employee', employeeId: emp.id, title: 'Password reset', body: 'Your administrator issued a temporary password. Change it after signing in.', kind: 'warn' });
      }
      return temp;
    },
    [db.employees, log, pushNotif]
  );

  const adminCorrectAttendance: Ctx['adminCorrectAttendance'] = useCallback(
    (id, patch, reason) => {
      const before = db.attendance.find((a) => a.id === id);
      setDb((d) => ({
        ...d,
        attendance: d.attendance.map((a) => (a.id === id ? { ...a, ...patch, adminNote: reason, approval: 'approved' } : a)),
      }));
      if (before)
        log(
          'CORRECT_ATTENDANCE',
          'Attendance',
          before.id,
          `Original: ${before.status}${before.checkIn ? ` in ${new Date(before.checkIn.time).toLocaleTimeString()}` : ''} \u2192 ${patch.status || before.status} \u00b7 Reason: ${reason}`
        );
    },
    [db.attendance, log]
  );

  const saveSite = useCallback(
    (s: Site) => {
      setDb((d) => ({ ...d, sites: d.sites.some((x) => x.id === s.id) ? d.sites.map((x) => (x.id === s.id ? s : x)) : [...d.sites, s] }));
      log('SAVE_SITE', 'Site', s.id, `${s.name} \u00b7 radius ${s.radius} m`);
    },
    [log]
  );

  const deleteSite = useCallback(
    (id: string) => {
      setDb((d) => ({ ...d, sites: d.sites.filter((s) => s.id !== id) }));
      log('DELETE_SITE', 'Site', id, 'Geofence removed');
    },
    [log]
  );

  const saveShift = useCallback(
    (s: Shift) => {
      setDb((d) => ({ ...d, shifts: d.shifts.some((x) => x.id === s.id) ? d.shifts.map((x) => (x.id === s.id ? s : x)) : [...d.shifts, s] }));
      log('SAVE_SHIFT', 'Shift', s.id, `${s.name} \u00b7 grace ${s.graceMinutes} min`);
    },
    [log]
  );

  const updateSettings = useCallback(
    (p: Partial<Settings>) => {
      setDb((d) => ({ ...d, settings: { ...d.settings, ...p } }));
      log('UPDATE_SETTINGS', 'Settings', 'global', Object.entries(p).map(([k, v]) => `${k}=${v}`).join(', '));
    },
    [log]
  );

  const setConsent = useCallback(
    (v: boolean) => {
      if (!me) return;
      setDb((d) => ({ ...d, consent: { ...d.consent, [me.id]: v } }));
      log(v ? 'GRANT_LOCATION_CONSENT' : 'REVOKE_LOCATION_CONSENT', 'Employee', me.empId, v ? 'Location sharing consent granted' : 'Location sharing consent withdrawn');
    },
    [me, log]
  );

  const resetDemo = useCallback(() => {
    setDb(buildSeed());
    setSession(null);
    AsyncStorage.removeItem(DB_KEY).catch(() => {});
    AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
  }, []);

  const value: Ctx = {
    ready,
    db,
    session,
    me,
    login,
    logout,
    touchSession,
    changePassword,
    requestPasswordReset,
    setBiometric,
    biometricLogin,
    todayRecord,
    checkIn,
    checkOut,
    syncPending,
    addVisit,
    closeVisit,
    addCollection,
    submitCollection,
    setCollectionStatus,
    addCorrection,
    decideCorrection,
    addPing,
    markNotifRead,
    markAllRead,
    pushNotif,
    saveEmployee,
    addEmployee,
    toggleEmployeeActive,
    unlockEmployee,
    adminResetPassword,
    adminCorrectAttendance,
    saveSite,
    deleteSite,
    saveShift,
    updateSettings,
    setConsent,
    resetDemo,
    log,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
