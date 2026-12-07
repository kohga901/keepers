import React, { useState } from 'react';
import { registerRootComponent } from 'expo';
import { useFonts } from 'expo-font';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fontAssets } from '../../constants/fonts';
import { useAppTheme } from '../../hooks/useAppTheme';
import { Text } from '../Text';
import { SitePreviews } from './SitePreviews';
import { Tutorial } from './Tutorial';
import { TUTORIALS, type TutorialId } from './tutorials';

const previewFonts = {
  PublicSans_400Regular: fontAssets.PublicSans_400Regular,
  PublicSans_500Medium: fontAssets.PublicSans_500Medium,
  PublicSans_600SemiBold: fontAssets.PublicSans_600SemiBold,
  PublicSans_700Bold: fontAssets.PublicSans_700Bold,
  PublicSans_900Black: fontAssets.PublicSans_900Black,
  GeorgiaProBold: fontAssets.GeorgiaProBold,
  GeorgiaProItalic: fontAssets.GeorgiaProItalic,
};

function SiteTutorials() {
  const query = new URLSearchParams(window.location.search);
  const preview = query.get('preview');
  const isPreview = preview === 'swiper' || preview === 'history' || preview === 'graph' || preview === 'stylewraps';
  const [loaded, error] = useFonts(isPreview ? previewFonts : fontAssets);
  const [visible, setVisible] = useState(true);
  const { theme } = useAppTheme();
  if (isPreview) {
    if (loaded) return <SitePreviews screen={preview} />;
    return (
      <View style={[styles.page, { backgroundColor: theme.background }]}>
        {error ? <Text style={{ color: theme.text }}>This app preview could not load.</Text> : <ActivityIndicator color={theme.text} accessibilityLabel="Loading app preview" />}
      </View>
    );
  }
  const requested = query.get('tour');
  const id: TutorialId = requested === 'history' || requested === 'graph' ? requested : 'welcome';

  return (
    <SafeAreaProvider>
      <View style={[styles.page, { backgroundColor: theme.background }]}>
        {error ? <Text style={{ color: theme.text }}>The tutorial could not load. Please reload to try again.</Text> : !loaded ? (
          <ActivityIndicator color={theme.text} accessibilityLabel="Loading tutorial" />
        ) : <>
          <Text style={{ color: theme.text }}>Tutorial complete</Text>
          <Pressable accessibilityRole="button" onPress={() => setVisible(true)} style={[styles.replay, { backgroundColor: theme.primary }]}>
            <Text style={styles.replayText}>Replay tutorial</Text>
          </Pressable>
          <Tutorial visible={visible} steps={TUTORIALS[id].steps} finishLabel={TUTORIALS[id].finishLabel} onFinish={() => setVisible(false)} />
        </>}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 16 },
  replay: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12 },
  replayText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});

registerRootComponent(SiteTutorials);
