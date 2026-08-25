import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppHeader, Banner, Btn, Card, Chip, Row, Screen, SectionTitle } from '../../components/ui';
import { space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { dateTime, hhmm, prettyDate, relTime } from '../../lib/utils';

export default function SyncScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, syncPending } = useApp();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const mine = db.attendance.filter((a) => a.employeeId === me?.id);
  const pending = mine.filter((a) => a.syncState === 'pending');
  const offlineSynced = mine.filter((a) => a.offline && a.syncState === 'synced');

  const run = () => {
    setBusy(true);
    setTimeout(() => {
      const n = syncPending();
      setBusy(false);
      setMsg(n ? `${n} record(s) uploaded with the original offline timestamp.` : 'Everything is already synchronised.');
    }, 900);
  };

  return (
    <Screen>
      <AppHeader title="Offline sync" subtitle="Queued attendance records" onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }}>
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: space.md }}>
            <View
              style={{
                width: 66,
                height: 66,
                borderRadius: 33,
                backgroundColor: pending.length ? c.warnSoft : c.successSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons
                name={pending.length ? 'cloud-upload-outline' : 'cloud-done-outline'}
                size={30}
                color={pending.length ? c.warn : c.success}
              />
            </View>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: space.md }}>
              {pending.length ? `${pending.length} record pending` : 'All records synchronised'}
            </Text>
            <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 5, textAlign: 'center' }}>
              Offline punches are stored encrypted on this device and uploaded exactly once when the
              connection returns.
            </Text>
          </View>
          <Btn
            title="Sync now"
            icon="sync"
            loading={busy}
            disabled={!pending.length}
            onPress={run}
            style={{ marginTop: space.sm }}
          />
        </Card>

        {msg ? (
          <View style={{ marginTop: space.md }}>
            <Banner tone="success" icon="checkmark-circle-outline" title="Sync complete" text={msg} />
          </View>
        ) : null}

        <SectionTitle>Pending queue</SectionTitle>
        {pending.length === 0 ? (
          <Card>
            <Text style={{ color: c.sub, fontSize: 13 }}>The queue is empty.</Text>
          </Card>
        ) : (
          pending.map((a) => (
            <Card key={a.id} style={{ marginBottom: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, color: c.text, fontSize: 14, fontWeight: '800' }}>
                  {prettyDate(a.date)}
                </Text>
                <Chip label="Pending sync" tone="warn" icon="time-outline" />
              </View>
              <Row label="Original check-in" value={a.checkIn ? hhmm(a.checkIn.time) : '—'} icon="log-in-outline" />
              <Row label="Original checkout" value={a.checkOut ? hhmm(a.checkOut.time) : '—'} icon="log-out-outline" />
              <Row label="Captured at" value={a.checkIn?.address} icon="location-outline" multiline />
              <Row label="Status" value={a.status} icon="ellipse-outline" />
            </Card>
          ))
        )}

        <SectionTitle>Recently synchronised</SectionTitle>
        {offlineSynced.length === 0 ? (
          <Card>
            <Text style={{ color: c.sub, fontSize: 13 }}>No offline records have been uploaded yet.</Text>
          </Card>
        ) : (
          offlineSynced.slice(0, 6).map((a) => (
            <Card key={a.id} style={{ marginBottom: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="cloud-done-outline" size={18} color={c.success} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 13.5, fontWeight: '700' }}>{prettyDate(a.date)}</Text>
                  <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>
                    Original timestamp {a.checkIn ? dateTime(a.checkIn.time) : '—'}
                  </Text>
                </View>
                <Text style={{ color: c.faint, fontSize: 11 }}>{relTime(a.checkIn?.time || a.date)}</Text>
              </View>
            </Card>
          ))
        )}

        <Banner
          tone="info"
          icon="shield-checkmark-outline"
          title="Duplicate protection"
          text="Each offline record carries a unique client reference. If a sync is retried, the server ignores records it has already accepted."
        />
      </ScrollView>
    </Screen>
  );
}
