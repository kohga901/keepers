/**
 * File: TermsOfService.tsx
 * Description: Sheet that shows the Keepers Terms of Service. In "accept" mode (account creation) the
 *              Agree button unlocks only after the user scrolls to the bottom; a progress bar and a
 *              "Skip to end" button make getting there easy. In "view" mode (Settings) it is read-only.
 * Author: Kai Markley
 * Date: 2026-11-28
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from './Text';
import { Fonts } from '../constants/fonts';
import { TERMS_INTRO, TERMS_LAST_UPDATED, TERMS_SECTIONS } from '../constants/termsOfService';
import { useAppTheme } from '../hooks/useAppTheme';
import { hasReachedEnd, scrollProgress } from '../utils/termsScroll';

type TermsOfServiceProps = {
  visible: boolean;
  mode: 'accept' | 'view';
  onClose: () => void;
  onAccept?: () => void;
  // True while the account is being created after the user agrees.
  accepting?: boolean;
};

const DARK_TEXT = '#0F1418';

export function TermsOfService(props: TermsOfServiceProps) {
  const { visible, onClose, accepting = false } = props;
  // Modal unmounts its children while hidden, so each opening starts a fresh read at the top.
  return (
    <Modal
      animationType={Platform.OS === 'web' ? 'fade' : 'slide'}
      transparent
      visible={visible}
      onRequestClose={accepting ? undefined : onClose}
    >
      <TermsSheet {...props} />
    </Modal>
  );
}

function TermsSheet({ mode, onClose, onAccept, accepting = false }: TermsOfServiceProps) {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const metrics = useRef({ offsetY: 0, viewportHeight: 0, contentHeight: 0 });
  const [progress, setProgress] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  // Latches once the user has seen the bottom, so scrolling back up to re-read keeps Agree unlocked.
  const [hasRead, setHasRead] = useState(false);

  const update = () => {
    const next = metrics.current;
    setProgress(scrollProgress(next));
    const reached = hasReachedEnd(next);
    setAtEnd(reached);
    if (reached) setHasRead(true);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    metrics.current.offsetY = event.nativeEvent.contentOffset.y;
    update();
  };
  const onLayout = (event: LayoutChangeEvent) => {
    metrics.current.viewportHeight = event.nativeEvent.layout.height;
    update();
  };
  const onContentSizeChange = (_width: number, height: number) => {
    metrics.current.contentHeight = height;
    update();
  };

  const isAccept = mode === 'accept';
  const canAccept = hasRead && !accepting;
  const percent = Math.round(progress * 100);

  return (
    <View style={styles.backdrop}>
      <View
        style={[
          styles.sheet,
          Platform.OS === 'web' ? styles.sheetWeb : [styles.sheetNative, { marginTop: insets.top + 24 }],
          { backgroundColor: theme.background },
        ]}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.headerIcon, { backgroundColor: theme.primary }]}>
            <Ionicons name="document-text-outline" size={22} color="#FFFFFF" accessible={false} />
          </View>
          <View style={styles.headerText}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
              Terms of Service
            </Text>
            <Text style={[styles.updated, { color: theme.mutedText }]}>Last updated {TERMS_LAST_UPDATED}</Text>
          </View>
          <Pressable
            accessibilityLabel="Close terms of service"
            accessibilityRole="button"
            disabled={accepting}
            hitSlop={10}
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, { backgroundColor: theme.background, opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="close" size={20} color={theme.text} />
          </Pressable>
        </View>

        {/* Reading progress */}
        <View
          accessibilityLabel={`Read ${percent} percent`}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={[styles.progressTrack, { backgroundColor: theme.border }]}
        >
          <View style={[styles.progressFill, { width: `${percent}%`, backgroundColor: theme.accentGold }]} />
        </View>

        {/* Document */}
        <View style={styles.scrollArea}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollContent}
            onContentSizeChange={onContentSizeChange}
            onLayout={onLayout}
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator
          >
            <View style={[styles.intro, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="shirt-outline" size={20} color={theme.primary} accessible={false} />
              <Text style={[styles.introText, { color: theme.text }]}>{TERMS_INTRO}</Text>
            </View>

            {TERMS_SECTIONS.map((section, index) => (
              <View key={section.title} style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.sectionNumber, { borderColor: theme.primary }]}>
                    <Text style={[styles.sectionNumberText, { color: theme.primary }]}>{index + 1}</Text>
                  </View>
                  <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text }]}>
                    {section.title}
                  </Text>
                </View>
                <View style={styles.sectionBody}>
                  {section.paragraphs?.map((paragraph) => (
                    <Text key={paragraph} style={[styles.paragraph, { color: theme.text }]}>
                      {paragraph}
                    </Text>
                  ))}
                  {section.bullets?.map((bullet) => (
                    <View key={bullet} style={styles.bulletRow}>
                      <View style={[styles.bulletDot, { backgroundColor: theme.accentGold }]} />
                      <Text style={[styles.paragraph, styles.bulletText, { color: theme.text }]}>{bullet}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}

            <View style={[styles.endMarker, { borderColor: theme.border }]}>
              <Ionicons name="checkmark-circle" size={28} color={theme.primary} accessible={false} />
              <Text style={[styles.endTitle, { color: theme.text }]}>You&apos;ve reached the end</Text>
              <Text style={[styles.endHint, { color: theme.mutedText }]}>
                {isAccept ? 'Thanks for reading. Tap below to agree and create your account.' : 'Thanks for reading.'}
              </Text>
            </View>
          </ScrollView>

          {!atEnd && (
            <Pressable
              accessibilityHint="Scrolls to the bottom of the terms"
              accessibilityLabel="Skip to end"
              accessibilityRole="button"
              onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
              style={({ pressed }) => [
                styles.skipButton,
                { backgroundColor: theme.emphasis, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.skipText}>Skip to end</Text>
              <Ionicons name="arrow-down" size={16} color="#FFFFFF" />
            </Pressable>
          )}
        </View>

        {/* Footer */}
        <View
          style={[
            styles.footer,
            { backgroundColor: theme.surface, borderColor: theme.border, paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          {isAccept ? (
            <>
              <Text accessibilityLiveRegion="polite" style={[styles.footerHint, { color: theme.mutedText }]}>
                {hasRead ? 'All read. You’re good to go!' : `Scroll to the bottom to continue · ${percent}%`}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canAccept }}
                disabled={!canAccept}
                onPress={onAccept}
                style={({ pressed }) => [
                  styles.primaryButton,
                  {
                    backgroundColor: hasRead ? theme.primary : theme.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                {accepting ? (
                  <ActivityIndicator color={DARK_TEXT} />
                ) : (
                  <>
                    {!hasRead && <Ionicons name="lock-closed" size={16} color={theme.tabInactive} />}
                    <Text style={[styles.primaryText, { color: hasRead ? DARK_TEXT : theme.tabInactive }]}>
                      I Agree &amp; Create Account
                    </Text>
                  </>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={accepting}
                onPress={onClose}
                style={({ pressed }) => [styles.secondaryButton, { opacity: pressed ? 0.7 : 1 }]}
              >
                <Text style={[styles.secondaryText, { color: theme.text }]}>Cancel</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.primaryButton, { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 }]}
            >
              <Text style={[styles.primaryText, { color: DARK_TEXT }]}>Done</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(15,20,24,0.5)',
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  sheetNative: {
    flex: 1,
  },
  // Web shows a centered card instead of a bottom sheet.
  sheetWeb: {
    height: '90%',
    marginBottom: '5%',
    borderRadius: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.black,
    fontSize: 20,
  },
  updated: {
    fontSize: 12,
    fontWeight: '500',
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 4,
    width: '100%',
  },
  progressFill: {
    height: '100%',
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 28,
    gap: 22,
  },
  intro: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  introText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionNumberText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionBody: {
    paddingLeft: 36,
    gap: 8,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 21,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
  },
  endMarker: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 22,
    borderTopWidth: 1,
  },
  endTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  endHint: {
    fontSize: 13,
    textAlign: 'center',
  },
  skipButton: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 8,
  },
  footerHint: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryButton: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
