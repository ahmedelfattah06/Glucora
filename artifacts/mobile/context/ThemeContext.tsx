import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { getItem, setItem } from '@/utils/storage';

export type ThemePreference = 'light' | 'dark' | 'system';
export type EffectiveScheme = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemePreference;
  effectiveScheme: EffectiveScheme;
  setTheme: (t: ThemePreference) => Promise<void>;
  largeText: boolean;
  setLargeText: (v: boolean) => Promise<void>;
  highContrast: boolean;
  setHighContrast: (v: boolean) => Promise<void>;
}

const THEME_KEY = 'glucora_theme';
const LARGE_TEXT_KEY = 'glucora_large_text';
const HIGH_CONTRAST_KEY = 'glucora_high_contrast';

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme() ?? 'light';
  const [theme, setThemeState] = useState<ThemePreference>('system');
  const [largeText, setLargeTextState] = useState(false);
  const [highContrast, setHighContrastState] = useState(false);

  useEffect(() => {
    async function load() {
      const [t, lt, hc] = await Promise.all([
        getItem<ThemePreference>(THEME_KEY),
        getItem<boolean>(LARGE_TEXT_KEY),
        getItem<boolean>(HIGH_CONTRAST_KEY),
      ]);
      if (t) setThemeState(t);
      if (lt != null) setLargeTextState(lt);
      if (hc != null) setHighContrastState(hc);
    }
    load();
  }, []);

  const effectiveScheme: EffectiveScheme =
    theme === 'system' ? systemScheme : theme;

  const setTheme = async (t: ThemePreference) => {
    setThemeState(t);
    await setItem(THEME_KEY, t);
  };

  const setLargeText = async (v: boolean) => {
    setLargeTextState(v);
    await setItem(LARGE_TEXT_KEY, v);
  };

  const setHighContrast = async (v: boolean) => {
    setHighContrastState(v);
    await setItem(HIGH_CONTRAST_KEY, v);
  };

  return (
    <ThemeContext.Provider value={{ theme, effectiveScheme, setTheme, largeText, setLargeText, highContrast, setHighContrast }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
