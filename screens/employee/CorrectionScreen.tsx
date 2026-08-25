import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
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
  SectionTitle,
} from '../../components/ui';
import { radius, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { dateTime, hhmm, prettyDate, relTime } from '../../lib/utils';
import type { CorrectionType } from '../../lib/types';

const TYPES: CorrectionType[] = [
  'Missed Check-in',
  'Missed Checkout',
  'Incorrect Time',
  'Incorrect Status',
  'Incorrect Work Location',
  'Incorrect Site Visit',
  'Incorrect Money Entry',
];

export default function CorrectionScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { db, me, addCorrection } = useApp();

  const [type, setType] = useState<CorrectionType>(route.params?.type || 'Missed Checkout');
  const [targetId, setTargetId] = useState<string>(route.params?.targetId || '');
  const [requested, setRequested] = useState('');
  const [reason, setReason] = useState('');
  const [doc, setDoc] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const mine = db.corrections.filter((x) => x.employeeId === me?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const targets = useMemo(() => {
    if (type === 'Incorrect Money Entry') {
      return db.collections
        .filter((x) => x.employeeId === me?.id)
        .slice(0, 25)
        .map((x) => ({ id: x.id, label: `${x.receiptNo} · ${x.customerName}`, original: `Amount ₹${x.amount} · ${x.method} · ${x.status}` }));
    }
    if (type === 'Incorrect Site Visit' || type === 'Incorrect Work Location') {
      return db.visits
        .filter((x) => x.employeeId === me?.id)
        .slice(0, 25)
        .map((x) => ({ id: x.id, label: `${x.customerName} · ${prettyDate(x.arrival)}`, original: `${x.address} · arrived ${hhmm(x.arrival)}` }));
    }
    return db.attendance
      .filter((x) => x.employeeId === me?.id)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 30)
      .map((x) => ({
        id: x.id,
        label: `${prettyDate(x.date)} · ${x.status}`,
        original: `Check-in ${x.checkIn ? hhmm(x.checkIn.time) : 'not recorded'} · Checkout ${x.checkOut ? hhmm(x.checkOut.time) : 'not recorded'} · ${x.status}`,
      }));
  }, [type, db, me?.id]);

  const selected = targets.find((t) => t.id === targetId);

  const attach = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.4 });
      if (!r.canceled && r.assets?.[0]) setDoc(r.assets[0].uri);
    } catch {
      setErr('Could not open the file picker on this device.');
    }
  };

  const submit = () => {
    setErr(null);
    if (!selected) {
      setErr('Select the record you want corrected.');
      return;
    }
    if (requested.trim().length < 4) {
      setErr('Describe the correction you are requesting.');
      return;
    }
    if (reason.trim().length < 8) {
      setErr('A clear reason is required (at least 8 characters).');
      return;
    }
    addCorrection({
      type,
      targetId: selected.id,
      targetLabel: selected.label,
      original: selected.original,
      requested: requested.trim(),
      reason: reason.trim(),
      doc,
    });
    setRequested('');
    setReason('');
    setDoc(null);
    setOk(true);
    setTimeout(() => setOk(false), 3200);
  };

  return (
    <Screen>
      <AppHeader title="Attendance correction" subtitle="Request a change with proof" onBack={() => nav.goBack()} />
      <KAV>
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {ok ? (
            <View style={{ marginBottom: space.md }}>
              <Banner
                tone="success"
                icon="checkmark-circle-outline"
                title="Request submitted"
                text="Your administrator will review it and respond with remarks. The original record stays untouched."
              />
            </View>
          ) : null}

          <Card>
            <PickerField
              label="What needs correction?"
              value={type}
              options={TYPES}
              onChange={(t) => {
                setType(t);
                setTargetId('');
              }}
              icon="build-outline"
              required
            />

            <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
              Select the record <Text style={{ color: c.danger }}>*</Text>
            </Text>
            <View style={{ marginBottom: space.md, gap: 8 }}>
              {targets.slice(0, 6).map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => setTargetId(t.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    borderWidth: 1,
                    borderColor: targetId === t.id ? c.primary : c.border,
                    backgroundColor: targetId === t.id ? c.primarySoft : c.cardAlt,
                    borderRadius: radius.md,
                    padding: space.md,
                  }}>
                  <Ionicons
                    name={targetId === t.id ? 'radio-button-on' : 'radio-button-off'}
                    size={17}
                    color={targetId === t.id ? c.primary : c.faint}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>
                      {t.label}
                    </Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                      {t.original}
                    </Text>
                  </View>
                </Pressable>
              ))}
              {!targets.length ? (
                <Text style={{ color: c.faint, fontSize: 12.5 }}>No records available for this type.</Text>
              ) : null}
            </View>

            {selected ? (
              <View
                style={{
                  backgroundColor: c.bgAlt,
                  borderRadius: radius.md,
                  padding: space.md,
                  marginBottom: space.md,
                }}>
                <Text style={{ color: c.faint, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 }}>
                  ORIGINAL INFORMATION
                </Text>
                <Text style={{ color: c.text, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>
                  {selected.original}
                </Text>
              </View>
            ) : null}

            <Field
              label="Requested correction"
              value={requested}
              onChangeText={setRequested}
              placeholder="e.g. Checkout should be 07:15 PM"
              icon="create-outline"
              multiline
              required
            />
            <Field
              label="Reason"
              value={reason}
              onChangeText={setReason}
              placeholder="Explain what happened"
              icon="help-circle-outline"
              multiline
              required
            />

            <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
              Supporting document
            </Text>
            <Pressable
              onPress={attach}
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
                marginBottom: space.md,
              }}>
              {doc ? (
                <Image source={{ uri: doc }} style={{ width: 42, height: 42, borderRadius: 8 }} />
              ) : (
                <Ionicons name="attach-outline" size={20} color={c.faint} />
              )}
              <Text style={{ flex: 1, color: c.text, fontSize: 13.5, fontWeight: '700' }}>
                {doc ? 'Document attached' : 'Attach proof (optional)'}
              </Text>
              <Ionicons name="chevron-forward" size={17} color={c.faint} />
            </Pressable>

            {err ? (
              <View style={{ marginBottom: space.md }}>
                <Banner tone="danger" icon="alert-circle-outline" title="Cannot submit" text={err} />
              </View>
            ) : null}

            <Btn title="Submit correction request" icon="send-outline" onPress={submit} />
          </Card>

          <SectionTitle>My requests</SectionTitle>
          {mine.length === 0 ? (
            <Card>
              <Text style={{ color: c.sub, fontSize: 13 }}>You have not raised any correction requests.</Text>
            </Card>
          ) : (
            mine.map((r) => (
              <Card key={r.id} style={{ marginBottom: space.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ flex: 1, color: c.text, fontSize: 14, fontWeight: '800' }}>{r.type}</Text>
                  <Chip
                    label={r.status}
                    tone={r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warn'}
                  />
                </View>
                <Row label="Record" value={r.targetLabel} icon="document-outline" />
                <Row label="Original" value={r.original} icon="time-outline" multiline />
                <Row label="Requested" value={r.requested} icon="create-outline" multiline />
                <Row label="Reason" value={r.reason} icon="help-circle-outline" multiline />
                <Row label="Submitted" value={`${dateTime(r.createdAt)} · ${relTime(r.createdAt)}`} icon="calendar-outline" />
                {r.adminRemarks ? (
                  <Row
                    label="Admin remarks"
                    value={r.adminRemarks}
                    icon="shield-checkmark-outline"
                    tone={r.status === 'Approved' ? c.success : c.danger}
                    multiline
                  />
                ) : null}
              </Card>
            ))
          )}
        </ScrollView>
      </KAV>
    </Screen>
  );
}
