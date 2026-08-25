import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import {
  AppHeader,
  Avatar,
  Banner,
  Btn,
  Card,
  Chip,
  EmptyState,
  Field,
  Row,
  Screen,
  Segmented,
  Sheet,
} from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { dateTime, relTime } from '../../lib/utils';
import type { Correction } from '../../lib/types';

export default function CorrectionsScreen() {
  const c = useTheme();
  const { db, decideCorrection } = useApp();
  const [tab, setTab] = useState<'Pending' | 'Approved' | 'Rejected'>('Pending');
  const [detail, setDetail] = useState<Correction | null>(null);
  const [remarks, setRemarks] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const emp = (id: string) => db.employees.find((e) => e.id === id);
  const list = useMemo(
    () => db.corrections.filter((x) => x.status === tab).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.corrections, tab]
  );
  const pendingCount = db.corrections.filter((x) => x.status === 'Pending').length;

  const decide = (approve: boolean) => {
    if (!detail) return;
    if (remarks.trim().length < 5) {
      setErr('Add remarks so the employee understands the decision.');
      return;
    }
    decideCorrection(detail.id, approve, remarks.trim());
    setDetail(null);
    setRemarks('');
    setErr(null);
  };

  return (
    <Screen>
      <AppHeader title="Correction approvals" subtitle={`${pendingCount} awaiting decision`} />
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
        <Segmented options={['Pending', 'Approved', 'Rejected']} value={tab} onChange={setTab} />
      </View>

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListEmptyComponent={
          <EmptyState icon="checkmark-done-outline" title={`No ${tab.toLowerCase()} requests`} text="Correction requests raised by employees appear here." />
        }
        renderItem={({ item }) => {
          const e = emp(item.employeeId);
          return (
            <Pressable
              onPress={() => {
                setDetail(item);
                setRemarks(item.adminRemarks || '');
                setErr(null);
              }}>
              <View
                style={[
                  {
                    backgroundColor: c.card,
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: c.border,
                    padding: space.lg,
                    marginBottom: space.md,
                  },
                  shadow(c, 1),
                ]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar uri={e?.photo} name={e?.name || '?'} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '800' }}>{item.type}</Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>
                      {e?.name} · {e?.empId}
                    </Text>
                  </View>
                  <Chip
                    label={item.status}
                    tone={item.status === 'Approved' ? 'success' : item.status === 'Rejected' ? 'danger' : 'warn'}
                  />
                </View>
                <View
                  style={{
                    backgroundColor: c.bgAlt,
                    borderRadius: radius.md,
                    padding: space.md,
                    marginTop: space.md,
                    gap: 6,
                  }}>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                    <Ionicons name="remove-circle-outline" size={14} color={c.danger} style={{ marginTop: 1 }} />
                    <Text style={{ color: c.sub, fontSize: 12, flex: 1 }}>{item.original}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                    <Ionicons name="add-circle-outline" size={14} color={c.success} style={{ marginTop: 1 }} />
                    <Text style={{ color: c.text, fontSize: 12, flex: 1, fontWeight: '600' }}>{item.requested}</Text>
                  </View>
                </View>
                <Text style={{ color: c.faint, fontSize: 11, marginTop: 10 }}>
                  Raised {relTime(item.createdAt)} · {item.targetLabel}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />

      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail?.type || ''} full>
        {detail ? (
          <>
            <Card>
              <Row label="Employee" value={emp(detail.employeeId)?.name} icon="person-outline" />
              <Row label="Record" value={detail.targetLabel} icon="document-outline" />
              <Row label="Submitted" value={dateTime(detail.createdAt)} icon="calendar-outline" />
              <Row label="Reason" value={detail.reason} icon="help-circle-outline" multiline />
            </Card>

            <View
              style={{
                flexDirection: 'row',
                gap: space.md,
                marginTop: space.md,
              }}>
              <View style={{ flex: 1, backgroundColor: c.dangerSoft, borderRadius: radius.md, padding: space.md }}>
                <Text style={{ color: c.danger, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>ORIGINAL</Text>
                <Text style={{ color: c.text, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>{detail.original}</Text>
              </View>
              <View style={{ flex: 1, backgroundColor: c.successSoft, borderRadius: radius.md, padding: space.md }}>
                <Text style={{ color: c.success, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>REQUESTED</Text>
                <Text style={{ color: c.text, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>{detail.requested}</Text>
              </View>
            </View>

            {detail.doc ? (
              <Image
                source={{ uri: detail.doc }}
                style={{ width: '100%', height: 190, borderRadius: radius.lg, marginTop: space.md }}
                contentFit="cover"
              />
            ) : (
              <Text style={{ color: c.faint, fontSize: 11.5, marginTop: space.md }}>
                No supporting document attached.
              </Text>
            )}

            {detail.status === 'Pending' ? (
              <>
                <View style={{ height: space.lg }} />
                <Field
                  label="Admin remarks"
                  value={remarks}
                  onChangeText={setRemarks}
                  placeholder="Verified with the security register"
                  icon="document-text-outline"
                  multiline
                  required
                  error={err || undefined}
                />
                <View style={{ flexDirection: 'row', gap: space.md }}>
                  <Btn title="Approve" variant="success" icon="checkmark-outline" style={{ flex: 1 }} onPress={() => decide(true)} />
                  <Btn title="Reject" variant="danger" icon="close-outline" style={{ flex: 1 }} onPress={() => decide(false)} />
                </View>
              </>
            ) : (
              <View style={{ marginTop: space.md }}>
                <Banner
                  tone={detail.status === 'Approved' ? 'success' : 'danger'}
                  icon={detail.status === 'Approved' ? 'checkmark-circle-outline' : 'close-circle-outline'}
                  title={`${detail.status} ${detail.decidedAt ? `· ${dateTime(detail.decidedAt)}` : ''}`}
                  text={detail.adminRemarks || 'No remarks recorded.'}
                />
              </View>
            )}

            <Text style={{ color: c.faint, fontSize: 11, marginTop: space.md, lineHeight: 16 }}>
              Approving a request updates the working record while the original values stay available in
              the audit log.
            </Text>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
