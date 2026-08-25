import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Banner,
  Btn,
  Card,
  Chip,
  Field,
  Row,
  Screen,
  SectionTitle,
  Segmented,
  Sheet,
  SwitchRow,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, space, useTheme, useThemeMode } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { prettyDate, prettyDistance, uid } from '../../lib/utils';
import type { Shift, Site } from '../../lib/types';

export default function SettingsScreen() {
  const c = useTheme();
  const { mode, setMode } = useThemeMode();
  const { db, saveSite, deleteSite, saveShift, updateSettings, resetDemo } = useApp();
  const [tab, setTab] = useState<'geofences' | 'shifts' | 'rules'>('geofences');
  const [site, setSite] = useState<Site | null>(null);
  const [shift, setShift] = useState<Shift | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const newSite = (): Site => ({
    id: uid('site'),
    name: '',
    address: '',
    lat: 12.9784,
    lng: 77.6408,
    radius: db.settings.defaultRadius,
    type: 'Customer Site',
  });

  const newShift = (): Shift => ({
    id: uid('sh'),
    name: '',
    start: '09:00',
    end: '18:00',
    graceMinutes: 15,
    halfDayHours: 4,
    fullDayHours: 8,
    workingDays: [1, 2, 3, 4, 5, 6],
  });

  const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <Screen>
      <AppHeader title="Settings" subtitle="Shifts, geofences and attendance rules" />
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
        <Segmented
          options={['geofences', 'shifts', 'rules']}
          value={tab}
          onChange={setTab}
          labels={{ geofences: 'Geofences', shifts: 'Shifts', rules: 'Rules' }}
        />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 40 }}>
        {tab === 'geofences' ? (
          <>
            <MapPanel
              height={220}
              markers={db.sites.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.name, tone: 'primary' as const }))}
              circles={db.sites.map((s) => ({ lat: s.lat, lng: s.lng, radius: s.radius }))}
            />
            <SectionTitle right={<Btn title="Add" small icon="add" onPress={() => setSite(newSite())} />}>
              Offices & customer sites
            </SectionTitle>
            {db.sites.map((s) => (
              <Pressable key={s.id} onPress={() => setSite(s)}>
                <Card style={{ marginBottom: space.md }}>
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
                      <Ionicons
                        name={s.type === 'Office' ? 'business-outline' : s.type === 'Warehouse' ? 'cube-outline' : 'storefront-outline'}
                        size={16}
                        color={c.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontSize: 14, fontWeight: '800' }}>{s.name}</Text>
                      <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                        {s.address}
                      </Text>
                    </View>
                    <Chip label={prettyDistance(s.radius)} tone="info" />
                  </View>
                  <Row label="Coordinates" value={`${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`} icon="pin-outline" />
                  <Row label="Type" value={s.type} icon="pricetag-outline" />
                  <Row
                    label="Assigned staff"
                    value={String(db.employees.filter((e) => e.siteId === s.id && e.role === 'employee').length)}
                    icon="people-outline"
                  />
                </Card>
              </Pressable>
            ))}
          </>
        ) : null}

        {tab === 'shifts' ? (
          <>
            <SectionTitle right={<Btn title="Add" small icon="add" onPress={() => setShift(newShift())} />}>
              Shift patterns
            </SectionTitle>
            {db.shifts.map((s) => (
              <Pressable key={s.id} onPress={() => setShift(s)}>
                <Card style={{ marginBottom: space.md }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ flex: 1, color: c.text, fontSize: 14.5, fontWeight: '800' }}>{s.name}</Text>
                    <Chip label={`${s.start} – ${s.end}`} tone="info" icon="time-outline" />
                  </View>
                  <Row label="Grace period" value={`${s.graceMinutes} minutes`} icon="alarm-outline" />
                  <Row label="Half day after" value={`${s.halfDayHours} hours`} icon="pie-chart-outline" />
                  <Row label="Full day" value={`${s.fullDayHours} hours`} icon="checkmark-done-outline" />
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                    {DAYS.map((d, i) => (
                      <View
                        key={i}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: s.workingDays.includes(i) ? c.primary : c.bgAlt,
                        }}>
                        <Text
                          style={{
                            color: s.workingDays.includes(i) ? (c.dark ? '#04101F' : '#fff') : c.faint,
                            fontSize: 11,
                            fontWeight: '800',
                          }}>
                          {d}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <Text style={{ color: c.faint, fontSize: 11, marginTop: 8 }}>
                    {db.employees.filter((e) => e.shiftId === s.id && e.role === 'employee').length} employee(s) assigned
                  </Text>
                </Card>
              </Pressable>
            ))}

            <SectionTitle>Holidays</SectionTitle>
            <Card padded={false}>
              {db.holidays.map((h, i) => (
                <View key={h.date}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.md }}>
                    <Ionicons name="flag-outline" size={16} color={c.warn} />
                    <Text style={{ flex: 1, color: c.text, fontSize: 13.5, fontWeight: '700' }}>{h.name}</Text>
                    <Text style={{ color: c.sub, fontSize: 12 }}>{prettyDate(h.date)}</Text>
                  </View>
                  {i < db.holidays.length - 1 ? <View style={{ height: 1, backgroundColor: c.border }} /> : null}
                </View>
              ))}
            </Card>
          </>
        ) : null}

        {tab === 'rules' ? (
          <>
            <SectionTitle>Attendance rules</SectionTitle>
            <Card>
              <Field
                label="Default geofence radius (metres)"
                value={String(db.settings.defaultRadius)}
                onChangeText={(t) => updateSettings({ defaultRadius: Number(t.replace(/[^0-9]/g, '')) || 0 })}
                keyboardType="numeric"
                icon="scan-outline"
                hint="Recommended between 100 m and 500 m"
              />
              <Field
                label="Location interval (seconds)"
                value={String(db.settings.trackingIntervalSec)}
                onChangeText={(t) => updateSettings({ trackingIntervalSec: Number(t.replace(/[^0-9]/g, '')) || 60 })}
                keyboardType="numeric"
                icon="repeat-outline"
              />
              <Field
                label="Stale location threshold (minutes)"
                value={String(db.settings.staleMinutes)}
                onChangeText={(t) => updateSettings({ staleMinutes: Number(t.replace(/[^0-9]/g, '')) || 15 })}
                keyboardType="numeric"
                icon="cellular-outline"
              />
              <Field
                label="High-value collection alert (₹)"
                value={String(db.settings.highValueThreshold)}
                onChangeText={(t) => updateSettings({ highValueThreshold: Number(t.replace(/[^0-9]/g, '')) || 0 })}
                keyboardType="numeric"
                icon="flame-outline"
              />
              <Field
                label="Session expiry (minutes)"
                value={String(db.settings.sessionTimeoutMin)}
                onChangeText={(t) => updateSettings({ sessionTimeoutMin: Number(t.replace(/[^0-9]/g, '')) || 30 })}
                keyboardType="numeric"
                icon="timer-outline"
              />
              <Field
                label="Account lock after failed attempts"
                value={String(db.settings.maxFailedAttempts)}
                onChangeText={(t) => updateSettings({ maxFailedAttempts: Number(t.replace(/[^0-9]/g, '')) || 3 })}
                keyboardType="numeric"
                icon="lock-closed-outline"
              />
            </Card>

            <SectionTitle>Capture & security</SectionTitle>
            <Card>
              <SwitchRow
                icon="camera-outline"
                label="Require selfie at check-in"
                desc="Employees must capture a selfie before the punch is accepted."
                value={db.settings.requireSelfie}
                onValueChange={(v) => updateSettings({ requireSelfie: v })}
              />
              <SwitchRow
                icon="server-outline"
                label="Use server time only"
                desc="Device clocks are ignored so attendance cannot be back-dated."
                value={db.settings.serverTimeOnly}
                onValueChange={(v) => updateSettings({ serverTimeOnly: v })}
              />
              <SwitchRow
                icon="warning-outline"
                label="Mock-GPS detection"
                desc="Flag suspected mock locations for review instead of rejecting them outright."
                value={db.settings.mockDetection}
                onValueChange={(v) => updateSettings({ mockDetection: v })}
              />
              <SwitchRow
                icon="phone-portrait-outline"
                label="Device binding"
                desc="Restrict attendance to devices registered against the employee."
                value={db.settings.deviceBinding}
                onValueChange={(v) => updateSettings({ deviceBinding: v })}
              />
              <SwitchRow
                icon="git-branch-outline"
                label="Route tracking"
                desc="Record the travelled path between location points during a shift."
                value={db.settings.routeTracking}
                onValueChange={(v) => updateSettings({ routeTracking: v })}
              />
              <SwitchRow
                icon="sync-outline"
                label="Automatic offline sync"
                desc="Upload queued attendance automatically once connectivity returns."
                value={db.settings.autoSync}
                onValueChange={(v) => updateSettings({ autoSync: v })}
              />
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

            <SectionTitle>Data</SectionTitle>
            <Banner
              tone="warn"
              icon="refresh-outline"
              title="Reset demonstration data"
              text="Restores employees, attendance, collections and logs to the original seeded state."
              action={<Btn title="Reset data" small variant="danger" onPress={() => setConfirmReset(true)} />}
            />
          </>
        ) : null}
      </ScrollView>

      {/* site editor */}
      <Sheet visible={!!site} onClose={() => setSite(null)} title={site?.name ? 'Edit location' : 'New location'} full>
        {site ? (
          <>
            <Field label="Name" value={site.name} onChangeText={(t) => setSite({ ...site, name: t })} icon="business-outline" required />
            <Field label="Address" value={site.address} onChangeText={(t) => setSite({ ...site, address: t })} icon="location-outline" multiline required />
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <Field label="Latitude" value={String(site.lat)} onChangeText={(t) => setSite({ ...site, lat: Number(t) || 0 })} keyboardType="decimal-pad" icon="pin-outline" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Longitude" value={String(site.lng)} onChangeText={(t) => setSite({ ...site, lng: Number(t) || 0 })} keyboardType="decimal-pad" icon="pin-outline" />
              </View>
            </View>
            <Field
              label="Allowed attendance radius (metres)"
              value={String(site.radius)}
              onChangeText={(t) => setSite({ ...site, radius: Number(t.replace(/[^0-9]/g, '')) || 0 })}
              keyboardType="numeric"
              icon="scan-outline"
              hint="Typical range 100–500 m"
            />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: space.md }}>
              {(['Office', 'Customer Site', 'Warehouse'] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setSite({ ...site, type: t })}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: site.type === t ? c.primary : c.border,
                    backgroundColor: site.type === t ? c.primarySoft : c.cardAlt,
                    alignItems: 'center',
                  }}>
                  <Text style={{ color: site.type === t ? c.primary : c.sub, fontSize: 11.5, fontWeight: '700' }}>{t}</Text>
                </Pressable>
              ))}
            </View>
            <MapPanel height={160} markers={[{ id: 's', lat: site.lat, lng: site.lng, label: site.name || 'New site', tone: 'primary' }]} circles={[{ lat: site.lat, lng: site.lng, radius: site.radius }]} />
            <Btn
              title="Save location"
              icon="save-outline"
              style={{ marginTop: space.md }}
              onPress={() => {
                saveSite(site);
                setSite(null);
              }}
            />
            {db.sites.some((s) => s.id === site.id) ? (
              <Btn
                title="Delete location"
                variant="danger"
                icon="trash-outline"
                style={{ marginTop: space.md }}
                onPress={() => {
                  deleteSite(site.id);
                  setSite(null);
                }}
              />
            ) : null}
          </>
        ) : null}
      </Sheet>

      {/* shift editor */}
      <Sheet visible={!!shift} onClose={() => setShift(null)} title={shift?.name ? 'Edit shift' : 'New shift'} full>
        {shift ? (
          <>
            <Field label="Shift name" value={shift.name} onChangeText={(t) => setShift({ ...shift, name: t })} icon="time-outline" required />
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <Field label="Start (HH:mm)" value={shift.start} onChangeText={(t) => setShift({ ...shift, start: t })} icon="sunny-outline" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="End (HH:mm)" value={shift.end} onChangeText={(t) => setShift({ ...shift, end: t })} icon="moon-outline" />
              </View>
            </View>
            <Field label="Grace period (minutes)" value={String(shift.graceMinutes)} onChangeText={(t) => setShift({ ...shift, graceMinutes: Number(t.replace(/[^0-9]/g, '')) || 0 })} keyboardType="numeric" icon="alarm-outline" />
            <Field label="Half day after (hours)" value={String(shift.halfDayHours)} onChangeText={(t) => setShift({ ...shift, halfDayHours: Number(t.replace(/[^0-9.]/g, '')) || 0 })} keyboardType="decimal-pad" icon="pie-chart-outline" />
            <Field label="Full day (hours)" value={String(shift.fullDayHours)} onChangeText={(t) => setShift({ ...shift, fullDayHours: Number(t.replace(/[^0-9.]/g, '')) || 0 })} keyboardType="decimal-pad" icon="checkmark-done-outline" />
            <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>Working days</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: space.lg }}>
              {DAYS.map((d, i) => {
                const on = shift.workingDays.includes(i);
                return (
                  <Pressable
                    key={i}
                    onPress={() =>
                      setShift({
                        ...shift,
                        workingDays: on ? shift.workingDays.filter((x) => x !== i) : [...shift.workingDays, i].sort(),
                      })
                    }
                    style={{
                      flex: 1,
                      height: 40,
                      borderRadius: radius.md,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on ? c.primary : c.cardAlt,
                      borderWidth: 1,
                      borderColor: on ? c.primary : c.border,
                    }}>
                    <Text style={{ color: on ? (c.dark ? '#04101F' : '#fff') : c.sub, fontSize: 12, fontWeight: '800' }}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Btn
              title="Save shift"
              icon="save-outline"
              onPress={() => {
                saveShift(shift);
                setShift(null);
              }}
            />
          </>
        ) : null}
      </Sheet>

      <Sheet visible={confirmReset} onClose={() => setConfirmReset(false)} title="Reset demo data">
        <Banner tone="danger" icon="warning-outline" title="This cannot be undone" text="All local changes will be discarded and you will be signed out." />
        <Btn
          title="Reset and sign out"
          variant="danger"
          icon="refresh-outline"
          style={{ marginTop: space.lg }}
          onPress={() => {
            setConfirmReset(false);
            resetDemo();
          }}
        />
        <Btn title="Cancel" variant="secondary" style={{ marginTop: space.md }} onPress={() => setConfirmReset(false)} />
      </Sheet>
    </Screen>
  );
}
