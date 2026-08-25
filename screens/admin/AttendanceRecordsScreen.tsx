import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Avatar,
  Banner,
  Btn,
  Card,
  Chip,
  EmptyState,
  Field,
  PickerField,
  Row,
  Screen,
  SectionTitle,
  Sheet,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import {
  hhmm,
  minutesToHrs,
  prettyDate,
  prettyDistance,
  serverNow,
  shortDate,
  statusTone,
  ymd,
} from '../../lib/utils';
import type { Attendance, AttendanceStatus } from '../../lib/types';

const RANGES = ['Today', 'Last 7 days', 'This month', 'All'] as const;
const STATUS_OPTS: AttendanceStatus[] = [
  'Present',
  'Absent',
  'Late',
  'Half Day',
  'Weekly Off',
  'Holiday',
  'Paid Leave',
  'Unpaid Leave',
  'Work from Home',
  'Field Work',
  'Missed Checkout',
  'Pending Approval',
];

export default function AttendanceRecordsScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, adminCorrectAttendance } = useApp();

  const [range, setRange] = useState<(typeof RANGES)[number]>('Today');
  const [status, setStatus] = useState('All');
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState<Attendance | null>(null);
  const [correct, setCorrect] = useState<Attendance | null>(null);
  const [newStatus, setNewStatus] = useState<AttendanceStatus>('Present');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const now = serverNow();
  const today = ymd(now);
  const emp = (id: string) => db.employees.find((e) => e.id === id);

  const filtered = useMemo(() => {
    const week = new Date(now);
    week.setDate(week.getDate() - 7);
    return db.attendance
      .filter((a) => {
        if (range === 'Today' && a.date !== today) return false;
        if (range === 'Last 7 days' && a.date < ymd(week)) return false;
        if (range === 'This month' && a.date.slice(0, 7) !== today.slice(0, 7)) return false;
        if (status !== 'All' && a.status !== status) return false;
        if (q.trim()) {
          const e = emp(a.employeeId);
          const t = `${e?.name} ${e?.empId} ${e?.department}`.toLowerCase();
          if (!t.includes(q.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date === a.date ? (b.checkIn?.time || '').localeCompare(a.checkIn?.time || '') : b.date.localeCompare(a.date)));
  }, [db.attendance, range, status, q, today, now]);

  const site = (id?: string) => db.sites.find((s) => s.id === id) || db.sites[0];

  const applyCorrection = () => {
    if (!correct) return;
    if (reason.trim().length < 6) {
      setErr('A reason is mandatory when correcting attendance.');
      return;
    }
    adminCorrectAttendance(correct.id, { status: newStatus }, reason.trim());
    setCorrect(null);
    setReason('');
    setErr(null);
    setDetail(null);
  };

  return (
    <Screen>
      <AppHeader title="Attendance records" subtitle={`${filtered.length} record(s)`} />

      <View style={{ paddingHorizontal: space.lg }}>
        <Field label="" value={q} onChangeText={setQ} placeholder="Search employee, ID or department" icon="search-outline" />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: 8, paddingBottom: 10 }}>
        {RANGES.map((r) => (
          <Pressable
            key={r}
            onPress={() => setRange(r)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: range === r ? c.primary : c.card,
              borderWidth: 1,
              borderColor: range === r ? c.primary : c.border,
            }}>
            <Text style={{ color: range === r ? (c.dark ? '#04101F' : '#fff') : c.sub, fontSize: 12, fontWeight: '700' }}>
              {r}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: 8, paddingBottom: space.md }}>
        {['All', ...STATUS_OPTS].map((s) => (
          <Pressable
            key={s}
            onPress={() => setStatus(s)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: radius.pill,
              backgroundColor: status === s ? c.cardAlt : 'transparent',
              borderWidth: 1,
              borderColor: status === s ? c.primary : c.border,
            }}>
            <Text style={{ color: status === s ? c.primary : c.faint, fontSize: 11.5, fontWeight: '700' }}>{s}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListEmptyComponent={<EmptyState icon="documents-outline" title="No attendance records" text="Adjust the filters to see more." />}
        renderItem={({ item }) => {
          const e = emp(item.employeeId);
          return (
            <Pressable onPress={() => setDetail(item)}>
              <View
                style={[
                  {
                    backgroundColor: c.card,
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: c.border,
                    padding: space.md,
                    marginBottom: 10,
                  },
                  shadow(c, 1),
                ]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar uri={e?.photo} name={e?.name || '?'} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 14, fontWeight: '800' }} numberOfLines={1}>
                      {e?.name}
                    </Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>
                      {e?.empId} · {shortDate(item.date)}
                    </Text>
                  </View>
                  <Chip label={item.status} tone={statusTone(item.status)} />
                </View>
                <View style={{ flexDirection: 'row', gap: space.lg, marginTop: 10, flexWrap: 'wrap' }}>
                  <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                    <Ionicons name="log-in-outline" size={13} color={c.faint} />
                    <Text style={{ color: c.faint, fontSize: 11.5 }}>{item.checkIn ? hhmm(item.checkIn.time) : '--:--'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                    <Ionicons name="log-out-outline" size={13} color={c.faint} />
                    <Text style={{ color: c.faint, fontSize: 11.5 }}>{item.checkOut ? hhmm(item.checkOut.time) : '--:--'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                    <Ionicons name="hourglass-outline" size={13} color={c.faint} />
                    <Text style={{ color: c.faint, fontSize: 11.5 }}>{minutesToHrs(item.workedMinutes)}</Text>
                  </View>
                  {item.outsideGeofence ? <Chip label="Outside geofence" tone="warn" /> : null}
                  {item.offline ? <Chip label="Offline" tone="info" icon="cloud-offline-outline" /> : null}
                  {item.approval === 'pending' ? <Chip label="Needs approval" tone="warn" /> : null}
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail ? emp(detail.employeeId)?.name || '' : ''} full>
        {detail ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: space.md }}>
              <Chip label={detail.status} tone={statusTone(detail.status)} />
              <Chip label={detail.workMode} tone="info" icon="briefcase-outline" />
              {detail.offline ? <Chip label="Offline capture" tone="warn" icon="cloud-offline-outline" /> : null}
              {detail.outsideGeofence ? <Chip label="Outside geofence" tone="warn" icon="warning-outline" /> : null}
            </View>

            {detail.checkIn ? (
              <View style={{ marginBottom: space.md }}>
                <MapPanel
                  height={180}
                  markers={[
                    { id: 'in', lat: detail.checkIn.lat, lng: detail.checkIn.lng, label: 'Check-in', tone: 'success' },
                    ...(detail.checkOut
                      ? [{ id: 'out', lat: detail.checkOut.lat, lng: detail.checkOut.lng, label: 'Checkout', tone: 'danger' as const }]
                      : []),
                    {
                      id: 'site',
                      lat: site(emp(detail.employeeId)?.siteId).lat,
                      lng: site(emp(detail.employeeId)?.siteId).lng,
                      label: site(emp(detail.employeeId)?.siteId).name,
                      tone: 'primary',
                    },
                  ]}
                  circles={[
                    {
                      lat: site(emp(detail.employeeId)?.siteId).lat,
                      lng: site(emp(detail.employeeId)?.siteId).lng,
                      radius: site(emp(detail.employeeId)?.siteId).radius,
                    },
                  ]}
                />
              </View>
            ) : null}

            <Card>
              <Row label="Date" value={prettyDate(detail.date)} icon="calendar-outline" />
              <Row label="Shift" value={db.shifts.find((s) => s.id === detail.shiftId)?.name} icon="time-outline" />
              <Row label="Check-in" value={detail.checkIn ? hhmm(detail.checkIn.time) : 'Not recorded'} icon="log-in-outline" />
              <Row label="Checkout" value={detail.checkOut ? hhmm(detail.checkOut.time) : 'Not recorded'} icon="log-out-outline" />
              <Row label="Worked" value={minutesToHrs(detail.workedMinutes)} icon="hourglass-outline" />
              <Row label="Late" value={detail.lateMinutes ? `${detail.lateMinutes} min` : 'On time'} icon="alarm-outline" />
              <Row label="Overtime" value={detail.overtimeMinutes ? `${detail.overtimeMinutes} min` : '—'} icon="trending-up-outline" />
              <Row label="Employee remarks" value={detail.remarks || '—'} icon="chatbox-ellipses-outline" multiline />
              {detail.adminNote ? <Row label="Admin note" value={detail.adminNote} icon="shield-outline" multiline /> : null}
            </Card>

            {detail.checkIn ? (
              <Card style={{ marginTop: space.md }}>
                <Text style={{ color: c.text, fontWeight: '800', fontSize: 14, marginBottom: 4 }}>Check-in evidence</Text>
                <Row label="Address" value={detail.checkIn.address} icon="location-outline" multiline />
                <Row label="Coordinates" value={`${detail.checkIn.lat.toFixed(5)}, ${detail.checkIn.lng.toFixed(5)}`} icon="pin-outline" />
                <Row label="Accuracy" value={`${detail.checkIn.accuracy} m`} icon="scan-outline" tone={detail.checkIn.accuracy > 40 ? c.warn : undefined} />
                <Row
                  label="Distance"
                  value={prettyDistance(detail.checkIn.distance)}
                  icon="navigate-outline"
                  tone={detail.checkIn.inside ? c.success : c.warn}
                />
                <Row label="Mock GPS" value={detail.checkIn.mock ? 'Suspected' : 'Not detected'} icon="alert-circle-outline" tone={detail.checkIn.mock ? c.danger : undefined} />
                {detail.checkIn.reason ? <Row label="Reason given" value={detail.checkIn.reason} icon="chatbubble-outline" multiline /> : null}
              </Card>
            ) : null}

            {detail.flags.length ? (
              <View style={{ marginTop: space.md }}>
                <Banner tone="warn" icon="flag-outline" title="Fraud & quality indicators" text={`${detail.flags.join(' · ')} — review before acting; these are indicators, not accusations.`} />
              </View>
            ) : null}

            {detail.approval === 'pending' ? (
              <View style={{ marginTop: space.md, flexDirection: 'row', gap: space.md }}>
                <Btn
                  title="Approve"
                  variant="success"
                  icon="checkmark-outline"
                  style={{ flex: 1 }}
                  onPress={() => {
                    adminCorrectAttendance(detail.id, { approval: 'approved', status: detail.workMode === 'Field Work' ? 'Field Work' : 'Present' }, 'Exceptional attendance approved by admin');
                    setDetail(null);
                  }}
                />
                <Btn
                  title="Reject"
                  variant="danger"
                  icon="close-outline"
                  style={{ flex: 1 }}
                  onPress={() => {
                    adminCorrectAttendance(detail.id, { approval: 'rejected', status: 'Absent' }, 'Exceptional attendance rejected by admin');
                    setDetail(null);
                  }}
                />
              </View>
            ) : null}

            <SectionTitle>Admin actions</SectionTitle>
            <Btn
              title="Correct this record"
              variant="secondary"
              icon="create-outline"
              onPress={() => {
                setNewStatus(detail.status);
                setCorrect(detail);
              }}
            />
            <Btn
              title="View location history"
              variant="secondary"
              icon="navigate-outline"
              style={{ marginTop: space.md }}
              onPress={() => {
                const id = detail.employeeId;
                setDetail(null);
                nav.navigate('LocationHistory', { employeeId: id, date: detail.date });
              }}
            />
          </>
        ) : null}
      </Sheet>

      <Sheet visible={!!correct} onClose={() => setCorrect(null)} title="Correct attendance">
        {correct ? (
          <>
            <Banner
              tone="info"
              icon="information-circle-outline"
              title="Original record is preserved"
              text={`${prettyDate(correct.date)} · ${correct.status} · in ${correct.checkIn ? hhmm(correct.checkIn.time) : '—'} · out ${correct.checkOut ? hhmm(correct.checkOut.time) : '—'}`}
            />
            <View style={{ height: space.lg }} />
            <PickerField label="New status" value={newStatus} options={STATUS_OPTS} onChange={setNewStatus} icon="ellipse-outline" required />
            <Field
              label="Reason for correction"
              value={reason}
              onChangeText={setReason}
              placeholder="Verified with warehouse register"
              icon="document-text-outline"
              multiline
              required
              error={err || undefined}
            />
            <Btn title="Apply correction" icon="checkmark-done-outline" onPress={applyCorrection} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
