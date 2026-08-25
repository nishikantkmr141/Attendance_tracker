import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppHeader, Banner, Btn, Card, Field, KAV, ProgressBar, Screen } from '../../components/ui';
import { space, useTheme } from '../../lib/theme';
import { useApp } from '../../lib/store';

const rules = (p: string) => [
  { label: 'At least 8 characters', ok: p.length >= 8 },
  { label: 'One capital letter', ok: /[A-Z]/.test(p) },
  { label: 'One number', ok: /[0-9]/.test(p) },
  { label: 'One symbol (recommended)', ok: /[^A-Za-z0-9]/.test(p) },
];

export default function ChangePasswordScreen({
  forced,
  onDone,
  onBack,
}: {
  forced?: boolean;
  onDone?: () => void;
  onBack?: () => void;
}) {
  const c = useTheme();
  const { changePassword, me, logout } = useApp();
  const [oldP, setOldP] = useState('');
  const [n1, setN1] = useState('');
  const [n2, setN2] = useState('');
  const [msg, setMsg] = useState<{ tone: 'danger' | 'success'; text: string } | null>(null);

  const list = useMemo(() => rules(n1), [n1]);
  const strength = (list.filter((r) => r.ok).length / list.length) * 100;

  const submit = () => {
    if (n1 !== n2) {
      setMsg({ tone: 'danger', text: 'The two new passwords do not match.' });
      return;
    }
    const res = changePassword(oldP, n1);
    if (!res.ok) {
      setMsg({ tone: 'danger', text: res.error || 'Could not update password.' });
      return;
    }
    setMsg({ tone: 'success', text: 'Password updated. Keep it private.' });
    setOldP('');
    setN1('');
    setN2('');
    setTimeout(() => onDone?.(), 700);
  };

  return (
    <Screen edges={['top']}>
      <AppHeader
        title="Change password"
        subtitle={forced ? 'Required before you continue' : me?.empId}
        onBack={forced ? undefined : onBack}
        right={
          forced ? (
            <Btn title="Sign out" variant="secondary" small onPress={() => logout()} />
          ) : undefined
        }
      />
      <KAV>
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40 }}>
          {forced ? (
            <View style={{ marginBottom: space.lg }}>
              <Banner
                tone="warn"
                icon="key"
                title="Temporary password in use"
                text="Your administrator issued a temporary password. Choose a new private password to continue."
              />
            </View>
          ) : null}

          <Card>
            <Field
              label="Current password"
              value={oldP}
              onChangeText={setOldP}
              secure
              icon="lock-closed-outline"
              placeholder="Current or temporary password"
            />
            <Field
              label="New password"
              value={n1}
              onChangeText={setN1}
              secure
              icon="shield-outline"
              placeholder="Create a strong password"
            />
            <Field
              label="Confirm new password"
              value={n2}
              onChangeText={setN2}
              secure
              icon="shield-checkmark-outline"
              placeholder="Repeat the new password"
            />

            <View style={{ marginTop: 4, marginBottom: space.md }}>
              <ProgressBar
                pct={strength}
                tone={strength < 50 ? c.danger : strength < 100 ? c.warn : c.success}
              />
              <Text style={{ color: c.sub, fontSize: 11.5, marginTop: 8 }}>
                Password strength: {strength < 50 ? 'Weak' : strength < 100 ? 'Good' : 'Strong'}
              </Text>
            </View>

            {list.map((r) => (
              <View
                key={r.label}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
                <Ionicons
                  name={r.ok ? 'checkmark-circle' : 'ellipse-outline'}
                  size={15}
                  color={r.ok ? c.success : c.faint}
                />
                <Text style={{ color: r.ok ? c.text : c.sub, fontSize: 12.5 }}>{r.label}</Text>
              </View>
            ))}

            {msg ? (
              <View style={{ marginTop: space.md }}>
                <Banner
                  tone={msg.tone}
                  title={msg.tone === 'danger' ? 'Not updated' : 'Updated'}
                  text={msg.text}
                  icon={msg.tone === 'danger' ? 'alert-circle' : 'checkmark-circle'}
                />
              </View>
            ) : null}

            <Btn
              title="Update password"
              icon="save-outline"
              onPress={submit}
              style={{ marginTop: space.lg }}
              disabled={!oldP || !n1 || !n2}
            />
          </Card>

          <Text style={{ color: c.faint, fontSize: 11.5, marginTop: space.lg, lineHeight: 17 }}>
            Passwords are stored using one-way encryption. Changing your password signs out other
            devices on the next request and is recorded in the audit log.
          </Text>
        </ScrollView>
      </KAV>
    </Screen>
  );
}
