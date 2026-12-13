import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { OkuboxdColors } from '@/constants/okuboxd-theme';
import { loadThemeMode, saveThemeMode } from '@/services/storage';

export type ThemeMode = 'light' | 'dark';

interface ThemeModeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue>({
  mode: 'light',
  isDark: false,
  setMode: () => undefined,
  toggleMode: () => undefined,
});

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    let active = true;
    void loadThemeMode().then((saved) => {
      if (active) setModeState(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep web page root background & text color synced with active theme
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const palette = OkuboxdColors[mode];
    document.documentElement.style.backgroundColor = palette.background;
    document.body.style.backgroundColor = palette.background;
    document.body.style.color = palette.text;
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void saveThemeMode(next);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      void saveThemeMode(next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeModeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      setMode,
      toggleMode,
    }),
    [mode, setMode, toggleMode]
  );

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode(): ThemeModeContextValue {
  return useContext(ThemeModeContext);
}
