import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Avatar,
  Banner,
  Btn,
  Card,
  Chip,
  EmptyState,
  Field,
  PickerField,
  Row,
  Screen,
  SectionTitle,
  Sheet,
} from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { compactMoney, prettyDate, statusTone, ymd, serverNow } from '../../lib/utils';
import type { Employee } from '../../lib/types';

const DEPTS = ['Field Sales', 'Collections', 'Logistics', 'Accounts', 'Support', 'Operations'];

export default function EmployeesScreen() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { db, saveEmployee, addEmployee, toggleEmployeeActive, unlockEmployee, adminResetPassword } = useApp();

  const [q, setQ] = useState('');
  const [dept, setDept] = useState('All');
  const [detail, setDetail] = useState<Employee | null>(null);
  const [edit, setEdit] = useState<Employee | null>(null);
  const [creating, setCreating] = useState(false);
  const [temp, setTemp] = useState<{ name: string; pass: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({
    empId: '',
    name: '',
    email: '',
    phone: '',
    department: 'Field Sales',
    designation: 'Field Executive',
    shiftId: db.shifts[0].id,
    siteId: db.sites[0].id,
  });

  const today = ymd(serverNow());
  const staff = useMemo(() => db.employees.filter((e) => e.role === 'employee'), [db.employees]);
  const list = staff.filter(
    (e) =>
      (dept === 'All' || e.department === dept) &&
      (q.trim() === '' ||
        e.name.toLowerCase().includes(q.toLowerCase()) ||
        e.empId.toLowerCase().includes(q.toLowerCase()) ||
        e.designation.toLowerCase().includes(q.toLowerCase()))
  );

  const statusOf = (e: Employee) => db.attendance.find((a) => a.employeeId === e.id && a.date === today);

  const create = () => {
    setErr(null);
    if (!form.empId.trim() || !form.name.trim()) {
      setErr('Employee ID and full name are required.');
      return;
    }
    const res = addEmployee({
      empId: form.empId.trim().toUpperCase(),
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      department: form.department,
      designation: form.designation,
      shiftId: form.shiftId,
      siteId: form.siteId,
    });
    if (!res.ok) {
      setErr(res.error || 'Could not create the employee.');
      return;
    }
    setTemp({ name: form.name.trim(), pass: res.tempPassword! });
    setCreating(false);
    setForm({
      empId: '',
      name: '',
      email: '',
      phone: '',
      department: 'Field Sales',
      designation: 'Field Executive',
      shiftId: db.shifts[0].id,
      siteId: db.sites[0].id,
    });
  };

  return (
    <Screen>
      <AppHeader
        title="Employees"
        subtitle={`${staff.length} people · ${staff.filter((e) => e.active).length} active`}
        right={<Btn title="Add" small icon="person-add-outline" onPress={() => setCreating(true)} />}
      />

      <View style={{ paddingHorizontal: space.lg }}>
        <Field label="" value={q} onChangeText={setQ} placeholder="Search name, ID or designation" icon="search-outline" />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: 8, paddingBottom: space.md }}>
        {['All', ...DEPTS].map((d) => (
          <Pressable
            key={d}
            onPress={() => setDept(d)}
            style={{
              paddingHorizontal: 13,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: dept === d ? c.primary : c.card,
              borderWidth: 1,
              borderColor: dept === d ? c.primary : c.border,
            }}>
            <Text style={{ color: dept === d ? (c.dark ? '#04101F' : '#fff') : c.sub, fontSize: 12, fontWeight: '700' }}>
              {d}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: 30 }}
        ListEmptyComponent={<EmptyState icon="people-outline" title="No employees found" text="Try a different search or filter." />}
        renderItem={({ item }) => {
          const att = statusOf(item);
          return (
            <Pressable onPress={() => setDetail(item)}>
              <View
                style={[
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: c.card,
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: c.border,
                    padding: space.md,
                    marginBottom: 10,
                    opacity: item.active ? 1 : 0.6,
                  },
                  shadow(c, 1),
                ]}>
                <Avatar uri={item.photo} name={item.name} size={44} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '800' }} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {item.locked ? <Ionicons name="lock-closed" size={13} color={c.danger} /> : null}
                  </View>
                  <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>
                    {item.empId} · {item.designation}
                  </Text>
                  <Text style={{ color: c.faint, fontSize: 11, marginTop: 2 }} numberOfLines={1}>
                    {item.department}
                  </Text>
                </View>
                <Chip
                  label={att ? att.status : item.active ? 'Not marked' : 'Inactive'}
                  tone={att ? statusTone(att.status) : 'neutral'}
                />
              </View>
            </Pressable>
          );
        }}
      />

      {/* employee detail */}
      <Sheet visible={!!detail} onClose={() => setDetail(null)} title={detail?.name || ''} full>
        {detail ? (
          <>
            <View style={{ alignItems: 'center', paddingVertical: space.md }}>
              <Avatar uri={detail.photo} name={detail.name} size={74} />
              <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: space.md }}>{detail.name}</Text>
              <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 3 }}>
                {detail.empId} · {detail.designation}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Chip label={detail.active ? 'Active' : 'Deactivated'} tone={detail.active ? 'success' : 'danger'} />
                {detail.locked ? <Chip label="Locked" tone="danger" icon="lock-closed-outline" /> : null}
                {detail.mustChangePassword ? <Chip label="Temp password" tone="warn" icon="key-outline" /> : null}
              </View>
            </View>

            <Card>
              <Row label="Email" value={detail.email} icon="mail-outline" />
              <Row label="Mobile" value={detail.phone} icon="call-outline" />
              <Row label="Department" value={detail.department} icon="business-outline" />
              <Row label="Manager" value={detail.manager} icon="person-outline" />
              <Row label="Shift" value={db.shifts.find((s) => s.id === detail.shiftId)?.name} icon="time-outline" />
              <Row label="Assigned site" value={db.sites.find((s) => s.id === detail.siteId)?.name} icon="location-outline" />
              <Row label="Joined" value={prettyDate(detail.joinedOn)} icon="calendar-outline" />
              <Row label="Failed logins" value={String(detail.failedAttempts)} icon="alert-circle-outline" />
            </Card>

            <SectionTitle>Performance snapshot</SectionTitle>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Card style={{ flex: 1 }}>
                <Text style={{ color: c.sub, fontSize: 11 }}>Days present</Text>
                <Text style={{ color: c.success, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
                  {db.attendance.filter((a) => a.employeeId === detail.id && ['Present', 'Late', 'Field Work', 'Work from Home'].includes(a.status)).length}
                </Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Text style={{ color: c.sub, fontSize: 11 }}>Site visits</Text>
                <Text style={{ color: c.accent, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
                  {db.visits.filter((v) => v.employeeId === detail.id).length}
                </Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Text style={{ color: c.sub, fontSize: 11 }}>Collected</Text>
                <Text style={{ color: c.money, fontSize: 18, fontWeight: '800', marginTop: 4 }}>
                  {compactMoney(db.collections.filter((x) => x.employeeId === detail.id).reduce((n, x) => n + x.amount, 0))}
                </Text>
              </Card>
            </View>

            <SectionTitle>Administration</SectionTitle>
            <View style={{ gap: space.md }}>
              <Btn
                title="Edit details"
                variant="secondary"
                icon="create-outline"
                onPress={() => {
                  setEdit(detail);
                  setDetail(null);
                }}
              />
              <Btn
                title="Reset password"
                variant="secondary"
                icon="key-outline"
                onPress={() => {
                  const p = adminResetPassword(detail.id);
                  setTemp({ name: detail.name, pass: p });
                  setDetail(null);
                }}
              />
              {detail.locked ? (
                <Btn
                  title="Unlock account"
                  variant="success"
                  icon="lock-open-outline"
                  onPress={() => {
                    unlockEmployee(detail.id);
                    setDetail({ ...detail, locked: false, failedAttempts: 0 });
                  }}
                />
              ) : null}
              <Btn
                title="View location history"
                variant="secondary"
                icon="navigate-outline"
                onPress={() => {
                  const id = detail.id;
                  setDetail(null);
                  nav.navigate('LocationHistory', { employeeId: id });
                }}
              />
              <Btn
                title={detail.active ? 'Deactivate employee' : 'Activate employee'}
                variant={detail.active ? 'danger' : 'success'}
                icon={detail.active ? 'person-remove-outline' : 'person-add-outline'}
                onPress={() => {
                  toggleEmployeeActive(detail.id);
                  setDetail({ ...detail, active: !detail.active });
                }}
              />
            </View>
          </>
        ) : null}
      </Sheet>

      {/* edit */}
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title="Edit employee" full>
        {edit ? (
          <>
            <Field label="Full name" value={edit.name} onChangeText={(t) => setEdit({ ...edit, name: t })} icon="person-outline" />
            <Field label="Employee ID" value={edit.empId} onChangeText={(t) => setEdit({ ...edit, empId: t })} icon="id-card-outline" />
            <Field label="Email" value={edit.email} onChangeText={(t) => setEdit({ ...edit, email: t })} icon="mail-outline" keyboardType="email-address" autoCapitalize="none" />
            <Field label="Mobile" value={edit.phone} onChangeText={(t) => setEdit({ ...edit, phone: t })} icon="call-outline" keyboardType="phone-pad" />
            <PickerField label="Department" value={edit.department} options={DEPTS} onChange={(d) => setEdit({ ...edit, department: d })} icon="business-outline" />
            <Field label="Designation" value={edit.designation} onChangeText={(t) => setEdit({ ...edit, designation: t })} icon="ribbon-outline" />
            <Field label="Reporting manager" value={edit.manager} onChangeText={(t) => setEdit({ ...edit, manager: t })} icon="people-outline" />
            <PickerField
              label="Shift"
              value={edit.shiftId}
              options={db.shifts.map((s) => s.id)}
              renderLabel={(id) => db.shifts.find((s) => s.id === id)?.name || id}
              onChange={(id) => setEdit({ ...edit, shiftId: id })}
              icon="time-outline"
            />
            <PickerField
              label="Assigned site"
              value={edit.siteId}
              options={db.sites.map((s) => s.id)}
              renderLabel={(id) => db.sites.find((s) => s.id === id)?.name || id}
              onChange={(id) => setEdit({ ...edit, siteId: id })}
              icon="location-outline"
            />
            <Btn
              title="Save changes"
              icon="save-outline"
              onPress={() => {
                saveEmployee(edit);
                setEdit(null);
              }}
            />
          </>
        ) : null}
      </Sheet>

      {/* create */}
      <Sheet visible={creating} onClose={() => setCreating(false)} title="Create employee" full>
        <Field label="Employee ID" value={form.empId} onChangeText={(t) => setForm({ ...form, empId: t })} placeholder="EMP1009" icon="id-card-outline" required autoCapitalize="characters" />
        <Field label="Full name" value={form.name} onChangeText={(t) => setForm({ ...form, name: t })} placeholder="Meera Raghavan" icon="person-outline" required />
        <Field label="Work email" value={form.email} onChangeText={(t) => setForm({ ...form, email: t })} placeholder="meera@aurelia.co" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" />
        <Field label="Mobile" value={form.phone} onChangeText={(t) => setForm({ ...form, phone: t })} placeholder="9845012345" icon="call-outline" keyboardType="phone-pad" />
        <PickerField label="Department" value={form.department} options={DEPTS} onChange={(d) => setForm({ ...form, department: d })} icon="business-outline" />
        <Field label="Designation" value={form.designation} onChangeText={(t) => setForm({ ...form, designation: t })} icon="ribbon-outline" />
        <PickerField
          label="Shift"
          value={form.shiftId}
          options={db.shifts.map((s) => s.id)}
          renderLabel={(id) => db.shifts.find((s) => s.id === id)?.name || id}
          onChange={(id) => setForm({ ...form, shiftId: id })}
          icon="time-outline"
        />
        <PickerField
          label="Assigned site"
          value={form.siteId}
          options={db.sites.map((s) => s.id)}
          renderLabel={(id) => db.sites.find((s) => s.id === id)?.name || id}
          onChange={(id) => setForm({ ...form, siteId: id })}
          icon="location-outline"
        />
        {err ? (
          <View style={{ marginBottom: space.md }}>
            <Banner tone="danger" icon="alert-circle-outline" title="Cannot create" text={err} />
          </View>
        ) : null}
        <Btn title="Create account" icon="person-add-outline" onPress={create} />
        <Text style={{ color: c.faint, fontSize: 11, marginTop: space.md, lineHeight: 16 }}>
          A temporary password is generated automatically. The employee must change it at first
          sign-in.
        </Text>
      </Sheet>

      {/* temp password */}
      <Sheet visible={!!temp} onClose={() => setTemp(null)} title="Temporary password">
        {temp ? (
          <>
            <View style={{ alignItems: 'center', paddingVertical: space.lg }}>
              <View
                style={{
                  width: 66,
                  height: 66,
                  borderRadius: 33,
                  backgroundColor: c.warnSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: space.md,
                }}>
                <Ionicons name="key" size={30} color={c.warn} />
              </View>
              <Text style={{ color: c.sub, fontSize: 13 }}>Share securely with {temp.name}</Text>
              <Text style={{ color: c.text, fontSize: 26, fontWeight: '800', letterSpacing: 1, marginTop: 10 }}>
                {temp.pass}
              </Text>
            </View>
            <Banner
              tone="info"
              icon="information-circle-outline"
              title="First sign-in requires a change"
              text="The employee will be forced to set a private password before using the app."
            />
            <Btn title="Done" style={{ marginTop: space.lg }} onPress={() => setTemp(null)} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
