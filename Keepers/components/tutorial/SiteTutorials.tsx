import React, { useState } from 'react';
import { registerRootComponent } from 'expo';
import { useFonts } from 'expo-font';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fontAssets } from '../../constants/fonts';
import { useAppTheme } from '../../hooks/useAppTheme';
import { Text } from '../Text';
import { Tutorial } from './Tutorial';
import { TUTORIALS, type TutorialId } from './tutorials';

function SiteTutorials() {
  const [loaded, error] = useFonts(fontAssets);
  const [visible, setVisible] = useState(true);
  const { theme } = useAppTheme();
  const requested = new URLSearchParams(window.location.search).get('tour');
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
