import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Avatar,
  Banner,
  Btn,
  Card,
  Chip,
  EmptyState,
  Row,
  Screen,
  SectionTitle,
  Segmented,
} from '../../components/ui';
import { MapPanel, type MapMarker } from '../../components/MapPanel';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { hhmm, minutesToHrs, prettyDistance, relTime, serverNow, statusTone, ymd } from '../../lib/utils';

export default function LiveMapScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { db } = useApp();
  const now = serverNow();
  const today = ymd(now);

  const [selected, setSelected] = useState<string | null>(route.params?.focus || null);
  const [layer, setLayer] = useState<'people' | 'sites'>('people');

  const rows = useMemo(() => {
    return db.attendance
      .filter((a) => a.date === today && a.checkIn)
      .map((a) => {
        const emp = db.employees.find((e) => e.id === a.employeeId)!;
        const pings = db.pings
          .filter((p) => p.employeeId === a.employeeId)
          .sort((x, y) => x.at.localeCompare(y.at));
        const last = pings[pings.length - 1];
        const ageMin = last ? Math.round((now.getTime() - new Date(last.at).getTime()) / 60000) : 9999;
        const state: 'online' | 'stale' | 'offline' = a.checkOut
          ? 'offline'
          : ageMin <= db.settings.staleMinutes
            ? 'online'
            : 'stale';
        return { att: a, emp, pings, last, ageMin, state };
      })
      .sort((a, b) => a.state.localeCompare(b.state));
  }, [db, today, now]);

  const activeRows = rows.filter((r) => !r.att.checkOut);
  const sel = rows.find((r) => r.emp.id === selected) || null;

  const markers: MapMarker[] = useMemo(() => {
    if (layer === 'sites') {
      return db.sites.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.name, tone: 'primary' as const }));
    }
    const base = (sel ? [sel] : activeRows).map((r) => ({
      id: r.emp.id,
      lat: r.last?.lat ?? r.att.checkIn!.lat,
      lng: r.last?.lng ?? r.att.checkIn!.lng,
      label: r.emp.name.split(' ')[0],
      tone: (r.state === 'online' ? 'success' : r.state === 'stale' ? 'warn' : 'neutral') as 'success' | 'warn' | 'neutral',
    }));
    if (sel) {
      base.push({ id: `${sel.emp.id}-in`, lat: sel.att.checkIn!.lat, lng: sel.att.checkIn!.lng, label: 'Check-in', tone: 'primary' as never });
      db.visits
        .filter((v) => v.employeeId === sel.emp.id && v.arrival.slice(0, 10) === today)
        .forEach((v) => base.push({ id: v.id, lat: v.lat, lng: v.lng, label: v.customerName, tone: 'warn' as never }));
    }
    return base;
  }, [layer, db.sites, db.visits, activeRows, sel, today]);

  const circles = useMemo(() => {
    if (layer === 'sites') return db.sites.map((s) => ({ lat: s.lat, lng: s.lng, radius: s.radius }));
    if (sel) {
      const site = db.sites.find((s) => s.id === sel.emp.siteId)!;
      return [{ lat: site.lat, lng: site.lng, radius: site.radius }];
    }
    return [];
  }, [layer, db.sites, sel]);

  const routeLine = sel && db.settings.routeTracking ? sel.pings.map((p) => ({ lat: p.lat, lng: p.lng })) : [];

  return (
    <Screen>
      <AppHeader
        title="Employee location"
        subtitle={`${activeRows.length} on shift · ${rows.filter((r) => r.state === 'stale').length} stale`}
        right={
          selected ? (
            <Pressable onPress={() => setSelected(null)} hitSlop={8}>
              <Text style={{ color: c.primary, fontSize: 12.5, fontWeight: '700' }}>Show all</Text>
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 30 }}>
        <View style={{ marginBottom: space.md }}>
          <Segmented
            options={['people', 'sites']}
            value={layer}
            onChange={setLayer}
            labels={{ people: 'Employees', sites: 'Offices & geofences' }}
          />
        </View>

        {markers.length === 0 ? (
          <Card>
            <EmptyState icon="map-outline" title="Nobody is sharing location" text="Location tracking starts automatically when an employee checks in." />
          </Card>
        ) : (
          <MapPanel
            height={300}
            markers={markers}
            circles={circles}
            route={routeLine}
            selectedId={selected || undefined}
            onSelect={(id) => setSelected(id)}
          />
        )}

        {layer === 'sites' ? (
          <>
            <SectionTitle>Configured locations</SectionTitle>
            {db.sites.map((s) => (
              <Card key={s.id} style={{ marginBottom: space.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: radius.sm,
                      backgroundColor: c.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Ionicons name={s.type === 'Office' ? 'business-outline' : s.type === 'Warehouse' ? 'cube-outline' : 'storefront-outline'} size={17} color={c.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 14, fontWeight: '800' }}>{s.name}</Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                      {s.address}
                    </Text>
                  </View>
                  <Chip label={prettyDistance(s.radius)} tone="info" />
                </View>
              </Card>
            ))}
            <Btn title="Manage geofences" variant="secondary" icon="settings-outline" onPress={() => nav.navigate('Settings')} />
          </>
        ) : (
          <>
            {sel ? (
              <>
                <SectionTitle>Selected employee</SectionTitle>
                <Card>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: space.sm }}>
                    <Avatar uri={sel.emp.photo} name={sel.emp.name} size={46} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontSize: 15.5, fontWeight: '800' }}>{sel.emp.name}</Text>
                      <Text style={{ color: c.sub, fontSize: 12 }}>
                        {sel.emp.empId} · {sel.emp.designation}
                      </Text>
                    </View>
                    <Chip
                      label={sel.state === 'online' ? 'Online' : sel.state === 'stale' ? 'Stale' : 'Offline'}
                      tone={sel.state === 'online' ? 'success' : sel.state === 'stale' ? 'warn' : 'neutral'}
                    />
                  </View>
                  <Row label="Status" value={sel.att.status} icon="ellipse-outline" />
                  <Row label="Checked in" value={hhmm(sel.att.checkIn!.time)} icon="log-in-outline" />
                  <Row label="Checked out" value={sel.att.checkOut ? hhmm(sel.att.checkOut.time) : 'On shift'} icon="log-out-outline" />
                  <Row
                    label="On shift for"
                    value={minutesToHrs(
                      sel.att.checkOut
                        ? sel.att.workedMinutes
                        : Math.round((now.getTime() - new Date(sel.att.checkIn!.time).getTime()) / 60000)
                    )}
                    icon="hourglass-outline"
                  />
                  <Row label="Last update" value={sel.last ? `${relTime(sel.last.at, now)} · ±${sel.last.accuracy} m` : 'No signal'} icon="cellular-outline" tone={sel.state === 'stale' ? c.warn : undefined} />
                  <Row label="Last position" value={sel.last ? `${sel.last.lat.toFixed(5)}, ${sel.last.lng.toFixed(5)}` : '—'} icon="pin-outline" />
                  <Row label="Check-in location" value={sel.att.checkIn!.address} icon="location-outline" multiline />
                  <Row label="Battery" value={sel.last ? `${sel.last.battery}%` : '—'} icon="battery-half-outline" />
                  <Row label="Site visits today" value={String(db.visits.filter((v) => v.employeeId === sel.emp.id && v.arrival.slice(0, 10) === today).length)} icon="storefront-outline" />
                </Card>

                {sel.state === 'stale' ? (
                  <View style={{ marginTop: space.md }}>
                    <Banner
                      tone="warn"
                      icon="alert-circle-outline"
                      title="Stale location"
                      text={`No update for ${sel.ageMin} minutes. The device may have lost connectivity or disabled location.`}
                    />
                  </View>
                ) : null}

                <Btn
                  title="Full location history"
                  icon="navigate-outline"
                  style={{ marginTop: space.md }}
                  onPress={() => nav.navigate('LocationHistory', { employeeId: sel.emp.id })}
                />
              </>
            ) : null}

            <SectionTitle>Checked-in employees</SectionTitle>
            {activeRows.length === 0 ? (
              <Card>
                <Text style={{ color: c.sub, fontSize: 13 }}>No active shifts right now.</Text>
              </Card>
            ) : (
              activeRows.map((r) => (
                <Pressable key={r.emp.id} onPress={() => setSelected(r.emp.id)}>
                  <View
                    style={[
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        backgroundColor: selected === r.emp.id ? c.cardAlt : c.card,
                        borderRadius: radius.lg,
                        borderWidth: 1,
                        borderColor: selected === r.emp.id ? c.primary : c.border,
                        padding: space.md,
                        marginBottom: 10,
                      },
                      shadow(c, 1),
                    ]}>
                    <Avatar uri={r.emp.photo} name={r.emp.name} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontSize: 14, fontWeight: '700' }}>{r.emp.name}</Text>
                      <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>
                        {r.att.workMode} · in {hhmm(r.att.checkIn!.time)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 5 }}>
                      <Chip label={r.att.status} tone={statusTone(r.att.status)} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <View
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 4,
                            backgroundColor: r.state === 'online' ? c.success : r.state === 'stale' ? c.warn : c.faint,
                          }}
                        />
                        <Text style={{ color: c.faint, fontSize: 10.5 }}>
                          {r.last ? `${r.ageMin}m ago` : 'no signal'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              ))
            )}
          </>
        )}

        <Banner
          tone="info"
          icon="lock-closed-outline"
          title="Access is restricted"
          text="Location data is encrypted and visible only to authorised administrators. Tracking never runs outside approved working hours."
        />
      </ScrollView>
    </Screen>
  );
}
