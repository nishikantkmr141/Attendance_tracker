import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Avatar,
  Banner,
  Card,
  Chip,
  IconBtn,
  Screen,
  SectionTitle,
  StatTile,
} from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import {
  collectionTone,
  compactMoney,
  hhmm,
  minutesToHrs,
  money,
  prettyDate,
  relTime,
  serverNow,
  statusTone,
  ymd,
} from '../../lib/utils';

export default function AdminDashboard() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const now = serverNow();
  const today = ymd(now);

  const s = useMemo(() => {
    const staff = db.employees.filter((e) => e.role === 'employee' && e.active);
    const todays = db.attendance.filter((a) => a.date === today);
    const byId = (id: string) => db.employees.find((e) => e.id === id);

    const checkedIn = todays.filter((a) => a.checkIn && !a.checkOut);
    const present = todays.filter((a) => ['Present', 'Late', 'Field Work', 'Work from Home', 'Half Day'].includes(a.status));
    const late = todays.filter((a) => a.lateMinutes > 0);
    const absent = todays.filter((a) => a.status === 'Absent');
    const leave = todays.filter((a) => ['Paid Leave', 'Unpaid Leave'].includes(a.status));
    const notMarked = staff.filter((e) => !todays.some((a) => a.employeeId === e.id));
    const missingCheckout = db.attendance.filter((a) => a.date !== today && a.checkIn && !a.checkOut);
    const field = todays.filter((a) => a.workMode === 'Field Work' || a.workMode === 'Customer Site');
    const wfh = todays.filter((a) => a.workMode === 'Work from Home');
    const outside = todays.filter((a) => a.outsideGeofence);

    const lastPing = (empId: string) =>
      db.pings.filter((p) => p.employeeId === empId).sort((a, b) => b.at.localeCompare(a.at))[0];
    const stale = checkedIn.filter((a) => {
      const p = lastPing(a.employeeId);
      if (!p) return true;
      return (now.getTime() - new Date(p.at).getTime()) / 60000 > db.settings.staleMinutes;
    });

    const todayCollections = db.collections.filter((x) => x.paidAt.slice(0, 10) === today);
    const collectedToday = todayCollections.reduce((n, x) => n + x.amount, 0);
    const pendingVerify = db.collections.filter((x) => x.status === 'Submitted');
    const pendingDeposit = db.collections.filter((x) => x.status === 'Pending Deposit');
    const corrections = db.corrections.filter((x) => x.status === 'Pending');

    return {
      staff,
      todays,
      byId,
      checkedIn,
      present,
      late,
      absent,
      leave,
      notMarked,
      missingCheckout,
      field,
      wfh,
      outside,
      stale,
      collectedToday,
      pendingVerify,
      pendingDeposit,
      corrections,
      lastPing,
    };
  }, [db, today, now]);

  const unread = db.notifs.filter((n) => n.audience === 'admin' && !n.read).length;

  const recentActivity = useMemo(() => {
    const acts: { id: string; icon: keyof typeof Ionicons.glyphMap; title: string; sub: string; at: string; tone: string }[] = [];
    s.todays
      .filter((a) => a.checkIn)
      .forEach((a) =>
        acts.push({
          id: `in-${a.id}`,
          icon: 'log-in-outline',
          title: `${s.byId(a.employeeId)?.name || 'Employee'} checked in`,
          sub: `${a.workMode} · ${a.outsideGeofence ? 'outside geofence' : 'inside geofence'}`,
          at: a.checkIn!.time,
          tone: a.outsideGeofence ? c.warn : c.success,
        })
      );
    db.collections
      .filter((x) => x.paidAt.slice(0, 10) === today)
      .forEach((x) =>
        acts.push({
          id: `col-${x.id}`,
          icon: 'cash-outline',
          title: `${money(x.amount)} collected`,
          sub: `${s.byId(x.employeeId)?.name || ''} · ${x.customerName} · ${x.status}`,
          at: x.paidAt,
          tone: c.money,
        })
      );
    db.visits
      .filter((v) => v.arrival.slice(0, 10) === today)
      .forEach((v) =>
        acts.push({
          id: `vis-${v.id}`,
          icon: 'storefront-outline',
          title: `Visit at ${v.customerName}`,
          sub: `${s.byId(v.employeeId)?.name || ''} · ${v.purpose}`,
          at: v.arrival,
          tone: c.accent,
        })
      );
    return acts.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  }, [s, db, today, c]);

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: 30 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={c.sub}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 700);
            }}
          />
        }>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.lg }}>
          <Avatar uri={me?.photo} name={me?.name || 'Admin'} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.sub, fontSize: 12 }}>Operations control</Text>
            <Text style={{ color: c.text, fontSize: 18.5, fontWeight: '800', letterSpacing: -0.4 }}>
              {me?.name}
            </Text>
          </View>
          <IconBtn icon="notifications-outline" badge={unread} onPress={() => nav.navigate('Notifications')} />
        </View>

        <Card style={{ marginBottom: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.sub, fontSize: 12 }}>{prettyDate(now)}</Text>
              <Text style={{ color: c.text, fontSize: 15, fontWeight: '800', marginTop: 3 }}>
                {s.checkedIn.length} of {s.staff.length} employees on shift
              </Text>
            </View>
            <Chip label={`${Math.round((s.present.length / Math.max(1, s.staff.length)) * 100)}% present`} tone="success" />
          </View>
        </Card>

        {s.outside.length || s.stale.length || s.notMarked.length ? (
          <View style={{ marginBottom: space.md, gap: space.md }}>
            {s.outside.length ? (
              <Banner
                tone="warn"
                icon="warning-outline"
                title={`${s.outside.length} attendance outside geofence`}
                text="Exceptional attendance is waiting for your approval."
              />
            ) : null}
            {s.stale.length ? (
              <Banner
                tone="danger"
                icon="cellular-outline"
                title={`${s.stale.length} stale employee location`}
                text={`No location update in the last ${db.settings.staleMinutes} minutes while checked in.`}
              />
            ) : null}
            {s.notMarked.length ? (
              <Banner
                tone="info"
                icon="help-circle-outline"
                title={`${s.notMarked.length} employee(s) have not marked attendance`}
                text={s.notMarked.map((e) => e.name).join(', ')}
              />
            ) : null}
          </View>
        ) : null}

        <SectionTitle>Attendance today</SectionTitle>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <StatTile label="Total employees" value={s.staff.length} icon="people-outline" tone="info" onPress={() => nav.navigate('Employees')} />
          <StatTile label="Present" value={s.present.length} icon="checkmark-circle-outline" tone="success" onPress={() => nav.navigate('Records')} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <StatTile label="Absent" value={s.absent.length} icon="close-circle-outline" tone="danger" onPress={() => nav.navigate('Records')} />
          <StatTile label="Late arrivals" value={s.late.length} icon="alarm-outline" tone="warn" onPress={() => nav.navigate('Records')} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <StatTile label="On leave" value={s.leave.length} icon="airplane-outline" tone="info" />
          <StatTile label="Checked in now" value={s.checkedIn.length} icon="radio-outline" tone="success" onPress={() => nav.navigate('LiveMap')} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <StatTile label="Missing checkout" value={s.missingCheckout.length} icon="hourglass-outline" tone="warn" onPress={() => nav.navigate('Records')} />
          <StatTile label="Field / WFH" value={`${s.field.length} / ${s.wfh.length}`} icon="briefcase-outline" tone="info" />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <StatTile label="Outside geofence" value={s.outside.length} icon="warning-outline" tone="warn" onPress={() => nav.navigate('Records')} />
          <StatTile label="Stale locations" value={s.stale.length} icon="cellular-outline" tone="danger" onPress={() => nav.navigate('LiveMap')} />
        </View>

        <SectionTitle>Collections</SectionTitle>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <StatTile
            label="Collected today"
            value={compactMoney(s.collectedToday)}
            icon="wallet-outline"
            tone="success"
            onPress={() => nav.navigate('Money')}
          />
          <StatTile
            label="Pending verification"
            value={compactMoney(s.pendingVerify.reduce((n, x) => n + x.amount, 0))}
            sub={`${s.pendingVerify.length} entries`}
            icon="shield-outline"
            tone="warn"
            onPress={() => nav.navigate('Money')}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <StatTile
            label="Pending deposit"
            value={compactMoney(s.pendingDeposit.reduce((n, x) => n + x.amount, 0))}
            sub={`${s.pendingDeposit.length} entries`}
            icon="briefcase-outline"
            tone="info"
            onPress={() => nav.navigate('Money')}
          />
          <StatTile
            label="Correction requests"
            value={s.corrections.length}
            icon="create-outline"
            tone="warn"
            onPress={() => nav.navigate('Corrections')}
          />
        </View>

        <SectionTitle
          right={
            <Pressable onPress={() => nav.navigate('LiveMap')}>
              <Text style={{ color: c.primary, fontSize: 12.5, fontWeight: '700' }}>Open map</Text>
            </Pressable>
          }>
          On shift right now
        </SectionTitle>
        {s.checkedIn.length === 0 ? (
          <Card>
            <Text style={{ color: c.sub, fontSize: 13 }}>Nobody is currently checked in.</Text>
          </Card>
        ) : (
          s.checkedIn.map((a) => {
            const emp = s.byId(a.employeeId)!;
            const p = s.lastPing(a.employeeId);
            const staleMin = p ? Math.round((now.getTime() - new Date(p.at).getTime()) / 60000) : 999;
            const isStale = staleMin > db.settings.staleMinutes;
            return (
              <Pressable key={a.id} onPress={() => nav.navigate('LiveMap', { focus: emp.id })}>
                <View
                  style={[
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      backgroundColor: c.card,
                      borderRadius: radius.lg,
                      borderWidth: 1,
                      borderColor: c.border,
                      padding: space.md,
                      marginBottom: 10,
                    },
                    shadow(c, 1),
                  ]}>
                  <Avatar uri={emp.photo} name={emp.name} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 14, fontWeight: '700' }}>{emp.name}</Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>
                      In {hhmm(a.checkIn!.time)} · {minutesToHrs(Math.round((now.getTime() - new Date(a.checkIn!.time).getTime()) / 60000))}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 5 }}>
                    <Chip label={a.status} tone={statusTone(a.status)} />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 4,
                          backgroundColor: isStale ? c.danger : c.success,
                        }}
                      />
                      <Text style={{ color: isStale ? c.danger : c.sub, fontSize: 10.5 }}>
                        {p ? `${staleMin}m ago` : 'no signal'}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}

        <SectionTitle>Recent activity</SectionTitle>
        <Card padded={false}>
          {recentActivity.map((a, i) => (
            <View key={a.id}>
              <View style={{ flexDirection: 'row', gap: 12, padding: space.lg, alignItems: 'center' }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: c.bgAlt,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name={a.icon} size={16} color={a.tone} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 13.5, fontWeight: '700' }}>{a.title}</Text>
                  <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                    {a.sub}
                  </Text>
                </View>
                <Text style={{ color: c.faint, fontSize: 11 }}>{relTime(a.at, now)}</Text>
              </View>
              {i < recentActivity.length - 1 ? <View style={{ height: 1, backgroundColor: c.border }} /> : null}
            </View>
          ))}
          {recentActivity.length === 0 ? (
            <Text style={{ color: c.sub, fontSize: 13, padding: space.lg }}>No activity recorded today.</Text>
          ) : null}
        </Card>

        <SectionTitle>Latest collections</SectionTitle>
        {db.collections
          .slice()
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 4)
          .map((x) => (
            <Pressable key={x.id} onPress={() => nav.navigate('Money')}>
              <Card style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 15, fontWeight: '800' }}>{money(x.amount)}</Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 3 }}>
                      {x.receiptNo} · {x.customerName} · {s.byId(x.employeeId)?.name}
                    </Text>
                  </View>
                  <Chip label={x.status} tone={collectionTone(x.status)} />
                </View>
              </Card>
            </Pressable>
          ))}
      </ScrollView>
    </Screen>
  );
}
