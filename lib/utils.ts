import type { AttendanceStatus, CollectionStatus } from './types';
import type { Palette as P } from './theme';

export const uid = (p = 'id') =>
  `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Simulated authoritative server clock (small offset from device clock). */
let serverSkewMs = 0;
export const setServerSkew = (ms: number) => {
  serverSkewMs = ms;
};
export const serverNow = () => new Date(Date.now() + serverSkewMs);

export const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const hhmm = (d: Date | string | null | undefined) => {
  if (!d) return '--:--';
  const x = typeof d === 'string' ? new Date(d) : d;
  if (isNaN(x.getTime())) return '--:--';
  let h = x.getHours();
  const m = x.getMinutes();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${pad(m)} ${ap}`;
};

export const hhmm24 = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${pad(x.getHours())}:${pad(x.getMinutes())}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const prettyDate = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d + (d.length === 10 ? 'T00:00:00' : '')) : d;
  return `${DAYS[x.getDay()]}, ${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
};

export const shortDate = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d + (d.length === 10 ? 'T00:00:00' : '')) : d;
  return `${x.getDate()} ${MONTHS[x.getMonth()]}`;
};

export const dayName = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d + (d.length === 10 ? 'T00:00:00' : '')) : d;
  return DAYS[x.getDay()];
};

export const dateTime = (d: Date | string) => `${shortDate(d)} · ${hhmm(d)}`;

export const minutesToHrs = (m: number) => {
  if (!m || m < 0) return '0h 00m';
  const h = Math.floor(m / 60);
  return `${h}h ${pad(Math.round(m % 60))}m`;
};

export const relTime = (iso: string, now = serverNow()) => {
  const diff = Math.max(0, now.getTime() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

export const money = (n: number) => {
  const neg = n < 0;
  const v = Math.abs(Math.round(n));
  const s = String(v);
  let out = '';
  if (s.length > 3) {
    const last3 = s.slice(-3);
    let rest = s.slice(0, -3);
    const parts: string[] = [];
    while (rest.length > 2) {
      parts.unshift(rest.slice(-2));
      rest = rest.slice(0, -2);
    }
    if (rest.length) parts.unshift(rest);
    out = `${parts.join(',')},${last3}`;
  } else out = s;
  return `${neg ? '-' : ''}\u20B9${out}`;
};

export const compactMoney = (n: number) => {
  if (n >= 10000000) return `\u20B9${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `\u20B9${(n / 100000).toFixed(2)}L`;
  if (n >= 1000) return `\u20B9${(n / 1000).toFixed(1)}K`;
  return money(n);
};

/** Haversine distance in metres */
export const distanceM = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
};

export const prettyDistance = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${m} m`);

export const minutesBetween = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);

export const parseHM = (base: Date, hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
};

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

export const statusTone = (
  s: AttendanceStatus
): 'success' | 'warn' | 'danger' | 'info' | 'neutral' => {
  switch (s) {
    case 'Present':
    case 'Work from Home':
    case 'Field Work':
      return 'success';
    case 'Late':
    case 'Half Day':
    case 'Missed Checkout':
    case 'Pending Approval':
      return 'warn';
    case 'Absent':
    case 'Unpaid Leave':
      return 'danger';
    case 'Paid Leave':
      return 'info';
    default:
      return 'neutral';
  }
};

export const collectionTone = (
  s: CollectionStatus
): 'success' | 'warn' | 'danger' | 'info' | 'neutral' => {
  switch (s) {
    case 'Verified':
    case 'Deposited':
      return 'success';
    case 'Submitted':
    case 'Pending Deposit':
      return 'warn';
    case 'Rejected':
      return 'danger';
    case 'Draft':
      return 'neutral';
    default:
      return 'info';
  }
};

export const toneColor = (c: P, tone: 'success' | 'warn' | 'danger' | 'info' | 'neutral') => {
  switch (tone) {
    case 'success':
      return { fg: c.success, bg: c.successSoft };
    case 'warn':
      return { fg: c.warn, bg: c.warnSoft };
    case 'danger':
      return { fg: c.danger, bg: c.dangerSoft };
    case 'info':
      return { fg: c.info, bg: c.infoSoft };
    default:
      return { fg: c.sub, bg: c.bgAlt };
  }
};

/** Deterministic pseudo-random from a seed string */
export const rand = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
};

/** Very lightweight reversible obfuscation to represent "encryption at rest" for demo data */
export const encode = (s: string) => {
  try {
    return btoa(unescape(encodeURIComponent(s)));
  } catch {
    return s;
  }
};

export const maskPhone = (p: string) => (p.length > 5 ? `${p.slice(0, 3)}\u2022\u2022\u2022\u2022${p.slice(-3)}` : p);
