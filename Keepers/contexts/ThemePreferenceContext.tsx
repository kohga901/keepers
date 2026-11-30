/**
 * File: ThemePreferenceContext.tsx
 * Description: Persists and shares the user's choice of light, dark, or system appearance.
 * Author: Kai Markley
 * Date: 2026-11-30
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';

const STORAGE_KEY = 'settings:themePreference';

export type ThemePreference = 'system' | 'light' | 'dark';

export const THEME_PREFERENCES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type ThemePreferenceContextValue = {
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
  // False until the saved choice has been read, so the app can wait instead of flashing the wrong theme.
  isLoaded: boolean;
};

const ThemePreferenceContext = createContext<ThemePreferenceContextValue | undefined>(undefined);

function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function ThemePreferenceProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (isThemePreference(stored)) {
          setPreferenceState(stored);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  // On iOS and Android, also tell the OS so the keyboard, alerts and other native controls match.
  // The web has no such override; useAppTheme applies the choice there.
  useEffect(() => {
    if (Platform.OS !== 'web' && typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
    }
  }, [preference]);

  const setPreference = (value: ThemePreference) => {
    setPreferenceState(value);
    AsyncStorage.setItem(STORAGE_KEY, value).catch(() => {});
  };

  return (
    <ThemePreferenceContext.Provider value={{ preference, setPreference, isLoaded }}>
      {children}
    </ThemePreferenceContext.Provider>
  );
}

export function useThemePreference() {
  const context = useContext(ThemePreferenceContext);
  if (!context) {
    throw new Error('useThemePreference must be used within a ThemePreferenceProvider');
  }
  return context;
}

// For useAppTheme, which also runs outside the provider (and in tests): follow the system there.
export function useOptionalThemePreference(): ThemePreference {
  return useContext(ThemePreferenceContext)?.preference ?? 'system';
}
