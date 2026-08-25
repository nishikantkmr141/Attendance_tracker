import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ThemeProvider, useTheme } from './lib/theme';
import { AppProvider, useApp } from './lib/store';

import LoginScreen from './screens/auth/LoginScreen';
import ChangePasswordScreen from './screens/auth/ChangePasswordScreen';

import DashboardScreen from './screens/employee/DashboardScreen';
import PunchScreen from './screens/employee/PunchScreen';
import VisitsScreen from './screens/employee/VisitsScreen';
import MoneyScreen from './screens/employee/MoneyScreen';
import AttendanceHistoryScreen from './screens/employee/AttendanceHistoryScreen';
import CorrectionScreen from './screens/employee/CorrectionScreen';
import ProfileScreen from './screens/employee/ProfileScreen';
import SyncScreen from './screens/employee/SyncScreen';
import PrivacyScreen from './screens/employee/PrivacyScreen';
import MoreScreen from './screens/employee/MoreScreen';

import AdminDashboard from './screens/admin/AdminDashboard';
import EmployeesScreen from './screens/admin/EmployeesScreen';
import AttendanceRecordsScreen from './screens/admin/AttendanceRecordsScreen';
import LiveMapScreen from './screens/admin/LiveMapScreen';
import LocationHistoryScreen from './screens/admin/LocationHistoryScreen';
import MoneyVerificationScreen from './screens/admin/MoneyVerificationScreen';
import CorrectionsScreen from './screens/admin/CorrectionsScreen';
import WorkLocationsScreen from './screens/admin/WorkLocationsScreen';
import ReportsScreen from './screens/admin/ReportsScreen';
import AuditLogScreen from './screens/admin/AuditLogScreen';
import SettingsScreen from './screens/admin/SettingsScreen';
import AdminMoreScreen from './screens/admin/AdminMoreScreen';

import NotificationsScreen from './screens/shared/NotificationsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function useTabScreenOptions() {
  const c = useTheme();
  return ({ route }: { route: { name: string } }) => ({
    headerShown: false,
    tabBarActiveTintColor: c.primary,
    tabBarInactiveTintColor: c.faint,
    tabBarStyle: {
      backgroundColor: c.card,
      borderTopColor: c.border,
      borderTopWidth: 1,
      height: Platform.OS === 'ios' ? 84 : 62,
      paddingBottom: Platform.OS === 'ios' ? 26 : 8,
      paddingTop: 8,
    },
    tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700' as const },
    tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => {
      const map: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
        Home: ['home', 'home-outline'],
        Visits: ['map', 'map-outline'],
        Money: ['wallet', 'wallet-outline'],
        More: ['ellipsis-horizontal-circle', 'ellipsis-horizontal-circle-outline'],
        Employees: ['people', 'people-outline'],
        Records: ['documents', 'documents-outline'],
        LiveMap: ['navigate-circle', 'navigate-circle-outline'],
      };
      const pair = map[route.name] || ['ellipse', 'ellipse-outline'];
      return <Ionicons name={focused ? pair[0] : pair[1]} size={22} color={color} />;
    },
  });
}

function EmployeeTabs() {
  const options = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Visits" component={VisitsScreen} options={{ title: 'Locations' }} />
      <Tab.Screen name="Money" component={MoneyScreen} options={{ title: 'Collections' }} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  const options = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen name="Home" component={AdminDashboard} />
      <Tab.Screen name="Employees" component={EmployeesScreen} options={{ title: 'Team' }} />
      <Tab.Screen name="Records" component={AttendanceRecordsScreen} />
      <Tab.Screen name="LiveMap" component={LiveMapScreen} options={{ title: 'Map' }} />
      <Tab.Screen name="More" component={AdminMoreScreen} />
    </Tab.Navigator>
  );
}

function EmployeeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="EmpTabs" component={EmployeeTabs} />
      <Stack.Screen name="Punch" component={PunchScreen} />
      <Stack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} />
      <Stack.Screen name="Correction" component={CorrectionScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Sync" component={SyncScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="ChangePassword">
        {({ navigation }) => <ChangePasswordScreen onBack={() => navigation.goBack()} onDone={() => navigation.goBack()} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

function AdminStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="AdminTabs" component={AdminTabs} />
      <Stack.Screen name="Money" component={MoneyVerificationScreen} />
      <Stack.Screen name="Corrections" component={CorrectionsScreen} />
      <Stack.Screen name="LocationHistory" component={LocationHistoryScreen} />
      <Stack.Screen name="WorkLocations" component={WorkLocationsScreen} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
      <Stack.Screen name="Audit" component={AuditLogScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="ChangePassword">
        {({ navigation }) => <ChangePasswordScreen onBack={() => navigation.goBack()} onDone={() => navigation.goBack()} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

function Root() {
  const c = useTheme();
  const { ready, session, me, logout, touchSession } = useApp();
  const lastTouch = useRef(0);

  // automatic session expiry
  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => {
      if (new Date(session.expiresAt).getTime() <= Date.now()) logout();
    }, 15000);
    return () => clearInterval(t);
  }, [session, logout]);

  const navTheme = {
    ...(c.dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(c.dark ? DarkTheme : DefaultTheme).colors,
      background: c.bg,
      card: c.card,
      text: c.text,
      border: c.border,
      primary: c.primary,
    },
  };

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer
      theme={navTheme}
      onStateChange={() => {
        const now = Date.now();
        if (now - lastTouch.current > 60000) {
          lastTouch.current = now;
          touchSession();
        }
      }}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      {!session || !me ? (
        <LoginScreen />
      ) : me.mustChangePassword ? (
        <ChangePasswordScreen forced />
      ) : me.role === 'admin' ? (
        <AdminStack />
      ) : (
        <EmployeeStack />
      )}
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ ...Ionicons.font });
  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppProvider>
            <Root />
          </AppProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
