import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppHeader, Card, Chip, EmptyState, Field, Screen } from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { dateTime, relTime } from '../../lib/utils';

const GROUPS: Record<string, { icon: keyof typeof Ionicons.glyphMap; tone: 'success' | 'warn' | 'danger' | 'info' }> = {
  CHECK: { icon: 'log-in-outline', tone: 'success' },
  COLLECTION: { icon: 'cash-outline', tone: 'info' },
  CORRECTION: { icon: 'create-outline', tone: 'warn' },
  EMPLOYEE: { icon: 'person-outline', tone: 'info' },
  PASSWORD: { icon: 'key-outline', tone: 'warn' },
  LOGIN: { icon: 'log-in-outline', tone: 'info' },
  LOGOUT: { icon: 'log-out-outline', tone: 'info' },
  LOCK: { icon: 'lock-closed-outline', tone: 'danger' },
  UNLOCK: { icon: 'lock-open-outline', tone: 'success' },
  OFFLINE: { icon: 'cloud-offline-outline', tone: 'warn' },
  SITE: { icon: 'location-outline', tone: 'info' },
  SHIFT: { icon: 'time-outline', tone: 'info' },
  SETTINGS: { icon: 'settings-outline', tone: 'info' },
  VISIT: { icon: 'storefront-outline', tone: 'info' },
  ATTENDANCE: { icon: 'calendar-outline', tone: 'warn' },
};

const styleFor = (action: string) => {
  const key = Object.keys(GROUPS).find((k) => action.includes(k));
  return key ? GROUPS[key] : { icon: 'ellipse-outline' as const, tone: 'info' as const };
};

export default function AuditLogScreen() {
  const c = useTheme();
  const { db } = useApp();
  const [q, setQ] = useState('');
  const [actor, setActor] = useState('All');

  const actors = useMemo(() => Array.from(new Set(db.audit.map((a) => a.actor))), [db.audit]);
  const list = useMemo(
    () =>
      db.audit
        .filter((a) => (actor === 'All' || a.actor === actor) && (q.trim() === '' || `${a.action} ${a.details} ${a.entity} ${a.entityId} ${a.actor}`.toLowerCase().includes(q.toLowerCase())))
        .sort((a, b) => b.at.localeCompare(a.at)),
    [db.audit, q, actor]
  );

  return (
    <Screen>
      <AppHeader title="Audit log" subtitle={`${db.audit.length} recorded activities`} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Field label="" value={q} onChangeText={setQ} placeholder="Search action, entity or details" icon="search-outline" />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: 8, paddingBottom: space.md }}>
        {['All', ...actors].map((a) => (
          <Pressable
            key={a}
            onPress={() => setActor(a)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: actor === a ? c.primary : c.card,
              borderWidth: 1,
              borderColor: actor === a ? c.primary : c.border,
            }}>
            <Text style={{ color: actor === a ? (c.dark ? '#04101F' : '#fff') : c.sub, fontSize: 12, fontWeight: '700' }}>
              {a}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListEmptyComponent={<EmptyState icon="reader-outline" title="No audit entries" text="Activities appear here as they happen." />}
        ListHeaderComponent={
          <Card style={{ marginBottom: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="shield-checkmark-outline" size={18} color={c.success} />
              <Text style={{ color: c.sub, fontSize: 12, flex: 1, lineHeight: 17 }}>
                Immutable log. Original values are preserved after every correction, and entries cannot
                be edited or deleted from the app.
              </Text>
            </View>
          </Card>
        }
        renderItem={({ item }) => {
          const st = styleFor(item.action);
          return (
            <View
              style={[
                {
                  flexDirection: 'row',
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
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: c.bgAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Ionicons name={st.icon} size={16} color={c.sub} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ color: c.text, fontSize: 13, fontWeight: '800', flex: 1 }} numberOfLines={1}>
                    {item.action.replace(/_/g, ' ')}
                  </Text>
                  <Chip label={item.entity} tone={st.tone} />
                </View>
                <Text style={{ color: c.sub, fontSize: 12, marginTop: 4, lineHeight: 17 }}>{item.details}</Text>
                <Text style={{ color: c.faint, fontSize: 11, marginTop: 6 }}>
                  {item.actor} · {dateTime(item.at)} · {relTime(item.at)} · #{item.entityId}
                </Text>
              </View>
            </View>
          );
        }}
      />
    </Screen>
  );
}
