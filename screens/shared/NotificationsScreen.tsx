import React, { useMemo } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppHeader, Chip, EmptyState, Screen } from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { relTime } from '../../lib/utils';
import type { Notif } from '../../lib/types';

export default function NotificationsScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, markNotifRead, markAllRead } = useApp();
  const audience = me?.role === 'admin' ? 'admin' : 'employee';

  const list = useMemo(
    () =>
      db.notifs
        .filter((n) => n.audience === audience && (audience === 'admin' || !n.employeeId || n.employeeId === me?.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.notifs, audience, me?.id]
  );
  const unread = list.filter((n) => !n.read).length;

  const iconFor = (k: Notif['kind']): keyof typeof Ionicons.glyphMap =>
    k === 'money'
      ? 'cash-outline'
      : k === 'success'
        ? 'checkmark-circle-outline'
        : k === 'warn'
          ? 'alert-circle-outline'
          : k === 'danger'
            ? 'close-circle-outline'
            : 'information-circle-outline';

  const colorFor = (k: Notif['kind']) =>
    k === 'money' ? c.money : k === 'success' ? c.success : k === 'warn' ? c.warn : k === 'danger' ? c.danger : c.primary;

  const bgFor = (k: Notif['kind']) =>
    k === 'money'
      ? c.moneySoft
      : k === 'success'
        ? c.successSoft
        : k === 'warn'
          ? c.warnSoft
          : k === 'danger'
            ? c.dangerSoft
            : c.primarySoft;

  return (
    <Screen>
      <AppHeader
        title="Notifications"
        subtitle={unread ? `${unread} unread` : 'All caught up'}
        onBack={() => nav.goBack()}
        right={
          unread ? (
            <Pressable onPress={() => markAllRead(audience, me?.id)} hitSlop={8}>
              <Text style={{ color: c.primary, fontSize: 12.5, fontWeight: '700' }}>Mark all read</Text>
            </Pressable>
          ) : undefined
        }
      />
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: space.lg, paddingBottom: 30 }}
        ListEmptyComponent={
          <EmptyState icon="notifications-off-outline" title="No notifications" text="You will see reminders and approvals here." />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => markNotifRead(item.id)}>
            <View
              style={[
                {
                  flexDirection: 'row',
                  gap: 12,
                  backgroundColor: item.read ? c.card : c.cardAlt,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: item.read ? c.border : colorFor(item.kind) + '55',
                  padding: space.lg,
                  marginBottom: space.md,
                },
                shadow(c, 1),
              ]}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: bgFor(item.kind),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Ionicons name={iconFor(item.kind)} size={17} color={colorFor(item.kind)} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ flex: 1, color: c.text, fontSize: 14, fontWeight: '800' }}>{item.title}</Text>
                  {!item.read ? <Chip label="New" tone="info" /> : null}
                </View>
                <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{item.body}</Text>
                <Text style={{ color: c.faint, fontSize: 11, marginTop: 6 }}>{relTime(item.createdAt)}</Text>
              </View>
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}
