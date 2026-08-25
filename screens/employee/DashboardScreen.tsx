import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Avatar,
  Banner,
  Btn,
  Card,
  Chip,
  Divider,
  IconBtn,
  Row,
  Screen,
  SectionTitle,
} from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import {
  compactMoney,
  dateTime,
  hhmm,
  minutesToHrs,
  prettyDate,
  prettyDistance,
  relTime,
  serverNow,
  statusTone,
  ymd,
} from '../../lib/utils';

export default function DashboardScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, todayRecord, syncPending, addPing } = useApp();
  const [now, setNow] = useState(serverNow());
  const [refreshing, setRefreshing] = useState(false);

  const rec = todayRecord();
  const active = !!rec?.checkIn && !rec?.checkOut;

  useEffect(() => {
    const t = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(t);
  }, []);

  // location tracking heartbeat — only while the shift is active
  useEffect(() => {
    if (!active || !me || !rec?.checkIn) return;
    const iv = setInterval(() => {
      addPing({
        employeeId: me.id,
        at: serverNow().toISOString(),
        lat: rec.checkIn!.lat + (Math.random() - 0.5) * 0.002,
        lng: rec.checkIn!.lng + (Math.random() - 0.5) * 0.002,
        accuracy: 6 + Math.floor(Math.random() * 25),
        battery: 80,
      });
    }, Math.max(20, db.settings.trackingIntervalSec) * 1000);
    return () => clearInterval(iv);
  }, [active, me, rec?.checkIn, db.settings.trackingIntervalSec, addPing]);

  if (!me) return null;

  const shift = db.shifts.find((s) => s.id === me.shiftId)!;
  const site = db.sites.find((s) => s.id === me.siteId)!;
  const today = ymd(now);

  const worked = rec?.checkIn
    ? rec.checkOut
      ? rec.workedMinutes
      : Math.round((now.getTime() - new Date(rec.checkIn.time).getTime()) / 60000)
    : 0;

  const myVisits = db.visits.filter((v) => v.employeeId === me.id);
  const todayVisits = myVisits.filter((v) => v.arrival.slice(0, 10) === today);
  const myCollections = db.collections.filter((x) => x.employeeId === me.id);
  const todayMoney = myCollections
    .filter((x) => x.paidAt.slice(0, 10) === today)
    .reduce((s, x) => s + x.amount, 0);
  const pendingDeposit = myCollections
    .filter((x) => x.status === 'Pending Deposit')
    .reduce((s, x) => s + x.amount, 0);
  const notifs = db.notifs.filter(
    (n) => n.audience === 'employee' && (!n.employeeId || n.employeeId === me.id)
  );
  const unread = notifs.filter((n) => !n.read).length;
  const pendingSync = db.attendance.filter(
    (a) => a.employeeId === me.id && a.syncState === 'pending'
  ).length;
  const myCorrections = db.corrections.filter(
    (x) => x.employeeId === me.id && x.status === 'Pending'
  ).length;

  const monthRecords = db.attendance.filter(
    (a) => a.employeeId === me.id && a.date.slice(0, 7) === today.slice(0, 7)
  );
  const presentDays = monthRecords.filter((a) =>
    ['Present', 'Late', 'Work from Home', 'Field Work', 'Half Day'].includes(a.status)
  ).length;

  const status = rec?.status || (rec ? rec.status : 'Not marked');
  const tone = rec ? statusTone(rec.status) : 'neutral';

  const quick: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    to: string;
    tone: string;
    bg: string;
  }[] = [
    { icon: 'location', label: 'Work location', to: 'Visits', tone: c.accent, bg: c.infoSoft },
    { icon: 'cash', label: 'Money received', to: 'Money', tone: c.money, bg: c.moneySoft },
    { icon: 'create-outline', label: 'Correction', to: 'Correction', tone: c.warn, bg: c.warnSoft },
    { icon: 'time-outline', label: 'History', to: 'AttendanceHistory', tone: c.primary, bg: c.primarySoft },
  ];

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
              setTimeout(() => {
                setNow(serverNow());
                setRefreshing(false);
              }, 700);
            }}
          />
        }>
        {/* identity header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.lg }}>
          <Pressable onPress={() => nav.navigate('Profile')}>
            <Avatar uri={me.photo} name={me.name} size={50} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.sub, fontSize: 12 }}>
              {now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'}
            </Text>
            <Text style={{ color: c.text, fontSize: 18.5, fontWeight: '800', letterSpacing: -0.4 }} numberOfLines={1}>
              {me.name}
            </Text>
            <Text style={{ color: c.faint, fontSize: 11.5, marginTop: 1 }}>
              {me.empId} · {me.designation}
            </Text>
          </View>
          <IconBtn icon="notifications-outline" badge={unread} onPress={() => nav.navigate('Notifications')} />
        </View>

        {pendingSync ? (
          <View style={{ marginBottom: space.md }}>
            <Banner
              tone="warn"
              icon="cloud-offline-outline"
              title={`${pendingSync} record pending sync`}
              text="Attendance captured offline is stored on this device with its original timestamp."
              action={<Btn title="Sync now" small icon="sync" onPress={() => syncPending()} />}
            />
          </View>
        ) : null}

        {/* today card */}
        <View
          style={[
            {
              borderRadius: radius.xl,
              padding: space.xl,
              backgroundColor: c.card,
              borderWidth: 1,
              borderColor: c.border,
              marginBottom: space.md,
            },
            shadow(c, 2),
          ]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.sub, fontSize: 12 }}>{prettyDate(now)}</Text>
              <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '700', marginTop: 3 }}>
                {shift.name}
              </Text>
            </View>
            <Chip label={rec ? status : 'Not marked'} tone={tone} icon={rec ? 'ellipse' : 'alert-circle-outline'} />
          </View>

          <View style={{ alignItems: 'center', paddingVertical: space.xl }}>
            <Text style={{ color: c.text, fontSize: 44, fontWeight: '800', letterSpacing: -1.6 }}>
              {minutesToHrs(worked)}
            </Text>
            <Text style={{ color: c.sub, fontSize: 12, marginTop: 4 }}>
              {active ? 'Working now · live' : rec?.checkOut ? 'Total hours today' : 'Not started yet'}
            </Text>
            {active ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.success }} />
                <Text style={{ color: c.success, fontSize: 11.5, fontWeight: '700' }}>
                  Location sharing active
                </Text>
              </View>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', gap: space.md }}>
            <View style={{ flex: 1, backgroundColor: c.cardAlt, borderRadius: radius.md, padding: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="log-in-outline" size={14} color={c.success} />
                <Text style={{ color: c.sub, fontSize: 11.5, fontWeight: '700' }}>Check-in</Text>
              </View>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 5 }}>
                {rec?.checkIn ? hhmm(rec.checkIn.time) : '--:--'}
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: c.cardAlt, borderRadius: radius.md, padding: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="log-out-outline" size={14} color={c.danger} />
                <Text style={{ color: c.sub, fontSize: 11.5, fontWeight: '700' }}>Checkout</Text>
              </View>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 5 }}>
                {rec?.checkOut ? hhmm(rec.checkOut.time) : '--:--'}
              </Text>
            </View>
          </View>

          <Divider />
          <Row label="Assigned site" value={site.name} icon="business-outline" />
          <Row
            label="Geofence"
            value={`${prettyDistance(site.radius)} allowed radius`}
            icon="scan-outline"
          />
          {rec?.checkIn ? (
            <Row
              label="Distance at check-in"
              value={`${prettyDistance(rec.checkIn.distance)} · accuracy ${rec.checkIn.accuracy} m`}
              icon="navigate-outline"
              tone={rec.checkIn.inside ? c.success : c.warn}
            />
          ) : null}

          <Btn
            title={!rec?.checkIn ? 'Check in now' : rec.checkOut ? 'Shift completed' : 'Check out'}
            icon={!rec?.checkIn ? 'log-in-outline' : rec.checkOut ? 'checkmark-done' : 'log-out-outline'}
            variant={!rec?.checkIn ? 'primary' : rec.checkOut ? 'secondary' : 'danger'}
            disabled={!!rec?.checkOut}
            style={{ marginTop: space.lg }}
            onPress={() => nav.navigate('Punch', { mode: rec?.checkIn ? 'out' : 'in' })}
          />
        </View>

        {rec?.outsideGeofence ? (
          <View style={{ marginBottom: space.md }}>
            <Banner
              tone="warn"
              icon="warning-outline"
              title="Marked outside geofence"
              text={`${prettyDistance(rec.checkIn?.distance || 0)} from ${site.name}. Reason: ${rec.checkIn?.reason || '—'}. Sent to admin for approval.`}
            />
          </View>
        ) : null}

        {/* quick actions */}
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.lg }}>
          {quick.map((q) => (
            <Pressable
              key={q.label}
              onPress={() => nav.navigate(q.to)}
              style={({ pressed }) => [
                {
                  flex: 1,
                  backgroundColor: c.card,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: c.border,
                  paddingVertical: space.lg,
                  paddingHorizontal: 8,
                  alignItems: 'center',
                  opacity: pressed ? 0.7 : 1,
                },
                shadow(c, 1),
              ]}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: q.bg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                }}>
                <Ionicons name={q.icon} size={17} color={q.tone} />
              </View>
              <Text style={{ color: c.text, fontSize: 10.5, fontWeight: '700', textAlign: 'center' }}>
                {q.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* today summary */}
        <SectionTitle>Today at a glance</SectionTitle>
        <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
          <Card style={{ flex: 1 }}>
            <Ionicons name="map-outline" size={18} color={c.accent} />
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '800', marginTop: 8 }}>
              {todayVisits.length}
            </Text>
            <Text style={{ color: c.sub, fontSize: 11.5 }}>Work locations</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Ionicons name="wallet-outline" size={18} color={c.money} />
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '800', marginTop: 8 }}>
              {compactMoney(todayMoney)}
            </Text>
            <Text style={{ color: c.sub, fontSize: 11.5 }}>Collected</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Ionicons name="calendar-outline" size={18} color={c.primary} />
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '800', marginTop: 8 }}>
              {presentDays}
            </Text>
            <Text style={{ color: c.sub, fontSize: 11.5 }}>Days this month</Text>
          </Card>
        </View>

        {pendingDeposit > 0 ? (
          <View style={{ marginBottom: space.md }}>
            <Banner
              tone="warn"
              icon="briefcase-outline"
              title={`${compactMoney(pendingDeposit)} pending deposit`}
              text="Deposit collected cash at the branch and update the entry."
              action={<Btn title="Open collections" small variant="secondary" onPress={() => nav.navigate('Money')} />}
            />
          </View>
        ) : null}

        {myCorrections ? (
          <View style={{ marginBottom: space.md }}>
            <Banner
              tone="info"
              icon="hourglass-outline"
              title={`${myCorrections} correction request pending`}
              text="Your administrator will review the request and respond with remarks."
            />
          </View>
        ) : null}

        {/* recent activity */}
        <SectionTitle
          right={
            <Pressable onPress={() => nav.navigate('Notifications')}>
              <Text style={{ color: c.primary, fontSize: 12.5, fontWeight: '700' }}>See all</Text>
            </Pressable>
          }>
          Notifications
        </SectionTitle>
        <Card padded={false}>
          {notifs.slice(0, 4).map((n, i) => (
            <View key={n.id}>
              <View style={{ flexDirection: 'row', gap: 12, padding: space.lg, alignItems: 'flex-start' }}>
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor:
                      n.kind === 'success'
                        ? c.successSoft
                        : n.kind === 'warn'
                          ? c.warnSoft
                          : n.kind === 'danger'
                            ? c.dangerSoft
                            : n.kind === 'money'
                              ? c.moneySoft
                              : c.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons
                    name={
                      n.kind === 'money'
                        ? 'cash-outline'
                        : n.kind === 'success'
                          ? 'checkmark-circle-outline'
                          : n.kind === 'warn'
                            ? 'alert-circle-outline'
                            : n.kind === 'danger'
                              ? 'close-circle-outline'
                              : 'information-circle-outline'
                    }
                    size={15}
                    color={
                      n.kind === 'success'
                        ? c.success
                        : n.kind === 'warn'
                          ? c.warn
                          : n.kind === 'danger'
                            ? c.danger
                            : n.kind === 'money'
                              ? c.money
                              : c.primary
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 13.5, fontWeight: '700' }}>{n.title}</Text>
                  <Text style={{ color: c.sub, fontSize: 12, marginTop: 3, lineHeight: 17 }}>{n.body}</Text>
                  <Text style={{ color: c.faint, fontSize: 11, marginTop: 5 }}>{relTime(n.createdAt, now)}</Text>
                </View>
                {!n.read ? (
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary, marginTop: 6 }} />
                ) : null}
              </View>
              {i < 3 ? <View style={{ height: 1, backgroundColor: c.border }} /> : null}
            </View>
          ))}
        </Card>

        <Text style={{ color: c.faint, fontSize: 11, textAlign: 'center', marginTop: space.xl }}>
          Server time · {dateTime(now)}
        </Text>
      </ScrollView>
    </Screen>
  );
}
