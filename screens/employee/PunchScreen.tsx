import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import {
  AppHeader,
  Banner,
  Btn,
  Card,
  Chip,
  Field,
  KAV,
  PickerField,
  Row,
  Screen,
  SwitchRow,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { getFix, type Fix } from '../../lib/location';
import { hhmm, minutesToHrs, prettyDate, prettyDistance, serverNow } from '../../lib/utils';
import type { WorkMode } from '../../lib/types';

const MODES: WorkMode[] = ['Office', 'Field Work', 'Customer Site', 'Work from Home'];

export default function PunchScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const mode: 'in' | 'out' = route.params?.mode || 'in';
  const { db, me, todayRecord, checkIn, checkOut } = useApp();

  const [fix, setFix] = useState<Fix | null>(null);
  const [loading, setLoading] = useState(true);
  const [workMode, setWorkMode] = useState<WorkMode>('Office');
  const [remarks, setRemarks] = useState('');
  const [reason, setReason] = useState('');
  const [selfie, setSelfie] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(serverNow());

  const rec = todayRecord();
  const site = db.sites.find((s) => s.id === me?.siteId) || db.sites[0];
  const shift = db.shifts.find((s) => s.id === me?.shiftId) || db.shifts[0];

  const locate = useCallback(async () => {
    setLoading(true);
    const f = await getFix({ lat: site.lat, lng: site.lng, name: site.name }, 120);
    setFix(f);
    setLoading(false);
  }, [site.lat, site.lng, site.name]);

  useEffect(() => {
    locate();
    const t = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(t);
  }, [locate]);

  if (!me) return null;

  const distance = fix
    ? Math.round(
        Math.hypot(
          (fix.lat - site.lat) * 111320,
          (fix.lng - site.lng) * 111320 * Math.cos((site.lat * Math.PI) / 180)
        )
      )
    : 0;
  const inside = distance <= site.radius;
  const lowAccuracy = !!fix && fix.accuracy > 40;

  const shootSelfie = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.granted) {
        const r = await ImagePicker.launchCameraAsync({ quality: 0.4, cameraType: ImagePicker.CameraType.front });
        if (!r.canceled && r.assets?.[0]) {
          setSelfie(r.assets[0].uri);
          return;
        }
        return;
      }
    } catch {
      /* fall back to library */
    }
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.4 });
      if (!r.canceled && r.assets?.[0]) setSelfie(r.assets[0].uri);
    } catch {
      setErr('Camera and gallery are unavailable on this device.');
    }
  };

  const submit = () => {
    if (!fix) return;
    setErr(null);
    setBusy(true);
    setTimeout(() => {
      const res =
        mode === 'in'
          ? checkIn({
              workMode,
              remarks,
              lat: fix.lat,
              lng: fix.lng,
              address: fix.address,
              accuracy: fix.accuracy,
              selfie,
              reason: inside ? undefined : reason.trim(),
              offline,
              mock: fix.mock,
            })
          : checkOut({
              remarks,
              lat: fix.lat,
              lng: fix.lng,
              address: fix.address,
              accuracy: fix.accuracy,
              reason: inside ? undefined : reason.trim(),
              offline,
            });
      setBusy(false);
      if (!res.ok) setErr(res.error || 'Could not record attendance.');
      else setDone(true);
    }, 600);
  };

  if (done) {
    const updated = todayRecord();
    return (
      <Screen>
        <AppHeader title={mode === 'in' ? 'Checked in' : 'Checked out'} onBack={() => nav.goBack()} />
        <ScrollView contentContainerStyle={{ padding: space.lg }}>
          <Card>
            <View style={{ alignItems: 'center', paddingVertical: space.lg }}>
              <View
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: 35,
                  backgroundColor: offline ? c.warnSoft : c.successSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: space.lg,
                }}>
                <Ionicons
                  name={offline ? 'cloud-offline' : 'checkmark-circle'}
                  size={36}
                  color={offline ? c.warn : c.success}
                />
              </View>
              <Text style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>
                {offline ? 'Saved offline' : 'Attendance submitted'}
              </Text>
              <Text style={{ color: c.sub, fontSize: 13, marginTop: 6, textAlign: 'center' }}>
                {offline
                  ? 'Marked as Pending Sync. It will upload automatically when the connection returns, keeping the original timestamp.'
                  : 'Recorded using authoritative server time and encrypted before upload.'}
              </Text>
            </View>
            <Row label="Server time" value={hhmm(now)} icon="time-outline" />
            <Row label="Date" value={prettyDate(now)} icon="calendar-outline" />
            <Row label="Location" value={fix?.address} icon="location-outline" multiline />
            <Row
              label="Distance"
              value={`${prettyDistance(distance)} from ${site.name}`}
              icon="navigate-outline"
              tone={inside ? c.success : c.warn}
            />
            <Row label="GPS accuracy" value={`${fix?.accuracy} m`} icon="scan-outline" />
            {mode === 'out' && updated ? (
              <Row label="Total hours" value={minutesToHrs(updated.workedMinutes)} icon="hourglass-outline" />
            ) : null}
          </Card>
          <Btn
            title="Back to dashboard"
            icon="home-outline"
            style={{ marginTop: space.lg }}
            onPress={() => nav.goBack()}
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader
        title={mode === 'in' ? 'Check in' : 'Check out'}
        subtitle={`${shift.name} · ${prettyDate(now)}`}
        onBack={() => nav.goBack()}
      />
      <KAV>
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 44 }} keyboardShouldPersistTaps="handled">
          <Card style={{ marginBottom: space.md }}>
            <View style={{ alignItems: 'center', paddingVertical: space.sm }}>
              <Text style={{ color: c.sub, fontSize: 12 }}>Server time</Text>
              <Text style={{ color: c.text, fontSize: 38, fontWeight: '800', letterSpacing: -1.4, marginTop: 4 }}>
                {hhmm(now)}
              </Text>
              <Chip
                label="Device clock is not used"
                tone="info"
                icon="shield-checkmark-outline"
                style={{ marginTop: 8 }}
              />
            </View>
          </Card>

          {loading ? (
            <Card style={{ marginBottom: space.md }}>
              <View style={{ alignItems: 'center', paddingVertical: space.xl, gap: 12 }}>
                <ActivityIndicator color={c.primary} />
                <Text style={{ color: c.sub, fontSize: 13 }}>Acquiring GPS position…</Text>
              </View>
            </Card>
          ) : fix ? (
            <>
              <View style={{ marginBottom: space.md }}>
                <MapPanel
                  height={210}
                  markers={[
                    { id: 'me', lat: fix.lat, lng: fix.lng, label: 'You', tone: inside ? 'success' : 'warn' },
                    { id: 'site', lat: site.lat, lng: site.lng, label: site.name, tone: 'primary' },
                  ]}
                  circles={[{ lat: site.lat, lng: site.lng, radius: site.radius }]}
                />
              </View>

              <Card style={{ marginBottom: space.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.sm }}>
                  <Text style={{ flex: 1, color: c.text, fontWeight: '800', fontSize: 14.5 }}>
                    Captured location
                  </Text>
                  <Pressable onPress={locate} hitSlop={8} style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                    <Ionicons name="refresh" size={15} color={c.primary} />
                    <Text style={{ color: c.primary, fontSize: 12.5, fontWeight: '700' }}>Refresh</Text>
                  </Pressable>
                </View>
                <Row label="Address" value={fix.address} icon="location-outline" multiline />
                <Row label="Coordinates" value={`${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)}`} icon="pin-outline" />
                <Row
                  label="Accuracy"
                  value={`${fix.accuracy} m`}
                  icon="scan-outline"
                  tone={lowAccuracy ? c.warn : c.success}
                />
                <Row
                  label="Distance"
                  value={`${prettyDistance(distance)} from ${site.name}`}
                  icon="navigate-outline"
                  tone={inside ? c.success : c.warn}
                />
                <Row label="Allowed radius" value={prettyDistance(site.radius)} icon="ellipse-outline" />
                {fix.simulated ? (
                  <Text style={{ color: c.faint, fontSize: 11, marginTop: 8 }}>
                    Device GPS unavailable in this environment — a nearby position was simulated so the
                    workflow stays testable.
                  </Text>
                ) : null}
              </Card>

              {lowAccuracy ? (
                <View style={{ marginBottom: space.md }}>
                  <Banner
                    tone="warn"
                    icon="warning-outline"
                    title="Low GPS accuracy"
                    text={`Your position is accurate to about ${fix.accuracy} m. Move to an open area and refresh for a better fix.`}
                  />
                </View>
              ) : null}

              {!inside ? (
                <View style={{ marginBottom: space.md }}>
                  <Banner
                    tone="danger"
                    icon="alert-circle-outline"
                    title="Outside the allowed radius"
                    text={`You are ${prettyDistance(distance)} away from ${site.name}. A mandatory reason is required and the entry goes to your admin for approval.`}
                  />
                </View>
              ) : null}
            </>
          ) : null}

          <Card style={{ marginBottom: space.md }}>
            {mode === 'in' ? (
              <PickerField
                label="Work type"
                value={workMode}
                options={MODES}
                onChange={setWorkMode}
                icon="briefcase-outline"
                required
              />
            ) : null}

            {!inside ? (
              <Field
                label="Reason for marking outside geofence"
                value={reason}
                onChangeText={setReason}
                placeholder="e.g. Direct customer visit approved by manager"
                icon="alert-circle-outline"
                multiline
                required
              />
            ) : null}

            <Field
              label="Attendance remarks"
              value={remarks}
              onChangeText={setRemarks}
              placeholder="Optional note for your manager"
              icon="chatbox-ellipses-outline"
              multiline
            />

            {mode === 'in' && db.settings.requireSelfie ? (
              <View style={{ marginBottom: space.md }}>
                <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
                  Selfie verification
                </Text>
                <Pressable
                  onPress={shootSelfie}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: c.border,
                    borderRadius: radius.md,
                    padding: space.md,
                    backgroundColor: c.cardAlt,
                  }}>
                  {selfie ? (
                    <Image source={{ uri: selfie }} style={{ width: 46, height: 46, borderRadius: 10 }} />
                  ) : (
                    <View
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 10,
                        backgroundColor: c.bgAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Ionicons name="camera-outline" size={20} color={c.faint} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 13.5, fontWeight: '700' }}>
                      {selfie ? 'Selfie captured' : 'Capture selfie'}
                    </Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>
                      {selfie ? 'Tap to retake' : 'Required by your attendance policy'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={c.faint} />
                </Pressable>
              </View>
            ) : null}

            <SwitchRow
              icon="cloud-offline-outline"
              label="Simulate no internet"
              desc="Stores the punch on device as Pending Sync with its original timestamp."
              value={offline}
              onValueChange={setOffline}
            />
          </Card>

          {err ? (
            <View style={{ marginBottom: space.md }}>
              <Banner tone="danger" icon="close-circle-outline" title="Not recorded" text={err} />
            </View>
          ) : null}

          {rec?.checkIn && mode === 'out' ? (
            <Card style={{ marginBottom: space.md }}>
              <Row label="Checked in at" value={hhmm(rec.checkIn.time)} icon="log-in-outline" />
              <Row
                label="Elapsed"
                value={minutesToHrs(Math.round((now.getTime() - new Date(rec.checkIn.time).getTime()) / 60000))}
                icon="hourglass-outline"
              />
              <Row label="Scheduled end" value={shift.end} icon="time-outline" />
            </Card>
          ) : null}

          <Btn
            title={mode === 'in' ? 'Confirm check-in' : 'Confirm checkout'}
            icon={mode === 'in' ? 'log-in-outline' : 'log-out-outline'}
            variant={mode === 'in' ? 'primary' : 'danger'}
            loading={busy}
            disabled={!fix || (!inside && reason.trim().length < 5)}
            onPress={submit}
          />
          <Text style={{ color: c.faint, fontSize: 11, textAlign: 'center', marginTop: space.md, lineHeight: 16 }}>
            Duplicate punches are blocked. Location, accuracy and device details are encrypted and
            written to the audit log.
          </Text>
        </ScrollView>
      </KAV>
    </Screen>
  );
}
