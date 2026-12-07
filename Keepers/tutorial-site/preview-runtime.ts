import { useMemo, type ReactNode } from 'react';
// Runtime imports avoid merging navigation Theme types with Expo Router's fork.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { useNavigation: useActualNavigation, useFocusEffect, useIsFocused } = require('@react-navigation/native');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getDefaultHeaderHeight } = require('@react-navigation/elements');
export { useFocusEffect, useIsFocused, getDefaultHeaderHeight };

const noop = () => {};
export const router = { push: noop, navigate: noop, setParams: noop };
export const useRouter = () => router;
export const useLocalSearchParams = () => ({});
export function useNavigation() {
  const navigation = useActualNavigation();
  return useMemo(() => ({ getParent: () => navigation }), [navigation]);
}
export const useStackHeaderHeight = () => 64;
export const useHeaderHeight = () => 64;
// The public website and its embedded tutorials share the light palette.
export const useOptionalThemePreference = () => 'light' as const;
const prices = { showPriceAsTier: false, setShowPriceAsTier: noop };
export const usePriceDisplay = () => prices;
export const PriceDisplayProvider = ({ children }: { children: ReactNode }) => children;
const tutorial = { showTutorial: noop, showTutorialOnce: noop };
export const useTutorial = () => tutorial;
const alerts = { userId: 'sample', alerts: [], notifications: [], unreadCount: 0, loading: false, error: null, refresh: async () => {}, dismissBanner: noop };
export const usePriceAlerts = () => alerts;
