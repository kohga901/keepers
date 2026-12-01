/**
 * File: AccountSetup.tsx
 * Description: One-screen account setup shown right after a new account agrees to the Terms of Service.
 *              The user picks who they shop for, a price range, the styles they like and whether the app
 *              is dark. Everything fits on one screen, so nothing scrolls; on short screens the spacing
 *              tightens instead. Dark mode applies the moment it is flipped, so the screen previews it.
 *              The feed choices are saved on this device (the swiper starts from them) and on the account.
 * Author: Kai Markley
 * Date: 2026-11-30
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Switch, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fonts } from '../constants/fonts';
import { TAB_CONTENT_MAX_WIDTH } from '../constants/layout';
import { useThemePreference } from '../contexts/ThemePreferenceContext';
import { useAppTheme } from '../hooks/useAppTheme';
import { saveGenderFilter } from '../services/genderPreference';
import { savePriceRange } from '../services/pricePreference';
import { getTagsFromServer } from '../services/serverApi';
import { saveTagFilter } from '../services/tagPreference';
import { FALLBACK_STYLES, styleLabel, styleOptions } from '../utils/accountSetup';
import { GENDER_OPTIONS, type GenderFilter } from '../utils/genderFilter';
import type { PriceRange } from '../utils/priceRange';
import { toggleTag } from '../utils/tagFilter';
import { supabase } from '../utils/supabase';
import { PriceRangeSlider } from './PriceRangeSlider';
import { Text } from './Text';

type Props = {
  // Called once the choices are saved (or skipped), to move on to the app.
  onDone: () => void;
};

// Below this window height the screen drops its subtitle and tightens its spacing so it still fits.
const COMPACT_HEIGHT = 760;
const DARK_TEXT = '#0F1418';

export default function AccountSetup({ onDone }: Props) {
  const { theme, isDark } = useAppTheme();
  const { setPreference } = useThemePreference();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compact = height < COMPACT_HEIGHT;

  const [gender, setGender] = useState<GenderFilter>(null);
  const [price, setPrice] = useState<PriceRange | null>(null);
  const [pickedStyles, setStyles] = useState<readonly string[]>([]);
  // The known style list shows straight away; the server's list replaces it when it arrives.
  const [options, setOptions] = useState<readonly string[]>(FALLBACK_STYLES);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getTagsFromServer().then((tags) => {
      if (cancelled) return;
      const next = styleOptions(tags);
      setOptions(next);
      setStyles((picked) => picked.filter((style) => next.includes(style)));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const finish = async (skip: boolean) => {
    setSaving(true);
    if (!skip) {
      await Promise.all([saveGenderFilter(gender), savePriceRange(price), saveTagFilter(pickedStyles)]);
    }
    // Marks setup as done on the account, so it isn't shown again on this or any other device.
    const { error } = await supabase.auth.updateUser({
      data: {
        account_setup_completed: true,
        ...(skip ? {} : { feed_preferences: { gender, price, styles: pickedStyles } }),
      },
    });
    if (error) console.log('Could not save account setup to the account', error.message);
    onDone();
  };

  const gap = compact ? 8 : 22;

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: theme.background, paddingTop: insets.top + (compact ? 10 : 24), paddingBottom: Math.max(insets.bottom, compact ? 12 : 20) },
      ]}
    >
      <View style={[styles.content, { gap }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.headerIcon, { backgroundColor: theme.primary }, compact && styles.headerIconCompact]}>
            <Ionicons name="sparkles-outline" size={compact ? 18 : 22} color="#FFFFFF" accessible={false} />
          </View>
          <View style={styles.headerText}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }, compact && styles.titleCompact]}>
              Set up your feed
            </Text>
            {!compact && (
              <Text style={[styles.subtitle, { color: theme.mutedText }]}>
                Tell us what you like. You can change it anytime.
              </Text>
            )}
          </View>
        </View>

        {/* Gender */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.mutedText }]}>I shop for</Text>
          <View accessibilityRole="radiogroup" style={[styles.segments, { borderColor: theme.primary }]}>
            {GENDER_OPTIONS.map(({ value, label }, i) => {
              const isOn = gender === value;
              return (
                <Pressable
                  key={label}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isOn }}
                  onPress={() => setGender(value)}
                  style={[
                    styles.segment,
                    compact && styles.segmentCompact,
                    i > 0 && { borderLeftWidth: 1, borderLeftColor: theme.primary },
                    isOn && { backgroundColor: theme.primary },
                  ]}
                >
                  <Text style={[styles.segmentText, { color: isOn ? '#FFFFFF' : theme.primary }]}>
                    {value === null ? 'Everyone' : label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Price */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.mutedText }]}>Price range</Text>
          <PriceRangeSlider value={price} onChange={setPrice} />
        </View>

        {/* Styles */}
        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={[styles.label, { color: theme.mutedText }]}>Styles you like</Text>
            <Text style={[styles.count, { color: pickedStyles.length > 0 ? theme.primary : theme.mutedText }]}>
              {pickedStyles.length > 0 ? `${pickedStyles.length} picked` : 'Pick any'}
            </Text>
          </View>
          <View style={[styles.chips, compact && styles.chipsCompact]}>
            {options.map((style) => {
              const isOn = pickedStyles.includes(style);
              return (
                <Pressable
                  key={style}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isOn }}
                  onPress={() => setStyles((picked) => toggleTag(picked, style))}
                  style={[
                    styles.chip,
                    compact && styles.chipCompact,
                    { borderColor: theme.primary, backgroundColor: isOn ? theme.primary : 'transparent' },
                  ]}
                >
                  {isOn && <Ionicons name="checkmark" size={13} color="#FFFFFF" accessible={false} />}
                  <Text style={[styles.chipText, { color: isOn ? '#FFFFFF' : theme.primary }]}>{styleLabel(style)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Dark mode */}
        <View style={[styles.darkRow, { backgroundColor: theme.surface, borderColor: theme.border }, compact && styles.darkRowCompact]}>
          <Ionicons name={isDark ? 'moon' : 'sunny-outline'} size={20} color={theme.primary} accessible={false} />
          <Text style={[styles.darkLabel, { color: theme.text }]}>Dark mode</Text>
          <Switch
            accessibilityLabel="Dark mode"
            value={isDark}
            onValueChange={(on) => setPreference(on ? 'dark' : 'light')}
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor="#FFFFFF"
            {...(Platform.OS === 'web' ? ({ activeThumbColor: '#FFFFFF' } as object) : {})}
          />
        </View>
      </View>

      {/* Footer, pinned to the bottom */}
      <View style={[styles.footer, compact && styles.footerCompact]}>
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={() => void finish(false)}
          style={({ pressed }) => [
            styles.primaryButton,
            compact && styles.primaryButtonCompact,
            { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          {saving ? (
            <ActivityIndicator color={DARK_TEXT} />
          ) : (
            <>
              <Text style={styles.primaryText}>Start swiping</Text>
              <Ionicons name="arrow-forward" size={18} color={DARK_TEXT} />
            </>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          hitSlop={6}
          onPress={() => void finish(true)}
          style={({ pressed }) => [styles.skipButton, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[styles.skipText, { color: theme.mutedText }]}>Skip for now</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // A fixed, full-window screen: no ScrollView, and anything that somehow doesn't fit is clipped.
  screen: {
    flex: 1,
    overflow: 'hidden',
    paddingHorizontal: 20,
    width: '100%',
    maxWidth: TAB_CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  content: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconCompact: {
    width: 36,
    height: 36,
    borderRadius: 11,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.black,
    fontSize: 26,
  },
  titleCompact: {
    fontSize: 22,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  count: {
    fontSize: 13,
    fontWeight: '600',
  },
  segments: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentCompact: {
    minHeight: 36,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipsCompact: {
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  chipCompact: {
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  darkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  darkRowCompact: {
    paddingVertical: 6,
  },
  darkLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    gap: 6,
    paddingTop: 12,
  },
  footerCompact: {
    gap: 2,
    paddingTop: 8,
  },
  primaryButton: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonCompact: {
    minHeight: 46,
  },
  primaryText: {
    color: DARK_TEXT,
    fontSize: 16,
    fontWeight: '700',
  },
  skipButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
