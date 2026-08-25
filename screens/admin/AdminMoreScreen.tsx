import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppHeader, Avatar, Card, Chip, Screen, SectionTitle } from '../../components/ui';
import { radius, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { serverNow, ymd } from '../../lib/utils';

type Item = { icon: keyof typeof Ionicons.glyphMap; label: string; desc: string; to: string; badge?: number };

export default function AdminMoreScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, logout } = useApp();
  if (!me) return null;

  const today = ymd(serverNow());
  const unread = db.notifs.filter((n) => n.audience === 'admin' && !n.read).length;
  const pendingCorrections = db.corrections.filter((x) => x.status === 'Pending').length;
  const pendingMoney = db.collections.filter((x) => x.status === 'Submitted').length;

  const groups: { title: string; items: Item[] }[] = [
    {
      title: 'Operations',
      items: [
        { icon: 'wallet-outline', label: 'Money verification', desc: 'Verify collections and deposits', to: 'Money', badge: pendingMoney },
        { icon: 'create-outline', label: 'Correction approvals', desc: 'Approve or reject with remarks', to: 'Corrections', badge: pendingCorrections },
        { icon: 'navigate-outline', label: 'Location history', desc: 'Route and pings during shifts', to: 'LocationHistory' },
        { icon: 'storefront-outline', label: 'Work-location records', desc: 'Customer and site visits', to: 'WorkLocations' },
      ],
    },
    {
      title: 'Insight',
      items: [
        { icon: 'document-text-outline', label: 'Reports', desc: 'Excel, CSV and PDF exports', to: 'Reports' },
        { icon: 'reader-outline', label: 'Audit logs', desc: 'Every important activity', to: 'Audit' },
        { icon: 'notifications-outline', label: 'Notifications', desc: 'Alerts that need attention', to: 'Notifications', badge: unread },
      ],
    },
    {
      title: 'Configuration',
      items: [
        { icon: 'settings-outline', label: 'Shifts, geofences & rules', desc: 'Attendance policy configuration', to: 'Settings' },
        { icon: 'people-outline', label: 'Employee management', desc: 'Accounts, shifts and access', to: 'Employees' },
      ],
    },
  ];

  return (
    <Screen>
      <AppHeader title="Admin console" subtitle={`${me.name} · ${me.designation}`} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar uri={me.photo} name={me.name} size={52} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 16, fontWeight: '800' }}>{me.name}</Text>
              <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 2 }}>{me.email}</Text>
              <Chip label="Administrator" tone="info" icon="shield-checkmark-outline" style={{ marginTop: 8 }} />
            </View>
          </View>
        </Card>

        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: c.sub, fontSize: 11 }}>Employees</Text>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
              {db.employees.filter((e) => e.role === 'employee').length}
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: c.sub, fontSize: 11 }}>Records today</Text>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
              {db.attendance.filter((a) => a.date === today).length}
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: c.sub, fontSize: 11 }}>Audit entries</Text>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: 4 }}>{db.audit.length}</Text>
          </Card>
        </View>

        {groups.map((g) => (
          <View key={g.title}>
            <SectionTitle>{g.title}</SectionTitle>
            <Card padded={false}>
              {g.items.map((it, i) => (
                <Pressable key={it.label} onPress={() => nav.navigate(it.to)} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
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

        <Text style={{ color: c.faint, fontSize: 11, textAlign: 'center', marginTop: space.xl, lineHeight: 16 }}>
          FieldPulse Admin · REST API v1 · HTTPS only{'\n'}All actions are written to the audit log
        </Text>
      </ScrollView>
    </Screen>
  );
}
