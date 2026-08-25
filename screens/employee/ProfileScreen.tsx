import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Avatar,
  Banner,
  Btn,
  Card,
  Chip,
  Row,
  Screen,
  SectionTitle,
  Sheet,
  SwitchRow,
} from '../../components/ui';
import { radius, space, useTheme, useThemeMode } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { dateTime, minutesToHrs, prettyDate, relTime } from '../../lib/utils';

export default function ProfileScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { mode, setMode } = useThemeMode();
  const { db, me, logout, setBiometric, session } = useApp();
  const [confirm, setConfirm] = useState<null | 'one' | 'all'>(null);

  if (!me) return null;
  const shift = db.shifts.find((s) => s.id === me.shiftId)!;
  const site = db.sites.find((s) => s.id === me.siteId)!;
  const mine = db.attendance.filter((a) => a.employeeId === me.id);
  const hours = mine.reduce((s, a) => s + a.workedMinutes, 0);
  const collected = db.collections
    .filter((x) => x.employeeId === me.id && ['Verified', 'Deposited', 'Pending Deposit'].includes(x.status))
    .reduce((s, x) => s + x.amount, 0);

  return (
    <Screen>
      <AppHeader title="Profile" subtitle={me.empId} onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }}>
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: space.md }}>
            <Avatar uri={me.photo} name={me.name} size={82} />
            <Text style={{ color: c.text, fontSize: 20, fontWeight: '800', marginTop: space.md }}>
              {me.name}
            </Text>
            <Text style={{ color: c.sub, fontSize: 13, marginTop: 3 }}>
              {me.designation} · {me.department}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: space.md }}>
              <Chip label={me.active ? 'Active' : 'Inactive'} tone={me.active ? 'success' : 'danger'} />
              <Chip label={shift.name.split(' (')[0]} tone="info" icon="time-outline" />
            </View>
          </View>
        </Card>

        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
          <Card style={{ flex: 1 }}>
            <Ionicons name="hourglass-outline" size={17} color={c.primary} />
            <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 6 }}>
              {Math.round(hours / 60)}h
            </Text>
            <Text style={{ color: c.sub, fontSize: 11 }}>Total logged</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Ionicons name="wallet-outline" size={17} color={c.money} />
            <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 6 }}>
              ₹{Math.round(collected / 1000)}K
            </Text>
            <Text style={{ color: c.sub, fontSize: 11 }}>Collected</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Ionicons name="map-outline" size={17} color={c.accent} />
            <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 6 }}>
              {db.visits.filter((v) => v.employeeId === me.id).length}
            </Text>
            <Text style={{ color: c.sub, fontSize: 11 }}>Site visits</Text>
          </Card>
        </View>

        <SectionTitle>Employment</SectionTitle>
        <Card>
          <Row label="Employee ID" value={me.empId} icon="id-card-outline" />
          <Row label="Email" value={me.email} icon="mail-outline" />
          <Row label="Mobile" value={me.phone} icon="call-outline" />
          <Row label="Department" value={me.department} icon="business-outline" />
          <Row label="Reporting to" value={me.manager} icon="person-outline" />
          <Row label="Shift" value={shift.name} icon="time-outline" />
          <Row label="Assigned site" value={site.name} icon="location-outline" />
          <Row label="Joined on" value={prettyDate(me.joinedOn)} icon="calendar-outline" />
        </Card>

        <SectionTitle>Security</SectionTitle>
        <Card>
          <SwitchRow
            icon="finger-print-outline"
            label="Biometric unlock"
            desc="Use fingerprint or face unlock after your first password sign-in."
            value={me.biometric}
            onValueChange={setBiometric}
          />
          <Pressable
            onPress={() => nav.navigate('ChangePassword')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: radius.sm,
                backgroundColor: c.bgAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="key-outline" size={16} color={c.sub} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '600' }}>Change password</Text>
              <Text style={{ color: c.sub, fontSize: 12, marginTop: 2 }}>
                Last changed when the account was created
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={c.faint} />
          </Pressable>
        </Card>

        <SectionTitle>Signed-in devices</SectionTitle>
        <Card>
          {me.devices.length === 0 ? (
            <Text style={{ color: c.sub, fontSize: 13 }}>No other devices are signed in.</Text>
          ) : (
            me.devices.map((d) => (
              <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
                <Ionicons name="phone-portrait-outline" size={18} color={c.sub} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 13.5, fontWeight: '700' }}>{d.name}</Text>
                  <Text style={{ color: c.faint, fontSize: 11.5, marginTop: 2 }}>
                    Active {relTime(d.lastActive)}
                  </Text>
                </View>
                {d.current ? <Chip label="This device" tone="success" /> : null}
              </View>
            ))
          )}
          {session ? (
            <Text style={{ color: c.faint, fontSize: 11, marginTop: space.sm }}>
              Session expires {dateTime(session.expiresAt)} · token {session.token.slice(0, 12)}…
            </Text>
          ) : null}
        </Card>

        <SectionTitle>Appearance</SectionTitle>
        <Card>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['system', 'light', 'dark'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: mode === m ? c.primary : c.border,
                  backgroundColor: mode === m ? c.primarySoft : c.cardAlt,
                  alignItems: 'center',
                }}>
                <Ionicons
                  name={m === 'system' ? 'phone-portrait-outline' : m === 'light' ? 'sunny-outline' : 'moon-outline'}
                  size={17}
                  color={mode === m ? c.primary : c.sub}
                />
                <Text
                  style={{
                    color: mode === m ? c.primary : c.sub,
                    fontSize: 12,
                    fontWeight: '700',
                    marginTop: 5,
                    textTransform: 'capitalize',
                  }}>
                  {m}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <View style={{ marginTop: space.lg, gap: space.md }}>
          <Btn title="Sign out" variant="secondary" icon="log-out-outline" onPress={() => setConfirm('one')} />
          <Btn title="Sign out from all devices" variant="danger" icon="shield-outline" onPress={() => setConfirm('all')} />
        </View>
      </ScrollView>

      <Sheet visible={!!confirm} onClose={() => setConfirm(null)} title="Confirm sign out">
        <Banner
          tone="warn"
          icon="alert-circle-outline"
          title={confirm === 'all' ? 'Sign out everywhere' : 'Sign out of this device'}
          text={
            confirm === 'all'
              ? 'All active sessions and tokens will be revoked. You will need to sign in again on every device.'
              : 'Your session token on this device will be revoked immediately.'
          }
        />
        <Btn
          title="Yes, sign out"
          variant="danger"
          icon="log-out-outline"
          style={{ marginTop: space.lg }}
          onPress={() => {
            const all = confirm === 'all';
            setConfirm(null);
            logout(all);
          }}
        />
        <Btn title="Cancel" variant="secondary" style={{ marginTop: space.md }} onPress={() => setConfirm(null)} />
      </Sheet>
    </Screen>
  );
}
