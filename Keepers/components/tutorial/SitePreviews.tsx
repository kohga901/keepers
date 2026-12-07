import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import SwiperScreen from '../../app/(tabs)/swiper';
import HistoryScreen from '../../app/(tabs)/likelist';
import GraphScreen from '../../app/(tabs)/graph';
import StyleWrapScreen from '../../app/(tabs)/stylewraps';
import { Fonts } from '../../constants/fonts';
import { PriceDisplayProvider } from '../../contexts/PriceDisplayContext';
import { useAppTheme } from '../../hooks/useAppTheme';
import { PriceAlertsBell } from '../PriceAlertsBell';

// The standalone player uses the installed navigator. Keep its global Theme
// types out of the app, whose Expo Router ships a separate navigation fork.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createBottomTabNavigator } = require('@react-navigation/bottom-tabs');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DefaultTheme, NavigationContainer } = require('@react-navigation/native');

export type SitePreview = 'swiper' | 'history' | 'graph' | 'stylewraps';
const Tabs = createBottomTabNavigator();
const screens = [
  { name: 'history', component: HistoryScreen, icon: 'heart' },
  { name: 'graph', component: GraphScreen, icon: 'stats-chart' },
  { name: 'swiper', component: SwiperScreen, icon: 'shirt' },
  { name: 'stylewraps', component: StyleWrapScreen, icon: 'receipt' },
  { name: 'settings', component: View, icon: 'settings' },
] as const;

export function SitePreviews({ screen }: { screen: SitePreview }) {
  const { theme } = useAppTheme();
  const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: theme.primary,
    background: theme.background, card: theme.surface, text: theme.text, border: theme.border } };
  return (
    <SafeAreaProvider>
      <PriceDisplayProvider>
        <NavigationContainer theme={navTheme}>
          <Tabs.Navigator initialRouteName={screen} screenOptions={{
            headerShown: false,
            tabBarShowLabel: false,
            tabBarActiveTintColor: theme.tabBarActive,
            tabBarInactiveTintColor: theme.tabBarInactive,
            tabBarStyle: { backgroundColor: theme.tabBarBg, borderTopColor: theme.tabBarBg },
            sceneStyle: { backgroundColor: theme.background },
          }}>
            {screens.map(({ name, component, icon }) => <Tabs.Screen key={name} name={name} component={component}
              options={{
                headerShown: name === 'swiper' || name === 'stylewraps', headerTransparent: true, title: 'K E E P E R S',
                headerStyle: { backgroundColor: theme.headerBg, height: 64 },
                headerTintColor: theme.headerText,
                headerTitleStyle: { fontFamily: Fonts.black, fontSize: 24 },
                headerRight: () => <PriceAlertsBell color={theme.headerText} />,
                tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => <Ionicons name={`${icon}${focused ? '' : '-outline'}` as ComponentProps<typeof Ionicons>['name']} color={color} size={30} />,
              }} />)}
          </Tabs.Navigator>
        </NavigationContainer>
      </PriceDisplayProvider>
    </SafeAreaProvider>
  );
}
