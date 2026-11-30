/**
 * File: settings.tsx
 * Description: Currently a placeholder for the settings.
 * Author: Kai Markley
 * Date: 2026-04-01
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from '../../components/Text';
import type { User } from '@supabase/supabase-js';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePriceDisplay } from '../../contexts/PriceDisplayContext';
import { THEME_PREFERENCES, useThemePreference } from '../../contexts/ThemePreferenceContext';
import { useTutorial } from '../../contexts/TutorialContext';
import { clearHistoryOnServer, type ClearHistoryScope } from '../../services/serverApi';
import { ItemRequests } from '../../components/ItemRequests';
import { EmailNotificationSettings } from '../../components/EmailNotificationSettings';
import { TermsOfService } from '../../components/TermsOfService';
import { useAppTheme } from '../../hooks/useAppTheme';
import { supabase } from '../../utils/supabase';
import { PRICE_TIERS } from '../../utils/price';

const DANGER = '#C0392B';

const CLEAR_ACTIONS: Record<ClearHistoryScope, { title: string; message: string; confirm: string; done: string }> = {
  all: {
    title: 'Reset account?',
    message: 'This erases all your likes, dislikes, and your taste on the graph, so Keepers starts learning your style from scratch. Your account and settings stay. This can’t be undone.',
    confirm: 'Reset',
    done: 'Your account has been reset.',
  },
  liked: {
    title: 'Clear liked items?',
    message: 'This removes every item from your liked list and your taste on the graph. This can’t be undone.',
    confirm: 'Clear likes',
    done: 'Your liked items have been cleared.',
  },
  disliked: {
    title: 'Clear disliked items?',
    message: 'This removes every item from your disliked list. This can’t be undone.',
    confirm: 'Clear dislikes',
    done: 'Your disliked items have been cleared.',
  },
};

// Alert.alert does nothing on web, so the browser's own confirm dialog stands in there.
function confirmDestructive(title: string, message: string, confirm: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}

${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirm, style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

export default function Settings() {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const { showPriceAsTier, setShowPriceAsTier } = usePriceDisplay();
  const { preference: themePreference, setPreference: setThemePreference } = useThemePreference();
  const [showRangeGuide, setShowRangeGuide] = useState(false);
  const { showTutorial } = useTutorial();
  const [showClearOptions, setShowClearOptions] = useState(false);
  const [clearing, setClearing] = useState<ClearHistoryScope | null>(null);
  const [clearStatus, setClearStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [showTerms, setShowTerms] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        console.error('Failed to load user profile', error.message);
        return;
      }

      setUser(data.user ?? null);
    };

    loadUser();

    const { data: listener } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert('Sign out failed', error.message);
    }
    setLoading(false);
  };

  const handleClear = async (scope: ClearHistoryScope) => {
    const action = CLEAR_ACTIONS[scope];
    if (!(await confirmDestructive(action.title, action.message, action.confirm))) return;

    setClearing(scope);
    setClearStatus(null);
    const error = await clearHistoryOnServer(scope);
    setClearing(null);
    setClearStatus(error ? { ok: false, message: error } : { ok: true, message: action.done });
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        // Extra room at the bottom so the last form fields can be scrolled clear of the keyboard.
        { paddingBottom: insets.bottom + 220, paddingTop: insets.top + 72 },
      ]}
      // iOS: scroll the focused text field above the keyboard.
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: theme.text }]}>Account</Text>
        <Text style={[styles.label, { color: theme.mutedText }]}>Signed in as</Text>
        <Text style={[styles.value, { color: theme.text }]}>{user?.email ?? 'Unknown user'}</Text>

        <Pressable
          style={({ pressed }) => [
            styles.signOutButton,
            {
              backgroundColor: theme.primary,
              opacity: pressed || loading ? 0.9 : 1,
            },
          ]}
          onPress={handleSignOut}
          disabled={loading}
        >
          <Text style={styles.signOutText}>{loading ? 'Signing out...' : 'Sign out'}</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: theme.text }]}>Appearance</Text>
        <Text style={[styles.label, { color: theme.text }]}>Theme</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Theme" style={[styles.segmented, { borderColor: theme.border }]}>
          {THEME_PREFERENCES.map(({ value, label }) => {
            const selected = themePreference === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setThemePreference(value)}
                style={({ pressed }) => [
                  styles.segment,
                  selected && { backgroundColor: theme.primary },
                  pressed && !selected && { opacity: 0.7 },
                ]}
              >
                <Text style={[styles.segmentText, { color: selected ? '#0F1418' : theme.text }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.hint, { color: theme.mutedText }]}>
          System follows your device’s light or dark setting.
        </Text>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: theme.text }]}>Pricing</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={[styles.label, { color: theme.text }]}>Show prices as $ symbols</Text>
            <Text style={[styles.hint, { color: theme.mutedText }]}>
              Turn off to see exact prices instead.
            </Text>
          </View>
          <Switch
            value={showPriceAsTier}
            onValueChange={setShowPriceAsTier}
            // Explicit colors: the platform default off-track is near-transparent and the thumb is white,
            // so the switch disappears against the white card.
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor="#FFFFFF"
            ios_backgroundColor={theme.border}
            style={styles.switch}
          />
        </View>

        <Pressable onPress={() => setShowRangeGuide((prev) => !prev)}>
          <Text style={[styles.guideToggle, { color: theme.primary }]}>
            {showRangeGuide ? 'Hide price range guide' : 'What do the $ symbols mean?'}
          </Text>
        </Pressable>

        {showRangeGuide && (
          <View style={styles.guideList}>
            {PRICE_TIERS.map((tier) => (
              <View key={tier.symbol} style={styles.guideRow}>
                <Text style={[styles.guideSymbol, { color: theme.primary }]}>{tier.symbol}</Text>
                <Text style={[styles.guideLabel, { color: theme.mutedText }]}>{tier.label}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {user && <EmailNotificationSettings key={user.id} />}

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            gap: 12,
          },
        ]}
      >
        <Text style={[styles.title, { color: theme.text }]}>Help</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => showTutorial('welcome')}
          style={({ pressed }) => [
            styles.signOutButton,
            styles.sectionButton,
            { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.signOutText}>Replay App Tutorial</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => showTutorial('history')}
          style={({ pressed }) => [
            styles.signOutButton,
            styles.sectionButton,
            { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.signOutText}>Replay History Tutorial</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => showTutorial('graph')}
          style={({ pressed }) => [
            styles.signOutButton,
            styles.sectionButton,
            { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.signOutText}>Replay Graph Tutorial</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowTerms(true)}
          style={({ pressed }) => [styles.legalRow, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="document-text-outline" size={20} color={theme.primary} />
          <Text style={[styles.legalText, { color: theme.text }]}>Terms of Service</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.mutedText} />
        </Pressable>
      </View>

      <ItemRequests />

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: theme.text }]}>History</Text>
        <Pressable
          accessibilityRole="button"
          disabled={clearing !== null}
          onPress={() => void handleClear('all')}
          style={({ pressed }) => [
            styles.signOutButton,
            styles.sectionButton,
            styles.dangerButton,
            { backgroundColor: DANGER, opacity: pressed || clearing !== null ? 0.8 : 1 },
          ]}
        >
          {clearing === 'all' ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.dangerText}>Reset Account</Text>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showClearOptions }}
          onPress={() => setShowClearOptions((prev) => !prev)}
          style={styles.dropdownToggle}
        >
          <Text style={[styles.guideToggle, styles.dropdownLabel, { color: theme.primary }]}>
            Clear likes or dislikes only
          </Text>
          <Ionicons name={showClearOptions ? 'chevron-up' : 'chevron-down'} size={18} color={theme.primary} />
        </Pressable>

        {showClearOptions && (
          <View style={styles.dropdown}>
            {(['liked', 'disliked'] as const).map((scope) => (
              <Pressable
                key={scope}
                accessibilityRole="button"
                disabled={clearing !== null}
                onPress={() => void handleClear(scope)}
                style={({ pressed }) => [
                  styles.dropdownButton,
                  { borderColor: theme.danger, opacity: pressed || clearing !== null ? 0.7 : 1 },
                ]}
              >
                {clearing === scope ? (
                  <ActivityIndicator color={theme.danger} />
                ) : (
                  <Text style={[styles.dropdownButtonText, { color: theme.danger }]}>
                    {scope === 'liked' ? 'Clear Liked Items' : 'Clear Disliked Items'}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        )}

        {clearStatus && (
          <Text accessibilityLiveRegion="polite" style={[styles.hint, { color: clearStatus.ok ? theme.primary : theme.danger }]}>
            {clearStatus.message}
          </Text>
        )}
      </View>
      <TermsOfService mode="view" onClose={() => setShowTerms(false)} visible={showTerms} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    gap: 16,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
  },
  signOutButton: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F1418',
  },
  sectionButton: {
    marginTop: 0,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 12,
  },
  settingText: {
    flex: 1,
    gap: 2,
  },
  switch: {
    flexShrink: 0,
  },
  hint: {
    fontSize: 12,
    fontWeight: '400',
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  guideToggle: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: '600',
  },
  guideList: {
    marginTop: 10,
    gap: 8,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  guideSymbol: {
    fontSize: 15,
    fontWeight: '700',
    minWidth: 60,
  },
  guideLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  legalText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  dangerButton: {
    minHeight: 46,
    justifyContent: 'center',
  },
  dangerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dropdownToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
  },
  dropdownLabel: {
    marginTop: 0,
  },
  dropdown: {
    gap: 10,
  },
  dropdownButton: {
    borderWidth: 1.5,
    borderRadius: 12,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
