import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppHeader, Banner, Card, Chip, Row, Screen, SectionTitle, SwitchRow } from '../../components/ui';
import { radius, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { hhmm } from '../../lib/utils';

const POINTS: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }[] = [
  {
    icon: 'log-in-outline',
    title: 'Tracking starts at check-in',
    body: 'Your location is only recorded after you check in for a shift. Nothing is collected before that.',
  },
  {
    icon: 'log-out-outline',
    title: 'Tracking stops at checkout',
    body: 'Location sharing ends the moment you check out, and never runs on weekly offs, holidays or leave days.',
  },
  {
    icon: 'notifications-outline',
    title: 'Always visible',
    body: 'A persistent notification is shown on your device while location sharing is active.',
  },
  {
    icon: 'lock-closed-outline',
    title: 'Encrypted and restricted',
    body: 'Coordinates are encrypted in transit and at rest, and are visible only to authorised administrators.',
  },
  {
    icon: 'trash-outline',
    title: 'Retention',
    body: 'Shift location history is retained for 90 days for attendance verification, then permanently deleted.',
  },
];

export default function PrivacyScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, todayRecord, setConsent } = useApp();
  const rec = todayRecord();
  const active = !!rec?.checkIn && !rec?.checkOut;
  const consent = me ? db.consent[me.id] !== false : true;
  const shift = db.shifts.find((s) => s.id === me?.shiftId)!;

  return (
    <Screen>
      <AppHeader title="Privacy & location" subtitle="What is shared and when" onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: active ? c.successSoft : c.bgAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name={active ? 'radio-outline' : 'moon-outline'} size={21} color={active ? c.success : c.faint} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 15.5, fontWeight: '800' }}>
                {active ? 'Location sharing is ON' : 'Location sharing is OFF'}
              </Text>
              <Text style={{ color: c.sub, fontSize: 12, marginTop: 3 }}>
                {active
                  ? `Sharing since ${hhmm(rec!.checkIn!.time)} · every ${Math.round(db.settings.trackingIntervalSec / 60)} min`
                  : 'It will start automatically when you check in.'}
              </Text>
            </View>
            <Chip label={active ? 'Active' : 'Idle'} tone={active ? 'success' : 'neutral'} />
          </View>
        </Card>

        <SectionTitle>Consent</SectionTitle>
        <Card>
          <SwitchRow
            icon="hand-left-outline"
            label="I consent to shift-hours location sharing"
            desc="Required to mark GPS attendance. Withdrawing consent disables geo-verified check-in."
            value={consent}
            onValueChange={setConsent}
          />
          {!consent ? (
            <View style={{ marginTop: space.sm }}>
              <Banner
                tone="warn"
                icon="alert-circle-outline"
                title="Consent withdrawn"
                text="Your administrator is notified and you may be asked to mark attendance at the office instead."
              />
            </View>
          ) : null}
        </Card>

        <SectionTitle>How it works</SectionTitle>
        {POINTS.map((p) => (
          <Card key={p.title} style={{ marginBottom: space.md }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: radius.sm,
                  backgroundColor: c.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Ionicons name={p.icon} size={16} color={c.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontSize: 14, fontWeight: '800' }}>{p.title}</Text>
                <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{p.body}</Text>
              </View>
            </View>
          </Card>
        ))}

        <SectionTitle>Your working window</SectionTitle>
        <Card>
          <Row label="Shift" value={shift.name} icon="time-outline" />
          <Row label="Tracking window" value={`${shift.start} – ${shift.end}`} icon="hourglass-outline" />
          <Row label="Interval" value={`${Math.round(db.settings.trackingIntervalSec / 60)} minutes`} icon="repeat-outline" />
          <Row label="Route tracking" value={db.settings.routeTracking ? 'Enabled' : 'Disabled'} icon="navigate-outline" />
          <Row label="Data retention" value="90 days" icon="calendar-outline" />
        </Card>
      </ScrollView>
    </Screen>
  );
}
