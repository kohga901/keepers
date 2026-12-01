/**
 * File: _layout.tsx
 * Description: Defines the layout for the tab navigator in the Keepers app, including the header and theme.
 * Author: Kai Markley & Gabriel Min
 * Date: 2026-04-01
 */

import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { getFocusedRouteNameFromRoute } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { Session } from '@supabase/supabase-js';

import { useFonts } from 'expo-font';
import AccountSetup from '../components/AccountSetup';
import Auth from '../components/Auth';
import { Fonts, fontAssets } from '../constants/fonts';
import { PriceDisplayProvider } from '../contexts/PriceDisplayContext';
import { TutorialProvider } from '../contexts/TutorialContext';
import { ThemePreferenceProvider, useThemePreference } from '../contexts/ThemePreferenceContext';
import { PriceAlertsProvider } from '../contexts/PriceAlertsContext';
import { PriceAlertsBell } from '../components/PriceAlertsBell';
import { PriceAlertBanner } from '../components/PriceAlertBanner';
import { useAppTheme } from '../hooks/useAppTheme';
import { needsAccountSetup } from '../utils/accountSetup';
import { supabase } from '../utils/supabase';


export default function RootLayout() {
  return (
    <ThemePreferenceProvider>
      <RootLayoutContent />
    </ThemePreferenceProvider>
  );
}

function RootLayoutContent() {
  const [loaded] = useFonts(fontAssets);
  const { isLoaded: isThemeLoaded } = useThemePreference();
  const [session, setSession] = useState<Session | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  // The account that just finished setup, so the app opens even if saving that to the account failed.
  const [setupDoneFor, setSetupDoneFor] = useState<string | null>(null);
  const { isDark, theme } = useAppTheme();
  // Navigation paints its own screen and header backgrounds; give it the app's colors so stack
  // screens don't flash the library's default light grey in dark mode.
  const baseNavTheme = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseNavTheme,
    colors: {
      ...baseNavTheme.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
    },
  };
  const statusBarStyle = isDark ? 'light' : 'dark';

  useEffect(() => {
    let isMounted = true;

    const fetchSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error('Failed to restore auth session', error.message);
      }

      if (isMounted) {
        setSession(data.session ?? null);
        setIsSessionLoading(false);
      }
    };

    fetchSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_, nextSession) => {
      setSession(nextSession);
      setIsSessionLoading(false);
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (!loaded || isSessionLoading || !isThemeLoaded) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: theme.background,
          }}
        >
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </GestureHandlerRootView>
    );
  }

  if (!session) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: theme.background }}>
          <Auth />
          <StatusBar style={statusBarStyle} />
        </View>
      </GestureHandlerRootView>
    );
  }

  // New accounts set up their feed and appearance right after agreeing to the Terms of Service, before
  // the app (and its welcome tutorial) opens.
  if (needsAccountSetup(session.user.user_metadata) && setupDoneFor !== session.user.id) {
    const userId = session.user.id;
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: theme.background }}>
          <AccountSetup onDone={() => setSetupDoneFor(userId)} />
          <StatusBar style={statusBarStyle} />
        </View>
      </GestureHandlerRootView>
    );
  }

  return (
    <ThemeProvider value={navTheme}>
      <PriceDisplayProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <PriceAlertsProvider key={session.user.id} userId={session.user.id}>
            <TutorialProvider user={session.user}>
              <View style={{ flex: 1, backgroundColor: theme.background }}>
                <Stack screenOptions={{ headerTitleStyle: { fontFamily: Fonts.black } }}>
                  <Stack.Screen
                    name="(tabs)"
                    options={({ route }) => {
                      const focusedTab = getFocusedRouteNameFromRoute(route);
                      return {
                        // History and Graph render their own controls in the header.
                        headerShown: focusedTab !== 'likelist' && focusedTab !== 'graph',
                        headerTransparent: true,
                        title: focusedTab === 'settings' ? 'S E T T I N G S' : 'K E E P E R S',
                        headerTintColor: theme.headerText,
                        headerShadowVisible: true,
                        headerRight: () => <PriceAlertsBell color={theme.headerText} />,
                        headerStyle: {
                          backgroundColor: theme.headerBg,
                        },
                        headerTitleStyle: {
                          fontFamily: Fonts.black,
                          fontSize: 24,
                        },
                      };
                    }}
                  />
                  <Stack.Screen name="price-alerts" options={{ title: 'Price alerts', headerBackTitle: 'History', headerTintColor: theme.headerText, headerStyle: { backgroundColor: theme.headerBg } }} />
                </Stack>
                <PriceAlertBanner />
                <StatusBar style={statusBarStyle} />
              </View>
            </TutorialProvider>
          </PriceAlertsProvider>
        </GestureHandlerRootView>
      </PriceDisplayProvider>
    </ThemeProvider>
  );
}
