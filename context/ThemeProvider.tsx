'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  applyThemeToDocument,
  DARK_SCHEME_QUERY,
  prefersDarkColorScheme,
  readStoredThemePreference,
  resolveTheme,
  storeThemePreference,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from '@/lib/theme';

export type Theme = ThemePreference;

export interface ThemeProviderState {
  /** The user's explicit choice (`light`, `dark`, or `system`). */
  theme: ThemePreference;
  /** Alias for `theme` matching PR #501's API. */
  preference: ThemePreference;
  /** `theme` after the OS preference has been resolved. */
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  setTheme: (theme: ThemePreference) => void;
  setPreference: (preference: ThemePreference) => void;
  /** Flip between light and dark, leaving "match system" behind. */
  toggleTheme: () => void;
}

const ThemeProviderContext = createContext<ThemeProviderState | null>(null);

function useThemeState(
  active: boolean,
  defaultTheme: ThemePreference = 'system',
  storageKey = THEME_STORAGE_KEY
): ThemeProviderState {
  const [preference, setPreference] = useState<ThemePreference>(defaultTheme);
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!active) return;
    setPreference(readStoredThemePreference(storageKey));
    setSystemPrefersDark(prefersDarkColorScheme());
    setIsReady(true);
  }, [active, storageKey]);

  const resolvedTheme = resolveTheme(preference, systemPrefersDark);

  useEffect(() => {
    if (!active || !isReady) return;
    applyThemeToDocument(resolvedTheme);
  }, [active, isReady, resolvedTheme]);

  useEffect(() => {
    if (!active || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const query = window.matchMedia(DARK_SCHEME_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    query.addEventListener?.('change', handleChange);
    return () => query.removeEventListener?.('change', handleChange);
  }, [active]);

  const setPreferenceValue = useCallback(
    (next: ThemePreference) => {
      setPreference(next);
      storeThemePreference(next, storageKey);
    },
    [storageKey]
  );

  const toggleTheme = useCallback(() => {
    setPreference((current) => {
      const next = resolveTheme(current, prefersDarkColorScheme()) === 'dark' ? 'light' : 'dark';
      storeThemePreference(next, storageKey);
      return next;
    });
  }, [storageKey]);

  return useMemo(
    () => ({
      theme: preference,
      preference,
      resolvedTheme,
      isDark: resolvedTheme === 'dark',
      setTheme: setPreferenceValue,
      setPreference: setPreferenceValue,
      toggleTheme,
    }),
    [preference, resolvedTheme, setPreferenceValue, toggleTheme]
  );
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = THEME_STORAGE_KEY,
}: {
  children: React.ReactNode;
  defaultTheme?: ThemePreference;
  storageKey?: string;
}) {
  const value = useThemeState(true, defaultTheme, storageKey);
  return <ThemeProviderContext.Provider value={value}>{children}</ThemeProviderContext.Provider>;
}

/**
 * Read or change the active theme. Works with or without a `ThemeProvider` so
 * shared components (e.g. `ThemeToggle`) keep working in isolation.
 */
export const useTheme = (): ThemeProviderState => {
  const context = useContext(ThemeProviderContext);
  const standalone = useThemeState(context === null);
  return context ?? standalone;
};
