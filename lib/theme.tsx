import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Palette = {
  dark: boolean;
  bg: string;
  bgAlt: string;
  card: string;
  cardAlt: string;
  text: string;
  sub: string;
  faint: string;
  border: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  success: string;
  successSoft: string;
  warn: string;
  warnSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  money: string;
  moneySoft: string;
  shadow: string;
};

export const light: Palette = {
  dark: false,
  bg: '#F2F5FA',
  bgAlt: '#E7ECF5',
  card: '#FFFFFF',
  cardAlt: '#F7F9FD',
  text: '#0B1B33',
  sub: '#5A6B85',
  faint: '#8C9BB2',
  border: '#DDE4EF',
  primary: '#1B54C8',
  primarySoft: '#E4ECFF',
  onPrimary: '#FFFFFF',
  accent: '#0C8FA8',
  success: '#0A7B54',
  successSoft: '#DCF5EA',
  warn: '#B26A00',
  warnSoft: '#FDF0D9',
  danger: '#C42B2B',
  dangerSoft: '#FCE4E4',
  info: '#1B54C8',
  infoSoft: '#E4ECFF',
  money: '#8A5A00',
  moneySoft: '#FBEFD6',
  shadow: '#0B1B33',
};

export const dark: Palette = {
  dark: true,
  bg: '#080F1C',
  bgAlt: '#0D1626',
  card: '#111C30',
  cardAlt: '#16223A',
  text: '#E9EFFA',
  sub: '#93A3BE',
  faint: '#6B7B96',
  border: '#1F2C46',
  primary: '#4D8BFF',
  primarySoft: '#16264A',
  onPrimary: '#04101F',
  accent: '#2FD4E8',
  success: '#34D8A0',
  successSoft: '#0D2E27',
  warn: '#F5B542',
  warnSoft: '#33260F',
  danger: '#FF7070',
  dangerSoft: '#331519',
  info: '#4D8BFF',
  infoSoft: '#16264A',
  money: '#F0B429',
  moneySoft: '#302410',
  shadow: '#000000',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 30 };

type Mode = 'system' | 'light' | 'dark';

const Ctx = createContext<{ c: Palette; mode: Mode; setMode: (m: Mode) => void }>({
  c: dark,
  mode: 'system',
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [mode, setModeState] = useState<Mode>('dark');

  useEffect(() => {
    AsyncStorage.getItem('@fp/theme').then((v) => {
      if (v === 'light' || v === 'dark' || v === 'system') setModeState(v);
    });
  }, []);

  const setMode = (m: Mode) => {
    setModeState(m);
    AsyncStorage.setItem('@fp/theme', m).catch(() => {});
  };

  const c = useMemo(() => {
    const resolved = mode === 'system' ? (scheme === 'light' ? 'light' : 'dark') : mode;
    return resolved === 'light' ? light : dark;
  }, [mode, scheme]);

  return <Ctx.Provider value={{ c, mode, setMode }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx).c;
export const useThemeMode = () => {
  const { mode, setMode } = useContext(Ctx);
  return { mode, setMode };
};

export const shadow = (c: Palette, level: 1 | 2 | 3 = 1) => ({
  shadowColor: c.shadow,
  shadowOpacity: c.dark ? 0.5 : 0.08 * level,
  shadowRadius: level * 6,
  shadowOffset: { width: 0, height: level * 2 },
  elevation: level * 2,
});
