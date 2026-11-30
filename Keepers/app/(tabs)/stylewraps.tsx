/**
 * File: stylewraps.tsx
 * Description: A personal style recap built from saved reactions and clothing tags, ending with
 *              new pieces picked to match the user's style.
 * Author: Kai Markley & Gabriel Min
 * Date: 2026-04-01
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useFocusEffect, useHeaderHeight } from 'expo-router/react-navigation';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { ImageLookupModal } from '../../components/ai/ImageLookupModal';

import { useAppTheme } from '../../hooks/useAppTheme';
import { usePriceDisplay } from '../../contexts/PriceDisplayContext';
import { TAB_CONTENT_MAX_WIDTH } from '../../constants/layout';
import type { AppTheme } from '../../constants/theme';
import type { Item } from '../../models/Items';
import {
  lookupPurchasableItem,
  toAiLookupError,
  type AiLookupErrorCode,
  type ImageLookupResult,
} from '../../services/ai';
import { loadGenderFilter } from '../../services/genderPreference';
import { getStylePicksFromServer, type StylePick } from '../../services/serverApi';
import { getStyleWrap } from '../../services/styleWrapService';
import { getPriceTierSymbol } from '../../utils/price';
import { buildStyleWrap, COLOR_SWATCHES, tagLabel, type WrapData, type WrapItem } from '../../utils/styleWrap';
import { styleWrapDetailIcon } from '../../utils/styleWrapIcons';

const BUTTON_TEXT = '#0F1418';
const ON_HERO = '#FFFFFF';
// How many new pieces to show, and how many to ask for so a few without pictures can be skipped.
const PICK_COUNT = 6;
const PICK_REQUEST = 9;
const GRID_GAP = 12;

type LookupTarget = Pick<WrapItem, 'id' | 'name' | 'imageUrl' | 'itemUrl'>;

export default function StyleWraps() {
  const { theme } = useAppTheme();
  const { showPriceAsTier } = usePriceDisplay();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const headerHeight = useHeaderHeight();
  const [data, setData] = useState<WrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<StylePick[]>([]);
  const [picksLoading, setPicksLoading] = useState(true);
  const [gridWidth, setGridWidth] = useState(0);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const lookupAbortController = useRef<AbortController | null>(null);
  const lookupRequestId = useRef(0);
  const [lookupItem, setLookupItem] = useState<Item | null>(null);
  const [lookupTarget, setLookupTarget] = useState<LookupTarget | null>(null);
  const [lookupResult, setLookupResult] = useState<ImageLookupResult | null>(null);
  const [lookupError, setLookupError] = useState<{ code: AiLookupErrorCode; message: string } | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    setPurchaseError(null);

    // Picks load alongside the recap but never block it: a failure just leaves the section empty.
    setPicksLoading(true);
    void loadGenderFilter()
      .then((gender) => getStylePicksFromServer(PICK_REQUEST, gender, controller.signal))
      .then((next) => { if (!controller.signal.aborted) setPicks(next.slice(0, PICK_COUNT)); })
      .finally(() => { if (!controller.signal.aborted) setPicksLoading(false); });

    try {
      const next = await getStyleWrap(controller.signal);
      if (!controller.signal.aborted) setData(next);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Your recap could not be loaded. Please try again.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    return () => {
      request.current?.abort();
    };
  }, [load]));

  useEffect(() => () => lookupAbortController.current?.abort(), []);

  const wrap = useMemo(() => data ? buildStyleWrap(data) : null, [data]);
  const topGarment = wrap?.garments[0];
  const topFit = wrap?.fits[0];
  const topColor = wrap?.colors[0];

  // The user's favourite tags, best first, used to say why each pick matches.
  const favoriteTags = useMemo(() => wrap ? [
    ...wrap.styles.slice(0, 3), ...wrap.colors.slice(0, 4), ...wrap.garments.slice(0, 2), ...wrap.fits.slice(0, 2),
  ].map((tag) => tag.name) : [], [wrap]);
  const matchesFor = (pick: StylePick) => favoriteTags.filter((tag) => pick.tags.includes(tag)).slice(0, 2);

  const columns = gridWidth >= 560 ? 3 : 2;
  const cardWidth = gridWidth ? (gridWidth - GRID_GAP * (columns - 1)) / columns : undefined;
  const paletteTotal = wrap?.colors.slice(0, 6).reduce((sum, tag) => sum + tag.count, 0) ?? 0;

  async function openStorePage(itemUrl: string) {
    setPurchaseError(null);
    try {
      const url = new URL(itemUrl);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Unsupported store link');
      await WebBrowser.openBrowserAsync(url.toString());
    } catch {
      setPurchaseError('This item’s store page is unavailable right now.');
    }
  }

  async function startLookup(item: LookupTarget) {
    lookupAbortController.current?.abort();
    const controller = new AbortController();
    const requestId = lookupRequestId.current + 1;
    const target: Item = {
      id: item.id,
      name: item.name ?? 'Picked item',
      imageUrl: item.imageUrl ?? '',
      itemUrl: item.itemUrl ?? '',
      price: '',
      gender: '',
      liked: false,
    };

    lookupAbortController.current = controller;
    lookupRequestId.current = requestId;
    setLookupTarget(item);
    setLookupItem(target);
    setLookupResult(null);
    setLookupError(null);
    setLookupLoading(true);

    try {
      const result = await lookupPurchasableItem({
        itemId: target.id,
        itemName: item.name ?? '',
        maxResults: 5,
        signal: controller.signal,
      });
      if (!controller.signal.aborted && lookupRequestId.current === requestId) setLookupResult(result);
    } catch (cause) {
      const safeError = toAiLookupError(cause);
      if (safeError.code !== 'cancelled' && lookupRequestId.current === requestId) {
        setLookupError({ code: safeError.code, message: safeError.message });
      }
    } finally {
      if (lookupRequestId.current === requestId) {
        setLookupLoading(false);
        lookupAbortController.current = null;
      }
    }
  }

  function closeLookup() {
    lookupRequestId.current += 1;
    lookupAbortController.current?.abort();
    lookupAbortController.current = null;
    setLookupItem(null);
    setLookupTarget(null);
    setLookupLoading(false);
    setLookupResult(null);
    setLookupError(null);
  }

  if (loading && !data) {
    return (
      <View style={[styles.loadingState, { backgroundColor: theme.background }]} accessibilityRole="progressbar" accessibilityLabel="Loading your style recap">
        <ActivityIndicator size="large" color={theme.text} />
        <Text style={styles.loadingText}>Wrapping up your style...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: headerHeight + 20 }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void load()} tintColor={theme.text} progressViewOffset={headerHeight} />}
      >
        {error && (
          <View style={styles.card}>
            <Ionicons name="cloud-offline-outline" size={32} color={theme.text} />
            <Text style={styles.cardTitle}>Your wrap is taking a moment.</Text>
            <Text accessibilityRole="alert" style={styles.body}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Try again</Text></Pressable>
          </View>
        )}

        {wrap && wrap.total === 0 ? (
          <View style={styles.hero}>
            <HeroDecor />
            <Text style={styles.heroEyebrow}>YOUR STYLE WRAP</Text>
            <Text style={styles.heroTitle}>Great style starts with a swipe.</Text>
            <Text style={styles.heroBody}>Find a few keepers and we’ll turn your likes, passes, and favorite looks into your personal style recap, plus new pieces picked just for you.</Text>
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/swiper')} style={styles.heroButton}><Text style={styles.primaryButtonText}>Find my first keeper</Text><Ionicons name="arrow-forward" size={18} color={BUTTON_TEXT} /></Pressable>
          </View>
        ) : wrap && data ? (
          <>
            {/* Cover: the user's style persona and headline numbers. */}
            <View style={styles.hero}>
              <HeroDecor />
              <View style={styles.heroTopRow}>
                <Text style={styles.heroEyebrow}>YOUR STYLE WRAP · {new Date().getFullYear()}</Text>
                {loading && <ActivityIndicator color={ON_HERO} size="small" accessibilityLabel="Refreshing your recap" />}
              </View>
              <View style={styles.heroCopy}>
                <Text style={styles.heroTitle}>{wrap.personality.title}</Text>
                <Text style={styles.heroBody}>{wrap.personality.description}</Text>
              </View>
              <View style={styles.heroStats}>
                {[
                  { value: wrap.likes.length.toLocaleString(), label: 'Keepers' },
                  { value: `${wrap.likeRate}%`, label: 'Like rate' },
                  { value: wrap.total.toLocaleString(), label: 'Reactions' },
                ].map((stat, index) => (
                  <View key={stat.label} style={[styles.heroStat, index > 0 && styles.heroStatDivider]}>
                    <Text style={styles.heroStatValue}>{stat.value}</Text>
                    <Text style={styles.heroStatLabel}>{stat.label}</Text>
                  </View>
                ))}
              </View>
              <View>
                <View style={styles.heroTrack} accessible accessibilityLabel={`${wrap.likeRate} percent liked, ${wrap.dislikeRate} percent passed`}>
                  <View style={{ flex: wrap.likes.length, backgroundColor: theme.accentGold }} />
                  <View style={{ flex: wrap.dislikeCount, backgroundColor: 'rgba(255,255,255,0.22)' }} />
                </View>
                <View style={styles.heroTrackLegend}>
                  <Text style={styles.heroStatLabel}>{wrap.likes.length} liked</Text>
                  <Text style={styles.heroStatLabel}>{wrap.dislikeCount} passed</Text>
                </View>
              </View>
            </View>

            {data.tagsUnavailable && (
              <View style={[styles.card, styles.noticeCard]}>
                <Text style={styles.body}>Your reaction stats are ready. Style tags couldn’t load yet.</Text>
                <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.textButton}><Text style={styles.linkText}>Retry style insights</Text><Ionicons name="refresh" size={18} color={theme.text} /></Pressable>
              </View>
            )}

            {/* Chapter 1: top styles. */}
            <SectionHeading styles={styles} color={theme.text} eyebrow="CHAPTER 01" title="Your signature styles" icon="sparkles-outline" />
            <View style={styles.card}>
              {wrap.styles.length ? wrap.styles.slice(0, 3).map((tag, index) => (
                <View key={tag.name} style={styles.rankRow}>
                  <Text style={[styles.rankNumber, index === 0 && { color: theme.accentBrown }]}>{String(wrap.styles.findIndex((entry) => entry.count === tag.count) + 1).padStart(2, '0')}</Text>
                  <View style={styles.flex}>
                    <View style={styles.headingRow}><Text style={styles.tagName}>{tagLabel(tag.name)}</Text><Text style={styles.small}>{tag.percent}%</Text></View>
                    <View style={styles.rankTrack}><View style={[styles.rankFill, { width: `${tag.percent}%`, backgroundColor: [theme.emphasis, theme.primary, theme.accentGold][index] }]} /></View>
                  </View>
                </View>
              )) : <>
                <Text style={styles.tagName}>Your signature is still taking shape.</Text>
                <Text style={styles.body}>{data.tagsUnavailable ? 'Retry the style insights to reveal your favorites.' : 'As you like tagged pieces, your favorite styles will appear here.'}</Text>
              </>}
            </View>

            {/* Chapter 2: colors, go-to piece and fit. */}
            <SectionHeading styles={styles} color={theme.text} eyebrow="CHAPTER 02" title="Your palette & details" icon="color-palette-outline" />
            <View style={styles.card}>
              {wrap.colors.length ? <>
                <View style={styles.paletteStrip} accessible accessibilityLabel={`Your top colors: ${wrap.colors.slice(0, 6).map((tag) => tagLabel(tag.name)).join(', ')}`}>
                  {wrap.colors.slice(0, 6).map((tag) => (
                    <View key={tag.name} style={{ flex: tag.count / paletteTotal, backgroundColor: COLOR_SWATCHES[tag.name] ?? theme.chipBg }} />
                  ))}
                </View>
                <View style={styles.palette}>
                  {wrap.colors.slice(0, 8).map((tag) => (
                    <View key={tag.name} style={styles.colorChip}>
                      <View style={[styles.swatchDot, { backgroundColor: COLOR_SWATCHES[tag.name] ?? theme.chipBg }]} />
                      <Text style={styles.colorChipText}>{tagLabel(tag.name)}</Text>
                      <Text style={styles.colorChipCount}>{tag.count}</Text>
                    </View>
                  ))}
                </View>
              </> : <Text style={styles.body}>Color tags on your liked pieces will build your palette here.</Text>}
            </View>
            <View style={styles.tileRow}>
              {[
                { key: 'garment-type', label: 'Go-to piece', tag: topGarment, tied: topGarment && wrap.garments[1]?.count === topGarment.count, name: topGarment ? tagLabel(topGarment.name) : null },
                { key: 'fit', label: 'Signature fit', tag: topFit, tied: topFit && wrap.fits[1]?.count === topFit.count, name: topFit ? tagLabel(topFit.name).replace(/ Fit$/, '') : null },
              ].map((tile) => (
                <View key={tile.key} style={styles.tile}>
                  <View style={styles.tileIcon}><Image source={{ uri: styleWrapDetailIcon(tile.key as 'garment-type' | 'fit', tile.tag?.name, theme.text) }} style={styles.detailIcon} contentFit="contain" /></View>
                  <Text style={styles.eyebrowMuted}>{tile.label.toUpperCase()}{tile.tied ? ' · TIE' : ''}</Text>
                  <Text style={styles.tileValue} numberOfLines={2}>{tile.name ?? 'Still discovering'}</Text>
                  {tile.tag && <Text style={styles.small}>{tile.tag.count} liked</Text>}
                </View>
              ))}
            </View>

            {/* Chapter 3: new pieces that match the user's style. */}
            <SectionHeading styles={styles} color={theme.text} eyebrow="CHAPTER 03" title="Picked for your style" icon="gift-outline" />
            <Text style={styles.sectionIntro}>
              {topColor && wrap.styles[0]
                ? `Fresh finds you haven’t seen yet, chosen for your love of ${tagLabel(wrap.styles[0].name).toLowerCase()} and ${tagLabel(topColor.name).toLowerCase()}.`
                : 'Fresh finds you haven’t seen yet, chosen to match the pieces you keep.'}
            </Text>
            <View style={styles.grid} onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
              {picksLoading && !picks.length ? (
                Array.from({ length: columns }, (_, index) => (
                  <View key={index} style={[styles.pickCard, { width: cardWidth }]} accessibilityElementsHidden>
                    <View style={[styles.pickImage, styles.skeleton]} />
                    <View style={styles.pickBody}><View style={[styles.skeleton, styles.skeletonLine]} /><View style={[styles.skeleton, styles.skeletonLine, { width: '55%' }]} /></View>
                  </View>
                ))
              ) : picks.length ? picks.map((pick) => {
                const matches = matchesFor(pick);
                const price = pick.price ? (showPriceAsTier ? getPriceTierSymbol(pick.price) : pick.price) : null;
                return (
                  <View key={pick.id} style={[styles.pickCard, { width: cardWidth }]}>
                    <Pressable accessibilityRole="link" accessibilityLabel={`Open the store page for ${pick.name}`} onPress={() => void openStorePage(pick.itemUrl)} style={({ pressed }) => pressed && styles.pressed}>
                      <Image source={{ uri: pick.imageUrl }} style={styles.pickImage} contentFit="cover" accessibilityLabel={pick.name} />
                      <View style={styles.newBadge}><Ionicons name="sparkles" size={11} color={BUTTON_TEXT} /><Text style={styles.newBadgeText}>NEW</Text></View>
                      {price && <View style={styles.pricePill}><Text style={styles.pricePillText}>{price}</Text></View>}
                    </Pressable>
                    <View style={styles.pickBody}>
                      <Text numberOfLines={2} style={styles.pickName}>{pick.name}</Text>
                      <View style={styles.matchRow}>
                        {matches.length ? matches.map((tag) => (
                          <View key={tag} style={styles.matchChip}><Text style={styles.matchChipText}>{tagLabel(tag)}</Text></View>
                        )) : <View style={styles.matchChip}><Text style={styles.matchChipText}>Close to your likes</Text></View>}
                      </View>
                      <View style={styles.pickActions}>
                        <Pressable accessibilityRole="link" accessibilityLabel={`Shop ${pick.name}`} onPress={() => void openStorePage(pick.itemUrl)} style={({ pressed }) => [styles.shopButton, pressed && styles.pressed]}>
                          <Text style={styles.shopButtonText}>Shop</Text>
                          <Ionicons name="open-outline" size={14} color={BUTTON_TEXT} />
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Find ${pick.name} with AI`} accessibilityHint="Searches for shopping options for this item" onPress={() => void startLookup(pick)} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
                          <Ionicons name="search" size={16} color={theme.text} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              }) : (
                <View style={[styles.card, styles.flex]}>
                  <Text style={styles.tagName}>New picks are on their way.</Text>
                  <Text style={styles.body}>Keep swiping and we’ll find fresh pieces that fit your style.</Text>
                </View>
              )}
            </View>
            {purchaseError && <Text accessibilityRole="alert" style={[styles.small, { color: theme.danger }]}>{purchaseError}</Text>}
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/likelist')} style={styles.textButton}><Text style={styles.linkText}>Revisit the keepers you’ve already liked</Text><Ionicons name="arrow-forward" size={18} color={theme.text} /></Pressable>

            {/* Next milestone. */}
            <View style={[styles.card, styles.milestoneCard]}>
              <View style={styles.detailRow}>
                <View style={styles.milestoneIcon}><Ionicons name="ribbon" size={24} color={BUTTON_TEXT} /></View>
                <View style={styles.flex}>
                  <Text style={styles.eyebrowMuted}>NEXT CHAPTER</Text>
                  <Text style={styles.cardTitle}>{wrap.milestone} Keepers</Text>
                  <Text style={styles.body}>{wrap.milestone - wrap.likes.length} more likes until your next milestone.</Text>
                </View>
              </View>
              <View style={styles.rankTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: wrap.milestone, now: wrap.likes.length }} accessibilityLabel="Keepers milestone">
                <View style={[styles.rankFill, { width: `${wrap.likes.length / wrap.milestone * 100}%`, backgroundColor: theme.accentGold }]} />
              </View>
              <Pressable accessibilityRole="button" onPress={() => router.navigate('/swiper')} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Find your next keeper</Text><Ionicons name="arrow-forward" size={18} color={BUTTON_TEXT} /></Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>

      <ImageLookupModal
        errorCode={lookupError?.code ?? null}
        errorMessage={lookupError?.message ?? null}
        item={lookupItem}
        loading={lookupLoading}
        onClose={closeLookup}
        onRetry={() => {
          if (lookupTarget) void startLookup(lookupTarget);
        }}
        result={lookupResult}
      />
    </View>
  );
}

type SectionHeadingProps = {
  styles: ReturnType<typeof createStyles>;
  color: string;
  eyebrow: string;
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
};

function SectionHeading({ styles, color, eyebrow, title, icon }: SectionHeadingProps) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.flex}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
      </View>
      {icon && <View style={styles.sectionIcon}><Ionicons name={icon} size={18} color={color} /></View>}
    </View>
  );
}

// Soft circles behind the cover, in the brand's gold and sage.
function HeroDecor() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[decor.circle, { width: 220, height: 220, top: -90, right: -70, backgroundColor: 'rgba(255,186,0,0.22)' }]} />
      <View style={[decor.circle, { width: 120, height: 120, top: 40, right: 30, borderWidth: 2, borderColor: 'rgba(255,255,255,0.18)' }]} />
      <View style={[decor.circle, { width: 160, height: 160, bottom: -80, left: -50, backgroundColor: 'rgba(109,151,115,0.35)' }]} />
    </View>
  );
}

const decor = StyleSheet.create({
  circle: { position: 'absolute', borderRadius: 999 },
});

const createStyles = (theme: AppTheme) => StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 16, maxWidth: TAB_CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 16 },
  loadingText: { fontFamily: 'GeorgiaProItalic', fontSize: 18, color: theme.text, textAlign: 'center' },

  // Cover
  hero: { borderRadius: 24, padding: 24, gap: 22, overflow: 'hidden', backgroundColor: theme.emphasis },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroEyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.6, color: 'rgba(255,255,255,0.8)' },
  heroCopy: { gap: 10, maxWidth: 480 },
  heroTitle: { fontFamily: 'GeorgiaProBold', fontSize: 36, lineHeight: 42, color: ON_HERO },
  heroBody: { fontSize: 15, lineHeight: 23, color: 'rgba(255,255,255,0.88)' },
  heroStats: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.16)', borderRadius: 16, paddingVertical: 16 },
  heroStat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 6 },
  heroStatDivider: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.18)' },
  heroStatValue: { fontFamily: 'GeorgiaProBold', fontSize: 26, color: ON_HERO },
  heroStatLabel: { fontSize: 11, lineHeight: 16, color: 'rgba(255,255,255,0.78)' },
  heroTrack: { height: 10, borderRadius: 5, flexDirection: 'row', overflow: 'hidden' },
  heroTrackLegend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  heroButton: { minHeight: 48, paddingHorizontal: 20, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: theme.accentGold, alignSelf: 'flex-start' },

  // Sections
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 14 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.6, color: theme.accentBrown },
  eyebrowMuted: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: theme.mutedText },
  sectionTitle: { fontFamily: 'GeorgiaProBold', fontSize: 26, lineHeight: 32, color: theme.text, marginTop: 4 },
  sectionIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.chipBg },
  sectionIntro: { fontSize: 14, lineHeight: 22, color: theme.secondaryText, marginTop: -6 },
  card: { borderWidth: 1, borderColor: theme.border, backgroundColor: theme.surface, borderRadius: 20, padding: 20, gap: 16 },
  noticeCard: { backgroundColor: theme.warningBg, borderColor: theme.warningBg },
  cardTitle: { fontFamily: 'GeorgiaProBold', fontSize: 22, lineHeight: 28, color: theme.text },
  body: { fontSize: 14, lineHeight: 22, color: theme.secondaryText },
  small: { color: theme.mutedText, fontSize: 12, lineHeight: 17 },
  tagName: { fontSize: 16, fontWeight: '700', color: theme.text, flexShrink: 1 },

  // Ranked styles
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  rankNumber: { fontFamily: 'GeorgiaProItalic', fontSize: 30, color: theme.mutedText, minWidth: 40 },
  rankTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 9, backgroundColor: theme.subtleBg },
  rankFill: { height: '100%', borderRadius: 4 },

  // Palette
  paletteStrip: { height: 56, borderRadius: 14, flexDirection: 'row', overflow: 'hidden', borderWidth: 1, borderColor: theme.border },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colorChip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 6, paddingLeft: 7, paddingRight: 10, borderRadius: 999, backgroundColor: theme.subtleBg },
  swatchDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' },
  colorChipText: { fontSize: 12, fontWeight: '600', color: theme.text },
  colorChipCount: { fontSize: 12, color: theme.mutedText },

  // Detail tiles
  tileRow: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, minWidth: 0, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.surface, borderRadius: 20, padding: 18, gap: 6 },
  tileIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.chipBg, marginBottom: 6 },
  tileValue: { fontFamily: 'GeorgiaProBold', fontSize: 20, lineHeight: 26, color: theme.text },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  detailIcon: { width: 24, height: 24 },

  // Picks
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  pickCard: { borderWidth: 1, borderColor: theme.border, backgroundColor: theme.surface, borderRadius: 18, overflow: 'hidden' },
  pickImage: { width: '100%', aspectRatio: 0.8, backgroundColor: theme.subtleBg },
  newBadge: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: theme.accentGold },
  newBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: BUTTON_TEXT },
  pricePill: { position: 'absolute', bottom: 10, right: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.92)' },
  pricePillText: { fontSize: 12, fontWeight: '700', color: BUTTON_TEXT },
  pickBody: { padding: 12, gap: 10, flexGrow: 1 },
  pickName: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: theme.text, minHeight: 36 },
  matchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  matchChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: theme.chipBg },
  matchChipText: { fontSize: 11, fontWeight: '600', color: theme.text },
  pickActions: { flexDirection: 'row', gap: 8, marginTop: 'auto' },
  shopButton: { flex: 1, minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 999, backgroundColor: theme.primary },
  shopButtonText: { fontSize: 13, fontWeight: '700', color: BUTTON_TEXT },
  iconButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
  skeleton: { backgroundColor: theme.subtleBg },
  skeletonLine: { height: 12, borderRadius: 6, width: '85%' },
  pressed: { opacity: 0.65 },

  // Milestone
  milestoneCard: { marginTop: 14 },
  milestoneIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accentGold },
  primaryButton: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: theme.primary },
  primaryButtonText: { fontWeight: '700', fontSize: 14, color: BUTTON_TEXT, flexShrink: 1 },
  textButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: 10 },
  linkText: { fontWeight: '700', fontSize: 14, color: theme.text, flexShrink: 1 },
});
