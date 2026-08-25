import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import {
  AppHeader,
  Avatar,
  Btn,
  Card,
  Chip,
  EmptyState,
  Field,
  Row,
  Screen,
  Sheet,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { dateTime, hhmm, minutesBetween, prettyDate, serverNow, shortDate, ymd } from '../../lib/utils';
import type { Visit } from '../../lib/types';

const RANGES = ['Today', 'Last 7 days', 'All'] as const;

export default function WorkLocationsScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db } = useApp();
  const [range, setRange] = useState<(typeof RANGES)[number]>('Today');
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState<Visit | null>(null);

  const now = serverNow();
  const today = ymd(now);
  const emp = (id: string) => db.employees.find((e) => e.id === id);

  const list = useMemo(() => {
    const week = new Date(now);
    week.setDate(week.getDate() - 7);
    return db.visits
      .filter((v) => {
        const d = v.arrival.slice(0, 10);
        if (range === 'Today' && d !== today) return false;
        if (range === 'Last 7 days' && d < ymd(week)) return false;
        if (q.trim()) {
          const e = emp(v.employeeId);
          const hay = `${v.customerName} ${v.address} ${v.purpose} ${e?.name}`.toLowerCase();
          if (!hay.includes(q.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => b.arrival.localeCompare(a.arrival));
  }, [db.visits, range, q, today, now]);

  return (
    <Screen>
      <AppHeader title="Work-location records" subtitle={`${list.length} site visit(s)`} onBack={() => nav.goBack()} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Field label="" value={q} onChangeText={setQ} placeholder="Search customer, employee or purpose" icon="search-outline" />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: 8, paddingBottom: space.md }}>
        {RANGES.map((r) => (
          <Pressable
            key={r}
            onPress={() => setRange(r)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: range === r ? c.primary : c.card,
              borderWidth: 1,
              borderColor: range === r ? c.primary : c.border,
            }}>
            <Text style={{ color: range === r ? (c.dark ? '#04101F' : '#fff') : c.sub, fontSize: 12, fontWeight: '700' }}>
              {r}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListHeaderComponent={
          list.length ? (
            <View style={{ marginBottom: space.md }}>
              <MapPanel
                height={200}
                markers={list.slice(0, 14).map((v) => ({
                  id: v.id,
                  lat: v.lat,
                  lng: v.lng,
                  label: v.customerName,
                  tone: v.departure ? 'primary' : 'success',
                }))}
                onSelect={(id) => setDetail(list.find((v) => v.id === id) || null)}
              />
            </View>
          ) : null
        }
        ListEmptyComponent={<EmptyState icon="map-outline" title="No site visits" text="No work-location entries match the filters." />}
        renderItem={({ item }) => {
          const e = emp(item.employeeId);
          return (
            <Pressable onPress={() => setDetail(item)}>
              <View
                style={[
                  {
                    backgroundColor: c.card,
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: c.border,
                    padding: space.md,
                    marginBottom: 10,
                  },
                  shadow(c, 1),
                ]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar uri={e?.photo} name={e?.name || '?'} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 14, fontWeight: '800' }} numberOfLines={1}>
                      {item.customerName}
                    </Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                      {e?.name} · {item.purpose}
                    </Text>
                  </View>
                  <Chip
                    label={item.departure ? `${minutesBetween(item.arrival, item.departure)} min` : 'On site'}
                    tone={item.departure ? 'neutral' : 'success'}
                  />
                </View>
                <Text style={{ color: c.faint, fontSize: 11.5, marginTop: 8 }} numberOfLines={1}>
                  {shortDate(item.arrival)} · {hhmm(item.arrival)} → {item.departure ? hhmm(item.departure) : '—'} · {item.address}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />

      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail?.customerName || ''} full>
        {detail ? (
          <>
            <MapPanel height={170} markers={[{ id: 'v', lat: detail.lat, lng: detail.lng, label: detail.customerName, tone: 'primary' }]} />
            <Card style={{ marginTop: space.md }}>
              <Row label="Employee" value={emp(detail.employeeId)?.name} icon="person-outline" />
              <Row label="Purpose" value={detail.purpose} icon="clipboard-outline" />
              <Row label="Address" value={detail.address} icon="location-outline" multiline />
              <Row label="Coordinates" value={`${detail.lat.toFixed(5)}, ${detail.lng.toFixed(5)}`} icon="pin-outline" />
              <Row label="Arrival" value={dateTime(detail.arrival)} icon="log-in-outline" />
              <Row label="Departure" value={detail.departure ? dateTime(detail.departure) : 'Still on site'} icon="log-out-outline" />
              <Row label="Contact" value={`${detail.contactName || '—'} · ${detail.contactPhone || '—'}`} icon="call-outline" />
              <Row label="Work details" value={detail.details || '—'} icon="document-text-outline" multiline />
              <Row label="Remarks" value={detail.remarks || '—'} icon="chatbox-ellipses-outline" multiline />
              <Row label="Logged" value={prettyDate(detail.createdAt)} icon="calendar-outline" />
            </Card>
            {detail.photo ? (
              <Image source={{ uri: detail.photo }} style={{ width: '100%', height: 190, borderRadius: radius.lg, marginTop: space.md }} contentFit="cover" />
            ) : null}
            <Btn
              title="View employee location history"
              variant="secondary"
              icon="navigate-outline"
              style={{ marginTop: space.md }}
              onPress={() => {
                const id = detail.employeeId;
                setDetail(null);
                nav.navigate('LocationHistory', { employeeId: id });
              }}
            />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
