import { useColorScheme } from 'react-native';

import { darkTheme, lightTheme } from '../constants/theme';
import { useOptionalThemePreference } from '../contexts/ThemePreferenceContext';

export function useAppTheme() {
  const colorScheme = useColorScheme();
  const preference = useOptionalThemePreference();
  const isDark = preference === 'system' ? colorScheme === 'dark' : preference === 'dark';

  return {
    isDark,
    theme: isDark ? darkTheme : lightTheme,
  };
}
