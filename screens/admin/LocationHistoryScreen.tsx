import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Avatar,
  Banner,
  Card,
  Chip,
  EmptyState,
  PickerField,
  Row,
  Screen,
  SectionTitle,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { dateTime, hhmm, prettyDate, prettyDistance, relTime, serverNow, ymd } from '../../lib/utils';

export default function LocationHistoryScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { db } = useApp();
  const now = serverNow();
  const today = ymd(now);

  const staff = db.employees.filter((e) => e.role === 'employee');
  const [empId, setEmpId] = useState<string>(route.params?.employeeId || staff[0]?.id);
  const emp = db.employees.find((e) => e.id === empId) || staff[0];

  const att = db.attendance.find((a) => a.employeeId === emp?.id && a.date === today);
  const pings = useMemo(
    () => db.pings.filter((p) => p.employeeId === emp?.id).sort((a, b) => a.at.localeCompare(b.at)),
    [db.pings, emp?.id]
  );
  const visits = db.visits.filter((v) => v.employeeId === emp?.id && v.arrival.slice(0, 10) === today);
  const site = db.sites.find((s) => s.id === emp?.siteId);

  const totalDistance = useMemo(() => {
    let d = 0;
    for (let i = 1; i < pings.length; i++) {
      const a = pings[i - 1];
      const b = pings[i];
      d += Math.round(
        Math.hypot((b.lat - a.lat) * 111320, (b.lng - a.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180))
      );
    }
    return d;
  }, [pings]);

  const markers = [
    ...(att?.checkIn ? [{ id: 'in', lat: att.checkIn.lat, lng: att.checkIn.lng, label: 'Check-in', tone: 'success' as const }] : []),
    ...(att?.checkOut ? [{ id: 'out', lat: att.checkOut.lat, lng: att.checkOut.lng, label: 'Checkout', tone: 'danger' as const }] : []),
    ...visits.map((v) => ({ id: v.id, lat: v.lat, lng: v.lng, label: v.customerName, tone: 'warn' as const })),
    ...(pings.length ? [{ id: 'last', lat: pings[pings.length - 1].lat, lng: pings[pings.length - 1].lng, label: 'Latest', tone: 'primary' as const }] : []),
  ];

  return (
    <Screen>
      <AppHeader title="Location history" subtitle={emp ? `${emp.name} · ${prettyDate(today)}` : ''} onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 30 }}>
        <PickerField
          label="Employee"
          value={empId}
          options={staff.map((s) => s.id)}
          renderLabel={(id) => {
            const e = db.employees.find((x) => x.id === id);
            return `${e?.name} · ${e?.empId}`;
          }}
          onChange={setEmpId}
          icon="person-outline"
        />

        {!att?.checkIn ? (
          <Card>
            <EmptyState
              icon="location-outline"
              title="No active shift today"
              text="Location history is only captured between check-in and checkout."
            />
          </Card>
        ) : (
          <>
            <MapPanel
              height={280}
              markers={markers}
              circles={site ? [{ lat: site.lat, lng: site.lng, radius: site.radius }] : []}
              route={db.settings.routeTracking ? pings.map((p) => ({ lat: p.lat, lng: p.lng })) : []}
            />

            <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
              <Card style={{ flex: 1 }}>
                <Ionicons name="navigate-outline" size={17} color={c.accent} />
                <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 6 }}>
                  {prettyDistance(totalDistance)}
                </Text>
                <Text style={{ color: c.sub, fontSize: 11 }}>Route travelled</Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Ionicons name="pulse-outline" size={17} color={c.primary} />
                <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 6 }}>{pings.length}</Text>
                <Text style={{ color: c.sub, fontSize: 11 }}>Location points</Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Ionicons name="storefront-outline" size={17} color={c.warn} />
                <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 6 }}>{visits.length}</Text>
                <Text style={{ color: c.sub, fontSize: 11 }}>Site visits</Text>
              </Card>
            </View>

            <SectionTitle>Shift summary</SectionTitle>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: space.sm }}>
                <Avatar uri={emp?.photo} name={emp?.name || ''} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '800' }}>{emp?.name}</Text>
                  <Text style={{ color: c.sub, fontSize: 11.5 }}>{emp?.designation}</Text>
                </View>
                <Chip label={att.status} tone="info" />
              </View>
              <Row label="Check-in" value={`${hhmm(att.checkIn.time)} · ${prettyDistance(att.checkIn.distance)}`} icon="log-in-outline" />
              <Row label="Check-in address" value={att.checkIn.address} icon="location-outline" multiline />
              <Row label="Checkout" value={att.checkOut ? `${hhmm(att.checkOut.time)} · ${prettyDistance(att.checkOut.distance)}` : 'On shift'} icon="log-out-outline" />
              <Row label="Route tracking" value={db.settings.routeTracking ? 'Enabled' : 'Disabled'} icon="git-branch-outline" />
              <Row label="Interval" value={`${Math.round(db.settings.trackingIntervalSec / 60)} min`} icon="repeat-outline" />
            </Card>

            {visits.length ? (
              <>
                <SectionTitle>Site visits</SectionTitle>
                {visits.map((v) => (
                  <Card key={v.id} style={{ marginBottom: space.md }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: radius.sm,
                          backgroundColor: c.warnSoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <Ionicons name="storefront-outline" size={16} color={c.warn} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontSize: 14, fontWeight: '800' }}>{v.customerName}</Text>
                        <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>{v.purpose}</Text>
                      </View>
                      <Text style={{ color: c.faint, fontSize: 11 }}>{hhmm(v.arrival)}</Text>
                    </View>
                    <Row label="Address" value={v.address} icon="location-outline" multiline />
                    <Row label="Contact" value={`${v.contactName} · ${v.contactPhone}`} icon="call-outline" />
                  </Card>
                ))}
              </>
            ) : null}

            <SectionTitle>Location points</SectionTitle>
            <Card padded={false}>
              {pings
                .slice()
                .reverse()
                .slice(0, 20)
                .map((p, i, arr) => (
                  <View key={p.id}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.md }}>
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: p.accuracy > 40 ? c.warn : c.success,
                        }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontSize: 12.5, fontWeight: '700' }}>
                          {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                        </Text>
                        <Text style={{ color: c.faint, fontSize: 11, marginTop: 2 }}>
                          {dateTime(p.at)} · ±{p.accuracy} m · battery {p.battery}%
                        </Text>
                      </View>
                      <Text style={{ color: c.faint, fontSize: 11 }}>{relTime(p.at, now)}</Text>
                    </View>
                    {i < arr.length - 1 ? <View style={{ height: 1, backgroundColor: c.border, marginLeft: 32 }} /> : null}
                  </View>
                ))}
            </Card>
          </>
        )}

        <View style={{ marginTop: space.lg }}>
          <Banner
            tone="info"
            icon="shield-checkmark-outline"
            title="Encrypted history"
            text="Location history is retained for 90 days, encrypted at rest, and every access is written to the audit log."
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
