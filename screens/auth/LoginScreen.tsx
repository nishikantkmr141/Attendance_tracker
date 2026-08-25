import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Banner, Btn, Card, Field, KAV, Screen, Sheet } from '../../components/ui';
import { radius, space, useTheme, useThemeMode } from '../../lib/theme';
import { useApp } from '../../lib/store';

export default function LoginScreen() {
  const c = useTheme();
  const { mode, setMode } = useThemeMode();
  const { login, requestPasswordReset, biometricLogin, db } = useApp();

  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [forgotUser, setForgotUser] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const submit = () => {
    setErr(null);
    if (!user.trim() || !pass) {
      setErr('Enter your Employee ID and password.');
      return;
    }
    setBusy(true);
    setTimeout(() => {
      const res = login(user, pass);
      setBusy(false);
      if (!res.ok) setErr(res.error || 'Sign-in failed.');
    }, 420);
  };

  const quick = (u: string, p: string) => {
    setUser(u);
    setPass(p);
    setErr(null);
  };

  const bio = () => {
    const r = biometricLogin();
    if (!r.ok) setErr(r.error || 'Biometric unlock unavailable.');
  };

  const lockedCount = db.employees.filter((e) => e.locked).length;

  return (
    <Screen edges={['top', 'bottom']}>
      <KAV>
        <ScrollView
          contentContainerStyle={{ padding: space.xl, paddingBottom: 46 }}
          keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Pressable
              onPress={() => setMode(mode === 'dark' ? 'light' : 'dark')}
              style={{
                width: 38,
                height: 38,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: c.border,
                backgroundColor: c.card,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name={c.dark ? 'sunny-outline' : 'moon-outline'} size={18} color={c.text} />
            </Pressable>
          </View>

          <View style={{ alignItems: 'center', marginTop: space.lg, marginBottom: space.xxl }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                backgroundColor: c.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: space.lg,
              }}>
              <Ionicons name="finger-print" size={32} color={c.dark ? '#04101F' : '#fff'} />
            </View>
            <Text style={{ color: c.text, fontSize: 27, fontWeight: '800', letterSpacing: -0.8 }}>
              FieldPulse
            </Text>
            <Text style={{ color: c.sub, fontSize: 13.5, marginTop: 6, textAlign: 'center' }}>
              Employee attendance, field visits & collections
            </Text>
          </View>

          <Card>
            <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginBottom: 4 }}>
              Sign in
            </Text>
            <Text style={{ color: c.sub, fontSize: 12.5, marginBottom: space.lg }}>
              Use your Employee ID or work email with your password.
            </Text>

            <Field
              label="Employee ID / Email"
              value={user}
              onChangeText={setUser}
              placeholder="EMP1001"
              icon="person-outline"
              autoCapitalize="none"
              returnKeyType="next"
            />
            <Field
              label="Password"
              value={pass}
              onChangeText={setPass}
              placeholder="••••••••"
              icon="lock-closed-outline"
              secure
              returnKeyType="go"
              onSubmitEditing={submit}
            />

            {err ? (
              <View style={{ marginBottom: space.md }}>
                <Banner tone="danger" title="Cannot sign in" text={err} icon="alert-circle" />
              </View>
            ) : null}

            <Btn title="Sign in securely" icon="log-in-outline" onPress={submit} loading={busy} />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: space.md,
              }}>
              <Pressable onPress={() => setForgot(true)} hitSlop={8}>
                <Text style={{ color: c.primary, fontSize: 13, fontWeight: '700' }}>
                  Forgot password?
                </Text>
              </Pressable>
              <Pressable
                onPress={bio}
                hitSlop={8}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="finger-print-outline" size={16} color={c.sub} />
                <Text style={{ color: c.sub, fontSize: 13, fontWeight: '700' }}>Biometric</Text>
              </Pressable>
            </View>
          </Card>

          <Text
            style={{
              color: c.faint,
              fontSize: 11.5,
              fontWeight: '800',
              letterSpacing: 1,
              marginTop: space.xxl,
              marginBottom: space.md,
            }}>
            DEMO ACCOUNTS
          </Text>

          <Pressable onPress={() => quick('ADM01', 'admin123')}>
            <Card style={{ marginBottom: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: radius.md,
                    backgroundColor: c.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name="shield-checkmark" size={19} color={c.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontWeight: '800', fontSize: 14.5 }}>
                    Administrator
                  </Text>
                  <Text style={{ color: c.sub, fontSize: 12, marginTop: 2 }}>
                    ADM01 · admin123
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={17} color={c.faint} />
              </View>
            </Card>
          </Pressable>

          <Pressable onPress={() => quick('EMP1001', 'emp123')}>
            <Card style={{ marginBottom: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: radius.md,
                    backgroundColor: c.successSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name="briefcase" size={18} color={c.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontWeight: '800', fontSize: 14.5 }}>
                    Field employee
                  </Text>
                  <Text style={{ color: c.sub, fontSize: 12, marginTop: 2 }}>
                    EMP1001 · emp123
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={17} color={c.faint} />
              </View>
            </Card>
          </Pressable>

          <Pressable onPress={() => quick('EMP1008', 'Temp@123')}>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: radius.md,
                    backgroundColor: c.warnSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Ionicons name="key" size={18} color={c.warn} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontWeight: '800', fontSize: 14.5 }}>
                    New joiner (temporary password)
                  </Text>
                  <Text style={{ color: c.sub, fontSize: 12, marginTop: 2 }}>
                    EMP1008 · Temp@123 · forces password change
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={17} color={c.faint} />
              </View>
            </Card>
          </Pressable>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              justifyContent: 'center',
              marginTop: space.xxl,
            }}>
            <Ionicons name="lock-closed" size={12} color={c.faint} />
            <Text style={{ color: c.faint, fontSize: 11.5 }}>
              Token session · encrypted at rest · HTTPS only
            </Text>
          </View>
          {lockedCount ? (
            <Text style={{ color: c.faint, fontSize: 11, textAlign: 'center', marginTop: 6 }}>
              {lockedCount} account(s) locked after failed attempts \u2014 admin can unlock.
            </Text>
          ) : null}
        </ScrollView>
      </KAV>

      <Sheet
        visible={forgot}
        onClose={() => {
          setForgot(false);
          setForgotMsg(null);
        }}
        title="Reset your password">
        <Text style={{ color: c.sub, fontSize: 13, lineHeight: 19, marginBottom: space.lg }}>
          Enter your Employee ID or registered work email. A reset link is sent to your registered
          address, and your administrator is notified so they can issue a temporary password.
        </Text>
        <Field
          label="Employee ID / Email"
          value={forgotUser}
          onChangeText={setForgotUser}
          placeholder="EMP1003"
          icon="mail-outline"
          autoCapitalize="none"
        />
        {forgotMsg ? (
          <View style={{ marginBottom: space.md }}>
            <Banner
              tone={forgotMsg.startsWith('No account') ? 'danger' : 'success'}
              title={forgotMsg.startsWith('No account') ? 'Not found' : 'Reset requested'}
              text={forgotMsg}
              icon={forgotMsg.startsWith('No account') ? 'alert-circle' : 'checkmark-circle'}
            />
          </View>
        ) : null}
        <Btn
          title="Send reset link"
          icon="paper-plane-outline"
          onPress={() => setForgotMsg(requestPasswordReset(forgotUser).message)}
        />
      </Sheet>

      {Platform.OS === 'web' ? null : <View />}
    </Screen>
  );
}
