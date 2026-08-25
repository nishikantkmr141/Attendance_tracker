import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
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
  Sheet,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { collectionTone, compactMoney, dateTime, money, serverNow, shortDate, ymd } from '../../lib/utils';
import type { Collection } from '../../lib/types';

const FILTERS = ['Submitted', 'Verified', 'Pending Deposit', 'Deposited', 'Rejected', 'Draft', 'All'];

export default function MoneyVerificationScreen() {
  const c = useTheme();
  const { db, setCollectionStatus } = useApp();
  const [filter, setFilter] = useState('Submitted');
  const [detail, setDetail] = useState<Collection | null>(null);
  const [rejecting, setRejecting] = useState<Collection | null>(null);
  const [reason, setReason] = useState('');

  const today = ymd(serverNow());
  const emp = (id: string) => db.employees.find((e) => e.id === id);

  const sorted = useMemo(
    () => db.collections.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.collections]
  );
  const list = filter === 'All' ? sorted : sorted.filter((x) => x.status === filter);

  const collectedToday = sorted.filter((x) => x.paidAt.slice(0, 10) === today).reduce((n, x) => n + x.amount, 0);
  const pendingVerify = sorted.filter((x) => x.status === 'Submitted').reduce((n, x) => n + x.amount, 0);
  const pendingDeposit = sorted.filter((x) => x.status === 'Pending Deposit').reduce((n, x) => n + x.amount, 0);

  const highValue = (x: Collection) => x.amount >= db.settings.highValueThreshold;

  return (
    <Screen>
      <AppHeader title="Money verification" subtitle={`${db.collections.length} entries`} />

      <View style={{ paddingHorizontal: space.lg, flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>Collected today</Text>
          <Text style={{ color: c.success, fontSize: 17, fontWeight: '800', marginTop: 4 }}>
            {compactMoney(collectedToday)}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>To verify</Text>
          <Text style={{ color: c.warn, fontSize: 17, fontWeight: '800', marginTop: 4 }}>
            {compactMoney(pendingVerify)}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>To deposit</Text>
          <Text style={{ color: c.money, fontSize: 17, fontWeight: '800', marginTop: 4 }}>
            {compactMoney(pendingDeposit)}
          </Text>
        </Card>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: 8, paddingBottom: space.md }}>
        {FILTERS.map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: filter === f ? c.primary : c.card,
              borderWidth: 1,
              borderColor: filter === f ? c.primary : c.border,
            }}>
            <Text style={{ color: filter === f ? (c.dark ? '#04101F' : '#fff') : c.sub, fontSize: 12, fontWeight: '700' }}>
              {f}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListEmptyComponent={<EmptyState icon="wallet-outline" title="Nothing here" text="No collections match this filter." />}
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
                    borderColor: highValue(item) && item.status === 'Submitted' ? c.warn + '66' : c.border,
                    padding: space.lg,
                    marginBottom: space.md,
                  },
                  shadow(c, 1),
                ]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar uri={e?.photo} name={e?.name || '?'} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 }}>
                      {money(item.amount)}
                    </Text>
                    <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                      {e?.name} · {item.customerName}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Chip label={item.status} tone={collectionTone(item.status)} />
                    {highValue(item) ? <Chip label="High value" tone="warn" icon="flame-outline" /> : null}
                  </View>
                </View>
                <View style={{ height: 1, backgroundColor: c.border, marginVertical: space.md }} />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
                  <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                    <Ionicons name="receipt-outline" size={13} color={c.faint} />
                    <Text style={{ color: c.faint, fontSize: 11.5 }}>{item.receiptNo}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                    <Ionicons name="card-outline" size={13} color={c.faint} />
                    <Text style={{ color: c.faint, fontSize: 11.5 }}>{item.method}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                    <Ionicons name="calendar-outline" size={13} color={c.faint} />
                    <Text style={{ color: c.faint, fontSize: 11.5 }}>{shortDate(item.paidAt)}</Text>
                  </View>
                </View>
                {item.status === 'Submitted' ? (
                  <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
                    <Btn
                      title="Verify"
                      small
                      variant="success"
                      icon="checkmark-outline"
                      style={{ flex: 1 }}
                      onPress={() => setCollectionStatus(item.id, 'Verified')}
                    />
                    <Btn
                      title="Reject"
                      small
                      variant="secondary"
                      icon="close-outline"
                      style={{ flex: 1 }}
                      onPress={() => {
                        setRejecting(item);
                        setReason('');
                      }}
                    />
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />

      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail?.receiptNo || ''} full>
        {detail ? (
          <>
            <View style={{ alignItems: 'center', paddingVertical: space.md }}>
              <Text style={{ color: c.text, fontSize: 32, fontWeight: '800', letterSpacing: -1 }}>
                {money(detail.amount)}
              </Text>
              <Chip label={detail.status} tone={collectionTone(detail.status)} style={{ marginTop: 8 }} />
            </View>

            <MapPanel
              height={150}
              markers={[{ id: 'p', lat: detail.lat, lng: detail.lng, label: detail.customerName, tone: 'warn' }]}
            />

            <Card style={{ marginTop: space.md }}>
              <Row label="Employee" value={emp(detail.employeeId)?.name} icon="person-outline" />
              <Row label="Customer" value={detail.customerName} icon="business-outline" />
              <Row label="Mobile" value={detail.customerPhone || '—'} icon="call-outline" />
              <Row label="Invoice" value={detail.invoiceNo} icon="document-outline" />
              <Row label="Method" value={detail.method} icon="card-outline" />
              <Row label="Reference" value={detail.txnRef} icon="swap-horizontal-outline" />
              <Row label="Paid at" value={dateTime(detail.paidAt)} icon="time-outline" />
              <Row label="Location" value={detail.locationLabel} icon="location-outline" multiline />
              <Row label="Remarks" value={detail.remarks || '—'} icon="chatbox-ellipses-outline" multiline />
              {detail.verifiedBy ? <Row label="Verified by" value={`${detail.verifiedBy} · ${detail.verifiedAt ? dateTime(detail.verifiedAt) : ''}`} icon="shield-checkmark-outline" multiline /> : null}
              {detail.depositRef ? <Row label="Deposit ref" value={detail.depositRef} icon="briefcase-outline" /> : null}
              {detail.rejectReason ? <Row label="Rejected" value={detail.rejectReason} icon="close-circle-outline" tone={c.danger} multiline /> : null}
            </Card>

            {detail.proof ? (
              <Image
                source={{ uri: detail.proof }}
                style={{ width: '100%', height: 210, borderRadius: radius.lg, marginTop: space.md }}
                contentFit="cover"
              />
            ) : (
              <View style={{ marginTop: space.md }}>
                <Banner tone="warn" icon="image-outline" title="No proof attached" text="Ask the employee to upload the receipt image before verifying." />
              </View>
            )}

            <View style={{ gap: space.md, marginTop: space.md }}>
              {detail.status === 'Submitted' ? (
                <>
                  <Btn
                    title="Verify entry"
                    variant="success"
                    icon="checkmark-done-outline"
                    onPress={() => {
                      setCollectionStatus(detail.id, 'Verified');
                      setDetail(null);
                    }}
                  />
                  <Btn
                    title="Reject entry"
                    variant="danger"
                    icon="close-circle-outline"
                    onPress={() => {
                      setRejecting(detail);
                      setDetail(null);
                      setReason('');
                    }}
                  />
                </>
              ) : null}
              {detail.status === 'Verified' && detail.method === 'Cash' ? (
                <Btn
                  title="Move to pending deposit"
                  icon="briefcase-outline"
                  onPress={() => {
                    setCollectionStatus(detail.id, 'Pending Deposit');
                    setDetail(null);
                  }}
                />
              ) : null}
              {detail.status === 'Pending Deposit' ? (
                <Btn
                  title="Mark as deposited"
                  variant="success"
                  icon="checkmark-done-outline"
                  onPress={() => {
                    setCollectionStatus(detail.id, 'Deposited');
                    setDetail(null);
                  }}
                />
              ) : null}
            </View>
          </>
        ) : null}
      </Sheet>

      <Sheet visible={!!rejecting} onClose={() => setRejecting(null)} title="Reject collection">
        {rejecting ? (
          <>
            <Banner
              tone="warn"
              icon="alert-circle-outline"
              title={`${rejecting.receiptNo} · ${money(rejecting.amount)}`}
              text="The employee is notified with your remarks and can raise a correction request."
            />
            <View style={{ height: space.lg }} />
            <Field
              label="Reason for rejection"
              value={reason}
              onChangeText={setReason}
              placeholder="Receipt image unreadable — please re-upload"
              icon="document-text-outline"
              multiline
              required
            />
            <Btn
              title="Reject entry"
              variant="danger"
              icon="close-circle-outline"
              disabled={reason.trim().length < 5}
              onPress={() => {
                setCollectionStatus(rejecting.id, 'Rejected', reason.trim());
                setRejecting(null);
              }}
            />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
