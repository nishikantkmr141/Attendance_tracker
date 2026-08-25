import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import {
  AppHeader,
  Banner,
  Btn,
  Card,
  Chip,
  EmptyState,
  Field,
  PickerField,
  Row,
  Screen,
  Sheet,
} from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { getFix } from '../../lib/location';
import {
  collectionTone,
  compactMoney,
  dateTime,
  money,
  serverNow,
  shortDate,
  ymd,
} from '../../lib/utils';
import type { Collection, PaymentMethod } from '../../lib/types';

const METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other'];
const FILTERS = ['All', 'Draft', 'Submitted', 'Verified', 'Pending Deposit', 'Deposited', 'Rejected'];

export default function MoneyScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, addCollection, submitCollection, setCollectionStatus } = useApp();

  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Collection | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);

  const [form, setForm] = useState({
    amount: '',
    customerName: '',
    customerPhone: '',
    invoiceNo: '',
    method: 'Cash' as PaymentMethod,
    txnRef: '',
    locationLabel: '',
    remarks: '',
  });
  const [proof, setProof] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number; address: string } | null>(null);

  const site = db.sites.find((s) => s.id === me?.siteId) || db.sites[0];

  const grab = useCallback(async () => {
    const f = await getFix({ lat: site.lat, lng: site.lng, name: site.name }, 2000);
    setCoords({ lat: f.lat, lng: f.lng, address: f.address });
    setForm((s) => (s.locationLabel ? s : { ...s, locationLabel: f.address }));
  }, [site]);

  useEffect(() => {
    if (open) grab();
  }, [open, grab]);

  const mine = useMemo(
    () =>
      db.collections
        .filter((x) => x.employeeId === me?.id)
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
    [db.collections, me?.id]
  );

  const today = ymd(serverNow());
  const todayTotal = mine.filter((x) => x.paidAt.slice(0, 10) === today).reduce((s, x) => s + x.amount, 0);
  const pendingVerify = mine.filter((x) => x.status === 'Submitted').reduce((s, x) => s + x.amount, 0);
  const pendingDeposit = mine.filter((x) => x.status === 'Pending Deposit').reduce((s, x) => s + x.amount, 0);

  const list = filter === 'All' ? mine : mine.filter((x) => x.status === filter);

  const pickProof = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.granted) {
        const r = await ImagePicker.launchCameraAsync({ quality: 0.4 });
        if (!r.canceled && r.assets?.[0]) {
          setProof(r.assets[0].uri);
          return;
        }
        return;
      }
    } catch {
      /* fallback */
    }
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.4 });
      if (!r.canceled && r.assets?.[0]) setProof(r.assets[0].uri);
    } catch {
      setErr('Camera and gallery are unavailable here.');
    }
  };

  const reset = () => {
    setForm({
      amount: '',
      customerName: '',
      customerPhone: '',
      invoiceNo: '',
      method: 'Cash',
      txnRef: '',
      locationLabel: '',
      remarks: '',
    });
    setProof(null);
  };

  const save = (status: 'Draft' | 'Submitted') => {
    setErr(null);
    const amt = Number(form.amount.replace(/[^0-9.]/g, ''));
    if (!amt || amt <= 0) {
      setErr('Enter a valid amount received.');
      return;
    }
    if (!form.customerName.trim()) {
      setErr('Customer or party name is required.');
      return;
    }
    if (!form.invoiceNo.trim()) {
      setErr('Invoice or bill number is required.');
      return;
    }
    if (form.method !== 'Cash' && !form.txnRef.trim()) {
      setErr(`Transaction or cheque number is required for ${form.method}.`);
      return;
    }
    if (status === 'Submitted' && !proof) {
      setErr('Attach a receipt or payment proof before submitting.');
      return;
    }
    setSaving(true);
    setTimeout(() => {
      const res = addCollection(
        {
          amount: amt,
          customerName: form.customerName.trim(),
          customerPhone: form.customerPhone.trim(),
          invoiceNo: form.invoiceNo.trim(),
          paidAt: serverNow().toISOString(),
          method: form.method,
          txnRef: form.txnRef.trim() || '—',
          lat: coords?.lat ?? site.lat,
          lng: coords?.lng ?? site.lng,
          locationLabel: form.locationLabel.trim() || coords?.address || site.name,
          remarks: form.remarks.trim(),
          proof,
        },
        status
      );
      setSaving(false);
      if (!res.ok) {
        setErr(res.error || 'Could not save the entry.');
        return;
      }
      setReceipt(res.receiptNo || null);
      reset();
      setOpen(false);
    }, 550);
  };

  const renderItem = ({ item }: { item: Collection }) => (
    <Pressable onPress={() => setDetail(item)}>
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
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 19, fontWeight: '800', letterSpacing: -0.5 }}>
              {money(item.amount)}
            </Text>
            <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 3 }} numberOfLines={1}>
              {item.customerName}
            </Text>
          </View>
          <Chip label={item.status} tone={collectionTone(item.status)} />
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
          {item.proof ? (
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
              <Ionicons name="image-outline" size={13} color={c.success} />
              <Text style={{ color: c.success, fontSize: 11.5 }}>Proof</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );

  return (
    <Screen>
      <AppHeader
        title="Money received"
        subtitle="Collections from customers"
        right={<Btn title="New" small icon="add" onPress={() => setOpen(true)} />}
      />

      <View style={{ paddingHorizontal: space.lg, flexDirection: 'row', gap: space.md, marginBottom: space.md }}>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>Today</Text>
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginTop: 4 }}>
            {compactMoney(todayTotal)}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.sub, fontSize: 11 }}>Awaiting check</Text>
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
            <Text
              style={{
                color: filter === f ? (c.dark ? '#04101F' : '#fff') : c.sub,
                fontSize: 12,
                fontWeight: '700',
              }}>
              {f}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListEmptyComponent={
          <EmptyState
            icon="cash-outline"
            title="No collection entries"
            text="Record money received from customers with the payment method, proof image and location."
            action={<Btn title="Add entry" icon="add" onPress={() => setOpen(true)} />}
          />
        }
      />

      {/* create */}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Money received entry" full>
        <Field
          label="Amount received"
          value={form.amount}
          onChangeText={(t) => setForm({ ...form, amount: t })}
          placeholder="12500"
          icon="cash-outline"
          keyboardType="decimal-pad"
          required
          hint={form.amount ? money(Number(form.amount.replace(/[^0-9.]/g, '')) || 0) : undefined}
        />
        <Field
          label="Customer / party name"
          value={form.customerName}
          onChangeText={(t) => setForm({ ...form, customerName: t })}
          placeholder="Sunrise Traders"
          icon="business-outline"
          required
        />
        <Field
          label="Customer mobile number"
          value={form.customerPhone}
          onChangeText={(t) => setForm({ ...form, customerPhone: t })}
          placeholder="9845012345"
          icon="call-outline"
          keyboardType="phone-pad"
        />
        <Field
          label="Invoice / bill number"
          value={form.invoiceNo}
          onChangeText={(t) => setForm({ ...form, invoiceNo: t })}
          placeholder="INV-3120"
          icon="document-outline"
          required
        />
        <PickerField
          label="Payment method"
          value={form.method}
          options={METHODS}
          onChange={(m) => setForm({ ...form, method: m })}
          icon="card-outline"
          required
        />
        {form.method !== 'Cash' ? (
          <Field
            label={form.method === 'Cheque' ? 'Cheque number' : 'Transaction reference'}
            value={form.txnRef}
            onChangeText={(t) => setForm({ ...form, txnRef: t })}
            placeholder={form.method === 'Cheque' ? 'CHQ456123' : 'TXN987654321'}
            icon="swap-horizontal-outline"
            required
          />
        ) : null}
        <Field
          label="Collection location"
          value={form.locationLabel}
          onChangeText={(t) => setForm({ ...form, locationLabel: t })}
          placeholder="Captured automatically from GPS"
          icon="location-outline"
          multiline
        />
        <Field
          label="Remarks"
          value={form.remarks}
          onChangeText={(t) => setForm({ ...form, remarks: t })}
          placeholder="Part payment against overdue invoice"
          icon="chatbox-ellipses-outline"
          multiline
        />

        <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
          Receipt / payment proof
        </Text>
        <Pressable
          onPress={pickProof}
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
          {proof ? (
            <Image source={{ uri: proof }} style={{ width: 46, height: 46, borderRadius: 10 }} />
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
          <Text style={{ flex: 1, color: c.text, fontSize: 13.5, fontWeight: '700' }}>
            {proof ? 'Proof attached — tap to replace' : 'Capture receipt image'}
          </Text>
          <Ionicons name="chevron-forward" size={17} color={c.faint} />
        </Pressable>

        {coords ? (
          <Text style={{ color: c.faint, fontSize: 11.5, marginBottom: space.md }}>
            GPS: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </Text>
        ) : null}

        {err ? (
          <View style={{ marginBottom: space.md }}>
            <Banner tone="danger" icon="alert-circle-outline" title="Check the entry" text={err} />
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Btn
            title="Save draft"
            variant="secondary"
            icon="save-outline"
            style={{ flex: 1 }}
            onPress={() => save('Draft')}
          />
          <Btn
            title="Submit"
            icon="send-outline"
            style={{ flex: 1 }}
            loading={saving}
            onPress={() => save('Submitted')}
          />
        </View>
        <Text style={{ color: c.faint, fontSize: 11, marginTop: space.md, lineHeight: 16 }}>
          A unique receipt number is generated on save. Verified entries cannot be edited — send a
          correction request to your administrator instead.
        </Text>
      </Sheet>

      {/* receipt confirmation */}
      <Sheet visible={!!receipt} onClose={() => setReceipt(null)} title="Entry saved">
        <View style={{ alignItems: 'center', paddingVertical: space.lg }}>
          <View
            style={{
              width: 68,
              height: 68,
              borderRadius: 34,
              backgroundColor: c.moneySoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: space.lg,
            }}>
            <Ionicons name="receipt" size={32} color={c.money} />
          </View>
          <Text style={{ color: c.text, fontSize: 20, fontWeight: '800' }}>{receipt}</Text>
          <Text style={{ color: c.sub, fontSize: 13, marginTop: 6, textAlign: 'center' }}>
            Receipt number generated. Your administrator will verify the entry and update the deposit
            status.
          </Text>
        </View>
        <Btn title="Done" onPress={() => setReceipt(null)} />
      </Sheet>

      {/* detail */}
      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail?.receiptNo || 'Collection'} full>
        {detail ? (
          <>
            <View style={{ alignItems: 'center', paddingVertical: space.md }}>
              <Text style={{ color: c.text, fontSize: 32, fontWeight: '800', letterSpacing: -1 }}>
                {money(detail.amount)}
              </Text>
              <Chip label={detail.status} tone={collectionTone(detail.status)} style={{ marginTop: 8 }} />
            </View>
            <Card>
              <Row label="Receipt no." value={detail.receiptNo} icon="receipt-outline" />
              <Row label="Customer" value={detail.customerName} icon="business-outline" />
              <Row label="Mobile" value={detail.customerPhone || '—'} icon="call-outline" />
              <Row label="Invoice no." value={detail.invoiceNo} icon="document-outline" />
              <Row label="Payment method" value={detail.method} icon="card-outline" />
              <Row label="Reference" value={detail.txnRef} icon="swap-horizontal-outline" />
              <Row label="Paid at" value={dateTime(detail.paidAt)} icon="time-outline" />
              <Row label="Location" value={detail.locationLabel} icon="location-outline" multiline />
              <Row label="Coordinates" value={`${detail.lat.toFixed(5)}, ${detail.lng.toFixed(5)}`} icon="pin-outline" />
              <Row label="Remarks" value={detail.remarks || '—'} icon="chatbox-ellipses-outline" multiline />
              {detail.verifiedBy ? <Row label="Verified by" value={detail.verifiedBy} icon="shield-checkmark-outline" /> : null}
              {detail.depositRef ? <Row label="Deposit ref" value={detail.depositRef} icon="briefcase-outline" /> : null}
              {detail.rejectReason ? (
                <Row label="Rejection" value={detail.rejectReason} icon="close-circle-outline" tone={c.danger} multiline />
              ) : null}
            </Card>

            {detail.proof ? (
              <Image
                source={{ uri: detail.proof }}
                style={{ width: '100%', height: 200, borderRadius: radius.lg, marginTop: space.md }}
                contentFit="cover"
              />
            ) : null}

            {detail.status === 'Draft' ? (
              <Btn
                title="Submit for verification"
                icon="send-outline"
                style={{ marginTop: space.md }}
                onPress={() => {
                  submitCollection(detail.id);
                  setDetail(null);
                }}
              />
            ) : null}

            {detail.status === 'Pending Deposit' ? (
              <Btn
                title="Mark as deposited"
                icon="briefcase-outline"
                variant="success"
                style={{ marginTop: space.md }}
                onPress={() => {
                  setCollectionStatus(detail.id, 'Deposited');
                  setDetail(null);
                }}
              />
            ) : null}

            {['Verified', 'Deposited'].includes(detail.status) ? (
              <View style={{ marginTop: space.md }}>
                <Banner
                  tone="info"
                  icon="lock-closed-outline"
                  title="Locked after verification"
                  text="Verified entries cannot be edited or deleted. Send a correction request for changes."
                  action={
                    <Btn
                      title="Request correction"
                      small
                      variant="secondary"
                      onPress={() => {
                        setDetail(null);
                        nav.navigate('Correction', { type: 'Incorrect Money Entry', targetId: detail.id });
                      }}
                    />
                  }
                />
              </View>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
