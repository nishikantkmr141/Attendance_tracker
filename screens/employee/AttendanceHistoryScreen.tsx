import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Banner,
  Btn,
  Card,
  Chip,
  EmptyState,
  Row,
  Screen,
  Sheet,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import {
  dayName,
  hhmm,
  minutesToHrs,
  prettyDate,
  prettyDistance,
  shortDate,
  statusTone,
} from '../../lib/utils';
import type { Attendance } from '../../lib/types';

const STATUSES = ['All', 'Present', 'Late', 'Field Work', 'Work from Home', 'Half Day', 'Absent', 'Paid Leave', 'Missed Checkout', 'Pending Approval'];

export default function AttendanceHistoryScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me } = useApp();
  const [filter, setFilter] = useState('All');
  const [detail, setDetail] = useState<Attendance | null>(null);

  const mine = useMemo(
    () => db.attendance.filter((a) => a.employeeId === me?.id).sort((a, b) => b.date.localeCompare(a.date)),
    [db.attendance, me?.id]
  );
  const list = filter === 'All' ? mine : mine.filter((a) => a.status === filter);

  const month = mine.filter((a) => a.date.slice(0, 7) === (mine[0]?.date.slice(0, 7) || ''));
  const totals = {
    present: month.filter((a) => ['Present', 'Late', 'Field Work', 'Work from Home'].includes(a.status)).length,
    late: month.filter((a) => a.lateMinutes > 0).length,
    absent: month.filter((a) => a.status === 'Absent').length,
    hours: month.reduce((s, a) => s + a.workedMinutes, 0),
    overtime: month.reduce((s, a) => s + a.overtimeMinutes, 0),
  };

  const site = db.sites.find((s) => s.id === me?.siteId) || db.sites[0];

  const renderItem = ({ item }: { item: Attendance }) => (
    <Pressable onPress={() => setDetail(item)}>
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
            backgroundColor: c.card,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: c.border,
            padding: space.md,
            marginBottom: 10,
          },
          shadow(c, 1),
        ]}>
        <View
          style={{
            width: 48,
            height: 52,
            borderRadius: radius.md,
            backgroundColor: c.cardAlt,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ color: c.text, fontSize: 16, fontWeight: '800' }}>
            {item.date.slice(8, 10)}
          </Text>
          <Text style={{ color: c.faint, fontSize: 10, marginTop: 1 }}>{dayName(item.date)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Chip label={item.status} tone={statusTone(item.status)} />
            {item.offline ? <Ionicons name="cloud-offline-outline" size={13} color={c.warn} /> : null}
            {item.outsideGeofence ? <Ionicons name="warning-outline" size={13} color={c.warn} /> : null}
          </View>
          <Text style={{ color: c.sub, fontSize: 12, marginTop: 6 }}>
            {item.checkIn ? hhmm(item.checkIn.time) : '--:--'} → {item.checkOut ? hhmm(item.checkOut.time) : '--:--'}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: c.text, fontSize: 13.5, fontWeight: '800' }}>
            {minutesToHrs(item.workedMinutes)}
          </Text>
          {item.lateMinutes > 0 ? (
            <Text style={{ color: c.warn, fontSize: 11, marginTop: 2 }}>+{item.lateMinutes}m late</Text>
          ) : item.overtimeMinutes > 0 ? (
            <Text style={{ color: c.success, fontSize: 11, marginTop: 2 }}>
              +{item.overtimeMinutes}m OT
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );

  return (
    <Screen>
      <AppHeader title="Attendance history" subtitle={me?.empId} onBack={() => nav.goBack()} />

      <View style={{ paddingHorizontal: space.lg, flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>Present</Text>
          <Text style={{ color: c.success, fontSize: 18, fontWeight: '800', marginTop: 3 }}>
            {totals.present}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>Late days</Text>
          <Text style={{ color: c.warn, fontSize: 18, fontWeight: '800', marginTop: 3 }}>{totals.late}</Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>Hours</Text>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: 3 }}>
            {Math.round(totals.hours / 60)}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>Overtime</Text>
          <Text style={{ color: c.accent, fontSize: 18, fontWeight: '800', marginTop: 3 }}>
            {Math.round(totals.overtime / 60)}
          </Text>
        </Card>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: 8, paddingBottom: space.md }}>
        {STATUSES.map((s) => (
          <Pressable
            key={s}
            onPress={() => setFilter(s)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: filter === s ? c.primary : c.card,
              borderWidth: 1,
              borderColor: filter === s ? c.primary : c.border,
            }}>
            <Text
              style={{
                color: filter === s ? (c.dark ? '#04101F' : '#fff') : c.sub,
                fontSize: 12,
                fontWeight: '700',
              }}>
              {s}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListEmptyComponent={
          <EmptyState icon="calendar-outline" title="No records" text="No attendance matches this filter." />
        }
      />

      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail ? prettyDate(detail.date) : ''} full>
        {detail ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: space.md, flexWrap: 'wrap' }}>
              <Chip label={detail.status} tone={statusTone(detail.status)} />
              <Chip label={detail.workMode} tone="info" icon="briefcase-outline" />
              {detail.offline ? <Chip label="Offline capture" tone="warn" icon="cloud-offline-outline" /> : null}
              {detail.syncState === 'pending' ? <Chip label="Pending sync" tone="warn" icon="sync-outline" /> : null}
              {detail.approval === 'pending' ? <Chip label="Awaiting approval" tone="warn" icon="hourglass-outline" /> : null}
            </View>

            {detail.checkIn ? (
              <View style={{ marginBottom: space.md }}>
                <MapPanel
                  height={170}
                  markers={[
                    { id: 'in', lat: detail.checkIn.lat, lng: detail.checkIn.lng, label: 'Check-in', tone: 'success' },
                    ...(detail.checkOut
                      ? [{ id: 'out', lat: detail.checkOut.lat, lng: detail.checkOut.lng, label: 'Checkout', tone: 'danger' as const }]
                      : []),
                    { id: 'site', lat: site.lat, lng: site.lng, label: site.name, tone: 'primary' },
                  ]}
                  circles={[{ lat: site.lat, lng: site.lng, radius: site.radius }]}
                />
              </View>
            ) : null}

            <Card>
              <Row label="Shift" value={db.shifts.find((s) => s.id === detail.shiftId)?.name} icon="time-outline" />
              <Row label="Check-in" value={detail.checkIn ? hhmm(detail.checkIn.time) : 'Not recorded'} icon="log-in-outline" />
              <Row label="Checkout" value={detail.checkOut ? hhmm(detail.checkOut.time) : 'Not recorded'} icon="log-out-outline" />
              <Row label="Working hours" value={minutesToHrs(detail.workedMinutes)} icon="hourglass-outline" />
              <Row label="Late by" value={detail.lateMinutes ? `${detail.lateMinutes} min` : 'On time'} icon="alarm-outline" tone={detail.lateMinutes ? c.warn : undefined} />
              <Row label="Early checkout" value={detail.earlyMinutes ? `${detail.earlyMinutes} min` : '—'} icon="exit-outline" />
              <Row label="Overtime" value={detail.overtimeMinutes ? `${detail.overtimeMinutes} min` : '—'} icon="trending-up-outline" tone={detail.overtimeMinutes ? c.success : undefined} />
              <Row label="Remarks" value={detail.remarks || '—'} icon="chatbox-ellipses-outline" multiline />
              {detail.adminNote ? <Row label="Admin note" value={detail.adminNote} icon="shield-outline" multiline /> : null}
            </Card>

            {detail.checkIn ? (
              <Card style={{ marginTop: space.md }}>
                <Text style={{ color: c.text, fontWeight: '800', fontSize: 14, marginBottom: 6 }}>
                  Check-in location
                </Text>
                <Row label="Address" value={detail.checkIn.address} icon="location-outline" multiline />
                <Row label="Accuracy" value={`${detail.checkIn.accuracy} m`} icon="scan-outline" />
                <Row
                  label="Distance"
                  value={prettyDistance(detail.checkIn.distance)}
                  icon="navigate-outline"
                  tone={detail.checkIn.inside ? c.success : c.warn}
                />
                {detail.checkIn.reason ? (
                  <Row label="Geofence reason" value={detail.checkIn.reason} icon="alert-circle-outline" multiline />
                ) : null}
              </Card>
            ) : null}

            {detail.flags.length ? (
              <View style={{ marginTop: space.md }}>
                <Banner
                  tone="warn"
                  icon="flag-outline"
                  title="System flags"
                  text={detail.flags.join(' · ')}
                />
              </View>
            ) : null}

            <Btn
              title="Request a correction"
              variant="secondary"
              icon="create-outline"
              style={{ marginTop: space.md }}
              onPress={() => {
                const id = detail.id;
                setDetail(null);
                nav.navigate('Correction', {
                  type: detail.checkOut ? 'Incorrect Time' : 'Missed Checkout',
                  targetId: id,
                });
              }}
            />
            <Text style={{ color: c.faint, fontSize: 11, marginTop: space.md, textAlign: 'center' }}>
              Record {shortDate(detail.date)} · original data is always preserved in the audit log.
            </Text>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
