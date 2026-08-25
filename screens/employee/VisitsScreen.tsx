import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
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
  Row,
  Screen,
  Segmented,
  Sheet,
} from '../../components/ui';
import { MapPanel } from '../../components/MapPanel';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { getFix, type Fix } from '../../lib/location';
import { dateTime, hhmm, minutesBetween, prettyDate, shortDate, ymd, serverNow } from '../../lib/utils';
import type { Visit } from '../../lib/types';

export default function VisitsScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, me, todayRecord, addVisit, closeVisit } = useApp();
  const [tab, setTab] = useState<'today' | 'all'>('today');
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Visit | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [form, setForm] = useState({
    customerName: '',
    address: '',
    purpose: '',
    details: '',
    contactName: '',
    contactPhone: '',
    remarks: '',
  });
  const [fix, setFix] = useState<Fix | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const rec = todayRecord();
  const shiftActive = !!rec?.checkIn && !rec?.checkOut;
  const site = db.sites.find((s) => s.id === me?.siteId) || db.sites[0];

  const grab = useCallback(async () => {
    const f = await getFix({ lat: site.lat, lng: site.lng, name: site.name }, 2500);
    setFix(f);
  }, [site]);

  useEffect(() => {
    if (open) grab();
  }, [open, grab]);

  const mine = useMemo(
    () =>
      db.visits
        .filter((v) => v.employeeId === me?.id)
        .sort((a, b) => b.arrival.localeCompare(a.arrival)),
    [db.visits, me?.id]
  );
  const today = ymd(serverNow());
  const list = tab === 'today' ? mine.filter((v) => v.arrival.slice(0, 10) === today) : mine;

  const pickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.granted) {
        const r = await ImagePicker.launchCameraAsync({ quality: 0.4 });
        if (!r.canceled && r.assets?.[0]) {
          setPhoto(r.assets[0].uri);
          return;
        }
        return;
      }
    } catch {
      /* fallback */
    }
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.4 });
      if (!r.canceled && r.assets?.[0]) setPhoto(r.assets[0].uri);
    } catch {
      setErr('Camera and gallery are unavailable here.');
    }
  };

  const save = () => {
    setErr(null);
    if (!form.customerName.trim() || !form.address.trim() || !form.purpose.trim()) {
      setErr('Customer name, address and purpose of visit are required.');
      return;
    }
    if (!fix) {
      setErr('Waiting for GPS coordinates. Tap refresh and try again.');
      return;
    }
    setSaving(true);
    setTimeout(() => {
      const res = addVisit({
        customerName: form.customerName.trim(),
        address: form.address.trim(),
        lat: fix.lat,
        lng: fix.lng,
        arrival: serverNow().toISOString(),
        departure: null,
        purpose: form.purpose.trim(),
        details: form.details.trim(),
        contactName: form.contactName.trim(),
        contactPhone: form.contactPhone.trim(),
        remarks: form.remarks.trim(),
        photo,
      });
      setSaving(false);
      if (!res.ok) {
        setErr(res.error || 'Could not save.');
        return;
      }
      setForm({ customerName: '', address: '', purpose: '', details: '', contactName: '', contactPhone: '', remarks: '' });
      setPhoto(null);
      setOpen(false);
    }, 500);
  };

  const renderItem = ({ item }: { item: Visit }) => {
    const openVisit = !item.departure;
    return (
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: radius.md,
                backgroundColor: openVisit ? c.successSoft : c.infoSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="storefront-outline" size={18} color={openVisit ? c.success : c.info} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '800' }} numberOfLines={1}>
                {item.customerName}
              </Text>
              <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                {item.purpose}
              </Text>
            </View>
            <Chip
              label={openVisit ? 'In progress' : `${minutesBetween(item.arrival, item.departure!)} min`}
              tone={openVisit ? 'success' : 'neutral'}
            />
          </View>
          <Text style={{ color: c.sub, fontSize: 12, marginTop: 10, lineHeight: 17 }} numberOfLines={2}>
            {item.address}
          </Text>
          <View style={{ flexDirection: 'row', gap: space.lg, marginTop: 10 }}>
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
              <Ionicons name="log-in-outline" size={13} color={c.faint} />
              <Text style={{ color: c.faint, fontSize: 11.5 }}>{hhmm(item.arrival)}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
              <Ionicons name="log-out-outline" size={13} color={c.faint} />
              <Text style={{ color: c.faint, fontSize: 11.5 }}>
                {item.departure ? hhmm(item.departure) : '—'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
              <Ionicons name="calendar-outline" size={13} color={c.faint} />
              <Text style={{ color: c.faint, fontSize: 11.5 }}>{shortDate(item.arrival)}</Text>
            </View>
          </View>
          {openVisit ? (
            <Btn
              title="Record departure"
              small
              variant="secondary"
              icon="exit-outline"
              style={{ marginTop: space.md }}
              onPress={() => closeVisit(item.id)}
            />
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <Screen>
      <AppHeader
        title="Work locations"
        subtitle="Site visits logged during your shift"
        right={
          <Btn
            title="Add"
            small
            icon="add"
            onPress={() => setOpen(true)}
            disabled={!shiftActive}
          />
        }
      />
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
        <Segmented
          options={['today', 'all']}
          value={tab}
          onChange={setTab}
          labels={{ today: 'Today', all: 'All visits' }}
        />
      </View>

      {!shiftActive ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
          <Banner
            tone="info"
            icon="information-circle-outline"
            title="Check in to add work locations"
            text="Work locations can only be recorded while your shift is active."
            action={<Btn title="Go to check-in" small onPress={() => nav.navigate('Punch', { mode: 'in' })} />}
          />
        </View>
      ) : null}

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={c.sub}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 600);
            }}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="map-outline"
            title={tab === 'today' ? 'No visits logged today' : 'No work locations yet'}
            text="Add a customer or site visit with its address, GPS position and purpose so your admin can see it on the map."
            action={shiftActive ? <Btn title="Add work location" icon="add" onPress={() => setOpen(true)} /> : undefined}
          />
        }
      />

      {/* add sheet */}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Add work location" full>
        {fix ? (
          <View style={{ marginBottom: space.md }}>
            <MapPanel
              height={150}
              markers={[{ id: 'here', lat: fix.lat, lng: fix.lng, label: 'Current position', tone: 'success' }]}
            />
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                marginTop: space.sm,
              }}>
              <Ionicons name="pin-outline" size={14} color={c.sub} />
              <Text style={{ color: c.sub, fontSize: 11.5, flex: 1 }}>
                {fix.lat.toFixed(5)}, {fix.lng.toFixed(5)} · ±{fix.accuracy} m
              </Text>
              <Pressable onPress={grab} hitSlop={8}>
                <Text style={{ color: c.primary, fontSize: 12, fontWeight: '700' }}>Refresh GPS</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={{ marginBottom: space.md }}>
            <Banner tone="info" icon="navigate-outline" title="Acquiring GPS position…" />
          </View>
        )}

        <Field
          label="Customer / site name"
          value={form.customerName}
          onChangeText={(t) => setForm({ ...form, customerName: t })}
          placeholder="Sunrise Traders"
          icon="storefront-outline"
          required
        />
        <Field
          label="Complete address"
          value={form.address}
          onChangeText={(t) => setForm({ ...form, address: t })}
          placeholder="Shop 12, 80 Feet Road, Koramangala"
          icon="location-outline"
          multiline
          required
        />
        <Field
          label="Purpose of visit"
          value={form.purpose}
          onChangeText={(t) => setForm({ ...form, purpose: t })}
          placeholder="Payment collection / product demo"
          icon="clipboard-outline"
          required
        />
        <Field
          label="Work details"
          value={form.details}
          onChangeText={(t) => setForm({ ...form, details: t })}
          placeholder="What was done during this visit"
          icon="document-text-outline"
          multiline
        />
        <Field
          label="Contact person"
          value={form.contactName}
          onChangeText={(t) => setForm({ ...form, contactName: t })}
          placeholder="Suresh Babu"
          icon="person-outline"
        />
        <Field
          label="Contact number"
          value={form.contactPhone}
          onChangeText={(t) => setForm({ ...form, contactPhone: t })}
          placeholder="9845012345"
          icon="call-outline"
          keyboardType="phone-pad"
        />
        <Field
          label="Remarks"
          value={form.remarks}
          onChangeText={(t) => setForm({ ...form, remarks: t })}
          placeholder="Follow-up needed, next visit date…"
          icon="chatbox-ellipses-outline"
          multiline
        />

        <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
          Supporting photo or document
        </Text>
        <Pressable
          onPress={pickPhoto}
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
          {photo ? (
            <Image source={{ uri: photo }} style={{ width: 46, height: 46, borderRadius: 10 }} />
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
              <Ionicons name="image-outline" size={20} color={c.faint} />
            </View>
          )}
          <Text style={{ flex: 1, color: c.text, fontSize: 13.5, fontWeight: '700' }}>
            {photo ? 'Attachment added — tap to replace' : 'Attach photo or document'}
          </Text>
          <Ionicons name="chevron-forward" size={17} color={c.faint} />
        </Pressable>

        {err ? (
          <View style={{ marginBottom: space.md }}>
            <Banner tone="danger" icon="alert-circle-outline" title="Check the form" text={err} />
          </View>
        ) : null}

        <Btn title="Save work location" icon="save-outline" onPress={save} loading={saving} />
        <Text style={{ color: c.faint, fontSize: 11, marginTop: space.md, lineHeight: 16 }}>
          The entry is linked to today's attendance record and is visible to your administrator on the
          map with arrival and departure times.
        </Text>
      </Sheet>

      {/* detail sheet */}
      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail?.customerName || 'Visit'} full>
        {detail ? (
          <>
            <View style={{ marginBottom: space.md }}>
              <MapPanel
                height={170}
                markers={[{ id: 'v', lat: detail.lat, lng: detail.lng, label: detail.customerName, tone: 'primary' }]}
              />
            </View>
            <Card>
              <Row label="Purpose" value={detail.purpose} icon="clipboard-outline" />
              <Row label="Address" value={detail.address} icon="location-outline" multiline />
              <Row label="Coordinates" value={`${detail.lat.toFixed(5)}, ${detail.lng.toFixed(5)}`} icon="pin-outline" />
              <Row label="Arrival" value={dateTime(detail.arrival)} icon="log-in-outline" />
              <Row label="Departure" value={detail.departure ? dateTime(detail.departure) : 'In progress'} icon="log-out-outline" />
              <Row
                label="Duration"
                value={detail.departure ? `${minutesBetween(detail.arrival, detail.departure)} min` : '—'}
                icon="hourglass-outline"
              />
              <Row label="Contact" value={`${detail.contactName || '—'} · ${detail.contactPhone || '—'}`} icon="call-outline" />
              <Row label="Work details" value={detail.details || '—'} icon="document-text-outline" multiline />
              <Row label="Remarks" value={detail.remarks || '—'} icon="chatbox-ellipses-outline" multiline />
              <Row label="Logged on" value={prettyDate(detail.createdAt)} icon="calendar-outline" />
            </Card>
            {detail.photo ? (
              <Image
                source={{ uri: detail.photo }}
                style={{ width: '100%', height: 190, borderRadius: radius.lg, marginTop: space.md }}
                contentFit="cover"
              />
            ) : null}
            <Btn
              title="Request a correction"
              variant="secondary"
              icon="create-outline"
              style={{ marginTop: space.md }}
              onPress={() => {
                setDetail(null);
                nav.navigate('Correction', { type: 'Incorrect Site Visit', targetId: detail.id });
              }}
            />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
