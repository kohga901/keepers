// Capture-only entry: production components with local sample data; never published.
import React from 'react';
import { registerRootComponent } from 'expo';
import { useFonts } from 'expo-font';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { Header, HeaderBackButton, SafeAreaProviderCompat } from '@react-navigation/elements';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fontAssets, Fonts } from '../../../Keepers/constants/fonts';
import { TAB_CONTENT_MAX_WIDTH } from '../../../Keepers/constants/layout';
import { useAppTheme } from '../../../Keepers/hooks/useAppTheme';
import Auth from '../../../Keepers/components/Auth';
import AccountSetup from '../../../Keepers/components/AccountSetup';
import Swiper from '../../../Keepers/app/(tabs)/swiper';
import History from '../../../Keepers/app/(tabs)/likelist';
import Graph from '../../../Keepers/app/(tabs)/graph';
import StyleWraps from '../../../Keepers/app/(tabs)/stylewraps';
import Settings from '../../../Keepers/app/(tabs)/settings';
import Alerts from '../../../Keepers/app/price-alerts';
import { PriceAlertsBell } from '../../../Keepers/components/PriceAlertsBell';

const Tabs = createBottomTabNavigator();
const screens = [
  ['history', History, 'heart'], ['graph', Graph, 'stats-chart'], ['swiper', Swiper, 'shirt'],
  ['stylewraps', StyleWraps, 'receipt'], ['settings', Settings, 'settings'],
] as const;
function Capture() {
  const [loaded] = useFonts(fontAssets);
  const { theme } = useAppTheme();
  const screen = new URLSearchParams(window.location.search).get('screen') ?? 'swiper';
  if (!loaded) return null;
  const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: theme.background,
    primary: theme.primary, card: theme.surface, text: theme.text, border: theme.border } };
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider>
    {screen === 'auth' ? <Auth /> : screen === 'setup' ? <AccountSetup onDone={() => {}} /> :
      <NavigationContainer theme={navTheme}>
        {screen === 'alerts' ? <SafeAreaProviderCompat><View style={{ flex: 1, backgroundColor: theme.background }}>
          <Header title="Price alerts" headerStyle={{ backgroundColor: theme.headerBg, height: 64 }}
            headerLeft={() => <HeaderBackButton onPress={() => {}} tintColor={theme.headerText} />}
            headerTintColor={theme.headerText} headerTitleStyle={{ fontFamily: Fonts.black }} />
          <Alerts />
        </View></SafeAreaProviderCompat> : <Tabs.Navigator initialRouteName={screen} screenLayout={({ children, route }) =>
          route.name === 'history' || route.name === 'graph' ? children :
            <View style={{ flex: 1, maxWidth: TAB_CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' }}>{children}</View>}
          screenOptions={{ headerShown: false, tabBarShowLabel: false,
            tabBarActiveTintColor: theme.tabBarActive, tabBarInactiveTintColor: theme.tabBarInactive,
            tabBarStyle: { backgroundColor: theme.tabBarBg, borderTopColor: theme.tabBarBg },
            sceneStyle: { backgroundColor: theme.background } }}>
          {screens.map(([name, component, icon]) => <Tabs.Screen key={name} name={name} component={component}
            options={{ headerShown: !['history', 'graph'].includes(name),
              headerTransparent: true, title: name === 'settings' ? 'S E T T I N G S' : 'K E E P E R S',
              headerStyle: { backgroundColor: theme.headerBg, height: 64 }, headerTintColor: theme.headerText,
              headerTitleStyle: { fontFamily: Fonts.black, fontSize: 24 },
              headerRight: () => <PriceAlertsBell color={theme.headerText} />,
              tabBarIcon: ({ color, focused }) => <Ionicons name={`${icon}${focused ? '' : '-outline'}` as any} color={color} size={30} /> }} />)}
        </Tabs.Navigator>}
      </NavigationContainer>}
  </SafeAreaProvider></GestureHandlerRootView>;
}
registerRootComponent(Capture);
