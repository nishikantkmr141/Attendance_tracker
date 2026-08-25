import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppHeader, Avatar, Card, Chip, Screen, SectionTitle } from '../../components/ui';
import { radius, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';

type Item = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  desc: string;
  to: string;
  badge?: number;
  tone?: string;
};

export default function MoreScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, logout } = useApp();
  if (!me) return null;

  const unread = db.notifs.filter(
    (n) => n.audience === 'employee' && !n.read && (!n.employeeId || n.employeeId === me.id)
  ).length;
  const pendingSync = db.attendance.filter((a) => a.employeeId === me.id && a.syncState === 'pending').length;
  const pendingCorrections = db.corrections.filter((x) => x.employeeId === me.id && x.status === 'Pending').length;

  const groups: { title: string; items: Item[] }[] = [
    {
      title: 'Records',
      items: [
        { icon: 'calendar-outline', label: 'Attendance history', desc: 'Daily punches, hours, late & overtime', to: 'AttendanceHistory' },
        { icon: 'wallet-outline', label: 'Collection history', desc: 'All money-received entries', to: 'Money' },
        { icon: 'map-outline', label: 'Work locations', desc: 'Site visits with GPS and photos', to: 'Visits' },
      ],
    },
    {
      title: 'Requests & alerts',
      items: [
        {
          icon: 'create-outline',
          label: 'Correction request',
          desc: 'Fix a missed punch, time or entry',
          to: 'Correction',
          badge: pendingCorrections,
        },
        { icon: 'notifications-outline', label: 'Notifications', desc: 'Reminders and approvals', to: 'Notifications', badge: unread },
        {
          icon: 'cloud-offline-outline',
          label: 'Offline sync status',
          desc: 'Queued records captured without internet',
          to: 'Sync',
          badge: pendingSync,
        },
      ],
    },
    {
      title: 'Account',
      items: [
        { icon: 'person-circle-outline', label: 'Profile', desc: 'Employment details and devices', to: 'Profile' },
        { icon: 'key-outline', label: 'Change password', desc: 'Update your sign-in password', to: 'ChangePassword' },
        { icon: 'shield-checkmark-outline', label: 'Privacy & location consent', desc: 'What is shared during working hours', to: 'Privacy' },
      ],
    },
  ];

  return (
    <Screen>
      <AppHeader title="More" subtitle={`${me.name} · ${me.empId}`} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }}>
        <Pressable onPress={() => nav.navigate('Profile')}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Avatar uri={me.photo} name={me.name} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontSize: 16, fontWeight: '800' }}>{me.name}</Text>
                <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 2 }}>
                  {me.designation} · {me.department}
                </Text>
                <Chip label={me.empId} tone="info" style={{ marginTop: 8 }} />
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.faint} />
            </View>
          </Card>
        </Pressable>

        {groups.map((g) => (
          <View key={g.title}>
            <SectionTitle>{g.title}</SectionTitle>
            <Card padded={false}>
              {g.items.map((it, i) => (
                <Pressable
                  key={it.label}
                  onPress={() => nav.navigate(it.to)}
                  style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.lg }}>
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: radius.sm,
                        backgroundColor: c.bgAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Ionicons name={it.icon} size={17} color={c.sub} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '700' }}>{it.label}</Text>
                      <Text style={{ color: c.sub, fontSize: 12, marginTop: 2 }}>{it.desc}</Text>
                    </View>
                    {it.badge ? (
                      <View
                        style={{
                          minWidth: 20,
                          height: 20,
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          backgroundColor: c.danger,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{it.badge}</Text>
                      </View>
                    ) : null}
                    <Ionicons name="chevron-forward" size={17} color={c.faint} />
                  </View>
                  {i < g.items.length - 1 ? <View style={{ height: 1, backgroundColor: c.border, marginLeft: 62 }} /> : null}
                </Pressable>
              ))}
            </Card>
          </View>
        ))}

        <Pressable onPress={() => logout()} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, marginTop: space.lg })}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="log-out-outline" size={19} color={c.danger} />
              <Text style={{ color: c.danger, fontSize: 14.5, fontWeight: '700', flex: 1 }}>Sign out</Text>
            </View>
          </Card>
        </Pressable>

        <Text style={{ color: c.faint, fontSize: 11, textAlign: 'center', marginTop: space.xl }}>
          FieldPulse Attendance · v1.0 · secure REST API v1
        </Text>
      </ScrollView>
    </Screen>
  );
}
