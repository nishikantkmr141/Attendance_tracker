import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppHeader,
  Banner,
  Btn,
  Card,
  Chip,
  PickerField,
  Screen,
  SectionTitle,
} from '../../components/ui';
import { radius, shadow, space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { exportReport, type ExportFormat } from '../../lib/report';
import { hhmm, minutesToHrs, money, prettyDate, serverNow, ymd } from '../../lib/utils';

type ReportKey =
  | 'Daily attendance'
  | 'Monthly attendance summary'
  | 'Late arrival & absence'
  | 'Working hours & overtime'
  | 'Missing checkout'
  | 'Field work & site visits'
  | 'Employee location history'
  | 'Money collection'
  | 'Pending verification & deposit'
  | 'Correction requests'
  | 'Audit log';

const REPORTS: { key: ReportKey; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
  { key: 'Daily attendance', icon: 'calendar-outline', desc: 'Punch level detail per employee' },
  { key: 'Monthly attendance summary', icon: 'stats-chart-outline', desc: 'Present, absent, leave & hours per employee' },
  { key: 'Late arrival & absence', icon: 'alarm-outline', desc: 'Late minutes and absent days' },
  { key: 'Working hours & overtime', icon: 'hourglass-outline', desc: 'Worked, early exit and overtime' },
  { key: 'Missing checkout', icon: 'help-circle-outline', desc: 'Shifts without a checkout punch' },
  { key: 'Field work & site visits', icon: 'storefront-outline', desc: 'Customer visits with GPS and duration' },
  { key: 'Employee location history', icon: 'navigate-outline', desc: 'Location pings captured during shifts' },
  { key: 'Money collection', icon: 'wallet-outline', desc: 'All collections with method and status' },
  { key: 'Pending verification & deposit', icon: 'shield-outline', desc: 'Amounts awaiting action' },
  { key: 'Correction requests', icon: 'create-outline', desc: 'Requests with decisions and remarks' },
  { key: 'Audit log', icon: 'reader-outline', desc: 'Every important activity recorded' },
];

const RANGES = ['Today', 'Last 7 days', 'Last 30 days', 'All time'] as const;

export default function ReportsScreen() {
  const c = useTheme();
  const { db } = useApp();
  const [report, setReport] = useState<ReportKey>('Daily attendance');
  const [range, setRange] = useState<(typeof RANGES)[number]>('Last 7 days');
  const [empId, setEmpId] = useState('All');
  const [dept, setDept] = useState('All');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<ExportFormat | null>(null);

  const now = serverNow();
  const today = ymd(now);
  const staff = db.employees.filter((e) => e.role === 'employee');
  const depts = Array.from(new Set(staff.map((e) => e.department)));

  const from = useMemo(() => {
    const d = new Date(now);
    if (range === 'Today') return today;
    if (range === 'Last 7 days') d.setDate(d.getDate() - 7);
    else if (range === 'Last 30 days') d.setDate(d.getDate() - 30);
    else d.setFullYear(d.getFullYear() - 5);
    return ymd(d);
  }, [range, now, today]);

  const empOf = (id: string) => db.employees.find((e) => e.id === id);
  const inScope = (employeeId: string) => {
    const e = empOf(employeeId);
    if (!e) return false;
    if (empId !== 'All' && e.id !== empId) return false;
    if (dept !== 'All' && e.department !== dept) return false;
    return true;
  };

  const built = useMemo((): { headers: string[]; rows: (string | number)[][] } => {
    const att = db.attendance.filter((a) => a.date >= from && inScope(a.employeeId));

    switch (report) {
      case 'Daily attendance':
        return {
          headers: ['Date', 'Employee ID', 'Name', 'Department', 'Shift', 'Status', 'Work type', 'Check-in', 'Checkout', 'Hours', 'Late (min)', 'Geofence', 'Source'],
          rows: att.map((a) => {
            const e = empOf(a.employeeId)!;
            return [
              a.date,
              e.empId,
              e.name,
              e.department,
              db.shifts.find((s) => s.id === a.shiftId)?.name || '',
              a.status,
              a.workMode,
              a.checkIn ? hhmm(a.checkIn.time) : '-',
              a.checkOut ? hhmm(a.checkOut.time) : '-',
              minutesToHrs(a.workedMinutes),
              a.lateMinutes,
              a.outsideGeofence ? 'Outside' : 'Inside',
              a.offline ? 'Offline sync' : 'Online',
            ];
          }),
        };
      case 'Monthly attendance summary': {
        const list = staff.filter((e) => (empId === 'All' || e.id === empId) && (dept === 'All' || e.department === dept));
        return {
          headers: ['Employee ID', 'Name', 'Department', 'Present', 'Late', 'Absent', 'Leave', 'WFH', 'Field', 'Total hours', 'Overtime (h)'],
          rows: list.map((e) => {
            const mine = att.filter((a) => a.employeeId === e.id);
            return [
              e.empId,
              e.name,
              e.department,
              mine.filter((a) => ['Present', 'Late', 'Half Day'].includes(a.status)).length,
              mine.filter((a) => a.lateMinutes > 0).length,
              mine.filter((a) => a.status === 'Absent').length,
              mine.filter((a) => a.status.includes('Leave')).length,
              mine.filter((a) => a.status === 'Work from Home').length,
              mine.filter((a) => a.status === 'Field Work').length,
              minutesToHrs(mine.reduce((s, a) => s + a.workedMinutes, 0)),
              Math.round(mine.reduce((s, a) => s + a.overtimeMinutes, 0) / 60),
            ];
          }),
        };
      }
      case 'Late arrival & absence':
        return {
          headers: ['Date', 'Employee ID', 'Name', 'Status', 'Late (min)', 'Check-in', 'Remarks'],
          rows: att
            .filter((a) => a.lateMinutes > 0 || a.status === 'Absent')
            .map((a) => {
              const e = empOf(a.employeeId)!;
              return [a.date, e.empId, e.name, a.status, a.lateMinutes, a.checkIn ? hhmm(a.checkIn.time) : '-', a.remarks || '-'];
            }),
        };
      case 'Working hours & overtime':
        return {
          headers: ['Date', 'Employee ID', 'Name', 'Worked (min)', 'Worked', 'Early exit (min)', 'Overtime (min)', 'Status'],
          rows: att
            .filter((a) => a.workedMinutes > 0)
            .map((a) => {
              const e = empOf(a.employeeId)!;
              return [a.date, e.empId, e.name, a.workedMinutes, minutesToHrs(a.workedMinutes), a.earlyMinutes, a.overtimeMinutes, a.status];
            }),
        };
      case 'Missing checkout':
        return {
          headers: ['Date', 'Employee ID', 'Name', 'Check-in', 'Location', 'Flags'],
          rows: att
            .filter((a) => a.checkIn && !a.checkOut)
            .map((a) => {
              const e = empOf(a.employeeId)!;
              return [a.date, e.empId, e.name, hhmm(a.checkIn!.time), a.checkIn!.address, a.flags.join(' | ') || '-'];
            }),
        };
      case 'Field work & site visits':
        return {
          headers: ['Date', 'Employee', 'Customer / site', 'Purpose', 'Arrival', 'Departure', 'Latitude', 'Longitude', 'Contact', 'Phone'],
          rows: db.visits
            .filter((v) => v.arrival.slice(0, 10) >= from && inScope(v.employeeId))
            .map((v) => {
              const e = empOf(v.employeeId)!;
              return [
                v.arrival.slice(0, 10),
                e.name,
                v.customerName,
                v.purpose,
                hhmm(v.arrival),
                v.departure ? hhmm(v.departure) : '-',
                v.lat.toFixed(5),
                v.lng.toFixed(5),
                v.contactName || '-',
                v.contactPhone || '-',
              ];
            }),
        };
      case 'Employee location history':
        return {
          headers: ['Employee', 'Timestamp', 'Latitude', 'Longitude', 'Accuracy (m)', 'Battery %'],
          rows: db.pings
            .filter((p) => inScope(p.employeeId))
            .sort((a, b) => b.at.localeCompare(a.at))
            .slice(0, 400)
            .map((p) => {
              const e = empOf(p.employeeId)!;
              return [e.name, p.at.replace('T', ' ').slice(0, 19), p.lat.toFixed(5), p.lng.toFixed(5), p.accuracy, p.battery];
            }),
        };
      case 'Money collection':
        return {
          headers: ['Receipt', 'Date', 'Employee', 'Customer', 'Invoice', 'Amount', 'Method', 'Reference', 'Status', 'Location'],
          rows: db.collections
            .filter((x) => x.paidAt.slice(0, 10) >= from && inScope(x.employeeId))
            .map((x) => {
              const e = empOf(x.employeeId)!;
              return [x.receiptNo, x.paidAt.slice(0, 10), e.name, x.customerName, x.invoiceNo, x.amount, x.method, x.txnRef, x.status, x.locationLabel];
            }),
        };
      case 'Pending verification & deposit':
        return {
          headers: ['Receipt', 'Employee', 'Customer', 'Amount', 'Method', 'Status', 'Age (days)'],
          rows: db.collections
            .filter((x) => ['Submitted', 'Pending Deposit'].includes(x.status) && inScope(x.employeeId))
            .map((x) => {
              const e = empOf(x.employeeId)!;
              const age = Math.round((now.getTime() - new Date(x.createdAt).getTime()) / 86400000);
              return [x.receiptNo, e.name, x.customerName, x.amount, x.method, x.status, age];
            }),
        };
      case 'Correction requests':
        return {
          headers: ['Raised', 'Employee', 'Type', 'Record', 'Original', 'Requested', 'Reason', 'Status', 'Admin remarks'],
          rows: db.corrections
            .filter((x) => inScope(x.employeeId))
            .map((x) => {
              const e = empOf(x.employeeId)!;
              return [x.createdAt.slice(0, 10), e.name, x.type, x.targetLabel, x.original, x.requested, x.reason, x.status, x.adminRemarks || '-'];
            }),
        };
      case 'Audit log':
      default:
        return {
          headers: ['Timestamp', 'Actor', 'Role', 'Action', 'Entity', 'Entity ID', 'Details'],
          rows: db.audit.map((a) => [a.at.replace('T', ' ').slice(0, 19), a.actor, a.actorRole, a.action, a.entity, a.entityId, a.details]),
        };
    }
  }, [report, db, from, empId, dept, now, staff]);

  const subtitle = `${range} · ${empId === 'All' ? 'All employees' : empOf(empId)?.name} · ${dept === 'All' ? 'All departments' : dept} · generated ${prettyDate(now)}`;

  const doExport = async (fmt: ExportFormat) => {
    setBusy(fmt);
    try {
      const res = await exportReport(fmt, report, subtitle, built.headers, built.rows);
      setMsg(res);
    } catch {
      setMsg('Export could not be completed on this device.');
    }
    setBusy(null);
  };

  const numericTotal = useMemo(() => {
    if (report === 'Money collection' || report === 'Pending verification & deposit') {
      const idx = built.headers.indexOf('Amount');
      if (idx >= 0) return built.rows.reduce((s, r) => s + Number(r[idx] || 0), 0);
    }
    return null;
  }, [built, report]);

  return (
    <Screen>
      <AppHeader title="Reports" subtitle="Filter, preview and export" />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }}>
        <SectionTitle>Choose a report</SectionTitle>
        <View style={{ gap: 10 }}>
          {REPORTS.map((r) => (
            <Pressable key={r.key} onPress={() => setReport(r.key)}>
              <View
                style={[
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: report === r.key ? c.primarySoft : c.card,
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: report === r.key ? c.primary : c.border,
                    padding: space.md,
                  },
                  shadow(c, 1),
                ]}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: radius.sm,
                    backgroundColor: report === r.key ? c.primary : c.bgAlt,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name={r.icon} size={16} color={report === r.key ? (c.dark ? '#04101F' : '#fff') : c.sub} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 14, fontWeight: '800' }}>{r.key}</Text>
                  <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 2 }}>{r.desc}</Text>
                </View>
                {report === r.key ? <Ionicons name="checkmark-circle" size={19} color={c.primary} /> : null}
              </View>
            </Pressable>
          ))}
        </View>

        <SectionTitle>Filters</SectionTitle>
        <Card>
          <PickerField label="Date range" value={range} options={[...RANGES]} onChange={setRange} icon="calendar-outline" />
          <PickerField
            label="Employee"
            value={empId}
            options={['All', ...staff.map((s) => s.id)]}
            renderLabel={(id) => (id === 'All' ? 'All employees' : `${empOf(id)?.name} · ${empOf(id)?.empId}`)}
            onChange={setEmpId}
            icon="person-outline"
          />
          <PickerField label="Department" value={dept} options={['All', ...depts]} onChange={setDept} icon="business-outline" />
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <Chip label={`${built.rows.length} rows`} tone="info" icon="grid-outline" />
            <Chip label={`from ${from}`} tone="neutral" icon="calendar-outline" />
            {numericTotal !== null ? <Chip label={`Total ${money(numericTotal)}`} tone="success" icon="cash-outline" /> : null}
          </View>
        </Card>

        <SectionTitle>Preview</SectionTitle>
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View>
              <View style={{ flexDirection: 'row', backgroundColor: c.primary }}>
                {built.headers.map((h) => (
                  <View key={h} style={{ width: 130, padding: 10 }}>
                    <Text style={{ color: c.dark ? '#04101F' : '#fff', fontSize: 11, fontWeight: '800' }} numberOfLines={1}>
                      {h}
                    </Text>
                  </View>
                ))}
              </View>
              {built.rows.slice(0, 12).map((row, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: 'row',
                    backgroundColor: i % 2 ? c.cardAlt : c.card,
                    borderBottomWidth: 1,
                    borderBottomColor: c.border,
                  }}>
                  {row.map((cell, j) => (
                    <View key={j} style={{ width: 130, padding: 10 }}>
                      <Text style={{ color: c.text, fontSize: 11 }} numberOfLines={2}>
                        {String(cell)}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
              {built.rows.length === 0 ? (
                <View style={{ padding: space.lg }}>
                  <Text style={{ color: c.sub, fontSize: 12.5 }}>No rows match the selected filters.</Text>
                </View>
              ) : null}
            </View>
          </ScrollView>
        </Card>
        {built.rows.length > 12 ? (
          <Text style={{ color: c.faint, fontSize: 11.5, marginTop: 8 }}>
            Showing 12 of {built.rows.length} rows — export to see everything.
          </Text>
        ) : null}

        <SectionTitle>Export</SectionTitle>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Btn title="Excel" icon="grid-outline" style={{ flex: 1 }} loading={busy === 'Excel'} onPress={() => doExport('Excel')} disabled={!built.rows.length} />
          <Btn title="CSV" icon="document-text-outline" variant="secondary" style={{ flex: 1 }} loading={busy === 'CSV'} onPress={() => doExport('CSV')} disabled={!built.rows.length} />
          <Btn title="PDF" icon="print-outline" variant="secondary" style={{ flex: 1 }} loading={busy === 'PDF'} onPress={() => doExport('PDF')} disabled={!built.rows.length} />
        </View>

        {msg ? (
          <View style={{ marginTop: space.md }}>
            <Banner tone="success" icon="cloud-download-outline" title="Export ready" text={msg} />
          </View>
        ) : null}

        <Text style={{ color: c.faint, fontSize: 11, marginTop: space.lg, lineHeight: 16 }}>
          Exports are generated from the filtered dataset. Every export is recorded in the audit log
          with the administrator's name and timestamp.
        </Text>
      </ScrollView>
    </Screen>
  );
}
