/**
 * File: swiper.tsx
 * Description: Displays swipeable clothing cards for users to like or dislike.
 * Author: Kai Markley & Gabriel Min
 * Date: 2026-04-21
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../../components/Text';
import { TAB_CONTENT_MAX_WIDTH } from '../../constants/layout';
import Swiper from 'react-native-deck-swiper';
import {getRecommendationsFromServer, getTagsFromServer, sendSwipeToServer} from '../../services/serverApi';

import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { ImageLookupModal } from '../../components/ai/ImageLookupModal';
import { ReasonSheet } from '../../components/ReasonSheet';
import { TagFilter } from '../../components/TagFilter';
import { TrendingBadge } from '../../components/TrendingBadge';
import { activeFilterCount, emptyDeckMessage, NO_FILTER, sameFilter, sameSelection, type FeedFilter, type Tag } from '../../utils/tagFilter';
import { loadGenderFilter, saveGenderFilter } from '../../services/genderPreference';
import { loadPriceRange, savePriceRange } from '../../services/pricePreference';
import { loadTagFilter, saveTagFilter } from '../../services/tagPreference';
import { samePriceRange } from '../../utils/priceRange';
import { usePriceDisplay } from '../../contexts/PriceDisplayContext';
import { useStackHeaderHeight } from '../../contexts/StackHeaderHeightContext';
import { useAppTheme } from '../../hooks/useAppTheme';
import { supabase } from '../../utils/supabase';
import { getPriceTierSymbol } from '../../utils/price';
import { Item, ClothingRow } from '../../models/Items';
import { toReason } from '../../utils/reason';
import {
  lookupPurchasableItem,
  toAiLookupError,
  type AiLookupErrorCode,
  type ImageLookupResult,
} from '../../services/ai';

const { width, height } = Dimensions.get('window');
const CARD_HEIGHT_RATIO = 0.7;
const CARD_VERTICAL_MARGIN = (height * (1 - CARD_HEIGHT_RATIO)) / 2;

// The library's typings declare 3 values here, but at runtime it must match the 5-value input range.
const LABEL_OPACITY_OUTPUT = [1, 0, 0, 0, 1] as unknown as [number, number, number];

// This controls how many new items are fetched.
const amountOfItemsToFetch = 10;
// Start fetching the next batch once this many unswiped cards are left, so fast swipers don't run dry.
const prefetchWhenCardsRemaining = 5;

const toItem = (row: ClothingRow): Item => ({
  id: String(row.item_id),
  name: row.item_name,
  price: row.item_price,
  imageUrl: row.item_img,
  liked: false,
  itemUrl: row.item_web_listing,
  gender: row.item_gender,
  requested: row.requested_by_you,
  reason: toReason(row.reason),
  trending: row.is_trending === true,
});

const App: React.FC = () => {
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const headerHeight = useStackHeaderHeight();
  // Match web swipe sensitivity to the current viewport after browser bars or orientation change.
  const swipeWidth = Platform.OS === 'web' ? Math.min(viewportWidth, TAB_CONTENT_MAX_WIDTH) : width;
  const swipeHeight = Platform.OS === 'web' ? viewportHeight : height;
  const HORIZONTAL_SWIPE_THRESHOLD = swipeWidth / 6;
  const HORIZONTAL_LABEL_HINT = swipeWidth / 20;
  const VERTICAL_SWIPE_THRESHOLD = swipeHeight / 5;
  const VERTICAL_LABEL_HINT = swipeHeight / 10;
  const filterRightInset = 16 + (Platform.OS === 'web' ? Math.max(0, (viewportWidth - TAB_CONTENT_MAX_WIDTH) / 2) : 0);
  const swiper = useRef<any>(null);
  const loadedUserId = useRef<string | null>(null);
  const lookupAbortController = useRef<AbortController | null>(null);
  const lookupCardIndex = useRef<number | null>(null);
  const lookupRequestId = useRef(0);
  const [cards, setCards] = useState<Item[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isFeedLoading, setIsFeedLoading] = useState(true);
  const [lookupItem, setLookupItem] = useState<Item | null>(null);
  const [lookupResult, setLookupResult] = useState<ImageLookupResult | null>(null);
  const [lookupError, setLookupError] = useState<{
    code: AiLookupErrorCode;
    message: string;
  } | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  // The card whose "Why this?" sheet is open, and where it sits in the deck.
  const [reasonItem, setReasonItem] = useState<Item | null>(null);
  const reasonCardIndex = useRef<number | null>(null);
  const { theme } = useAppTheme();

  // Deck refill state. Only one recommendations request runs at a time; callers share it.
  const pendingFetch = useRef<Promise<boolean> | null>(null);
  const outOfCardsRef = useRef(false);
  const keepCardAfterTopSwipe = useRef(false);
  const [outOfCards, setOutOfCards] = useState(false);
  const [deckKey, setDeckKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);

  // Tag, gender and price filter. The ref mirrors the state so fetches already in flight read the current filter, and
  // the generation counts filter changes so a response for an older filter can be thrown away.
  const [tags, setTags] = useState<readonly Tag[]>([]);
  const [filter, setFilter] = useState<FeedFilter>(NO_FILTER);
  const filterRef = useRef<FeedFilter>(NO_FILTER);
  const fetchGeneration = useRef(0);

  const markOutOfCards = () => {
    outOfCardsRef.current = true;
    setOutOfCards(true);
  };

  // Fetches the next batch. A successful response can contain no remaining cards.
  const loadMoreCards = () => {
    if (pendingFetch.current) return pendingFetch.current;

    const generation = fetchGeneration.current;

    const request = (async () => {
      try {
        const { tags: selectedTags, gender, price = null } = filterRef.current;
        const data = await getRecommendationsFromServer(amountOfItemsToFetch, selectedTags, gender, price);

        // The filter changed while this was loading, so these cards are for the old filter.
        if (generation !== fetchGeneration.current) return false;

        if (!data) return false;
        const newCards: Item[] = data.map(toItem);
        if (newCards.length === 0) return true;

        if (outOfCardsRef.current) {
          // The deck stops rendering once it's swiped through, so start a fresh one.
          outOfCardsRef.current = false;
          setOutOfCards(false);
          setCards(newCards);
          setDeckKey((key) => key + 1);
        } else {
          setCards((prev) => [...prev, ...newCards]);
        }
        return true;
      } catch (error) {
        console.error('Failed to load more recommendations', error);
        return false;
      } finally {
        // After a filter change a newer request owns pendingFetch, and must not be cleared by this one.
        if (generation === fetchGeneration.current) pendingFetch.current = null;
      }
    })();

    pendingFetch.current = request;
    return request;
  };

  const refreshDeck = async () => {
    const generation = fetchGeneration.current;
    setIsRefreshing(true);
    setRefreshFailed(false);
    const succeeded = await loadMoreCards();

    // The filter changed meanwhile, and the refresh for the new one owns this state now.
    if (generation !== fetchGeneration.current) return;
    setRefreshFailed(!succeeded);
    setIsRefreshing(false);
  };

  // Swaps the filter and starts a fresh deck for it. Cards already loaded for the old filter are dropped.
  // The gender, price and tag choices are saved on this device.
  const applyFilter = (next: FeedFilter) => {
    if (sameFilter(next, filterRef.current)) return;

    if (next.gender !== filterRef.current.gender) void saveGenderFilter(next.gender);
    if (!samePriceRange(next.price, filterRef.current.price)) void savePriceRange(next.price ?? null);
    if (!sameSelection(next.tags, filterRef.current.tags)) void saveTagFilter(next.tags);
    filterRef.current = next;
    setFilter(next);
    fetchGeneration.current += 1;
    pendingFetch.current = null;

    // Marking the deck as empty makes the next load start a new deck instead of appending to the old one.
    markOutOfCards();
    void refreshDeck();
  };

  // The filter button lives in the root stack's header, because the swipe deck draws over anything
  // placed on top of it. It's only shown while this tab is focused.
  const navigation = useNavigation();
  useFocusEffect(
    useCallback(() => {
      const stack = navigation.getParent();
      if (!stack || !isAuthenticated) return;

      stack.setOptions({
        headerRight: () => <View style={{ marginRight: filterRightInset }}>
          <TagFilter tags={tags} filter={filter} onChange={applyFilter} />
        </View>,
      });
      return () => stack.setOptions({ headerRight: undefined });
      // applyFilter only reads refs and state setters, so the copy captured here never goes stale.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [navigation, isAuthenticated, tags, filter, filterRightInset])
  );

  // The filter options, loaded once the user is signed in.
  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;
    void getTagsFromServer().then((loaded) => {
      if (!cancelled) setTags(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {

    const checkSessionAndLoad = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        const hasSession = !!data.session;
        setIsAuthenticated(hasSession);

        if (data.session) {
          await initialDataFeed(data.session.user.id);
        } else {
          setCards([]);
        }
      } catch (error) {
        console.error('Failed to read session', error);
      } finally {
        setIsAuthReady(true);
      }
    };

    const initialDataFeed = async (userId: string) => {
      if (loadedUserId.current === userId) return;
      loadedUserId.current = userId;
      setIsFeedLoading(true);

      try {
        // The saved gender, price and tag choices (first set during account setup) apply from the very
        // first batch, unless the user already changed the filter while they were being read.
        const generation = fetchGeneration.current;
        const [savedGender, savedPrice, savedTags] = await Promise.all([loadGenderFilter(), loadPriceRange(), loadTagFilter()]);
        const saved: FeedFilter = { tags: savedTags, gender: savedGender, price: savedPrice };
        if (generation === fetchGeneration.current && !sameFilter(saved, filterRef.current)) {
          filterRef.current = saved;
          setFilter(saved);
        }

        const { tags: selectedTags, gender, price = null } = filterRef.current;
        const data = await getRecommendationsFromServer(amountOfItemsToFetch, selectedTags, gender, price);
        const parsedCards: Item[] = data ? data.map(toItem) : [];

        if (parsedCards.length === 0) {
          markOutOfCards();
          return;
        }

        outOfCardsRef.current = false;
        setOutOfCards(false);
        setCards(parsedCards);
        setDeckKey((key) => key + 1);
      } catch (error) {
        console.error('Failed to load the initial feed', error);
        setRefreshFailed(true);
        markOutOfCards();
      } finally {
        setIsFeedLoading(false);
      }
    }

    checkSessionAndLoad();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_, session) => {
      const hasSession = !!session;
      setIsAuthenticated(hasSession);

      if (!hasSession) {
        loadedUserId.current = null;
        setCards([]);
      } else if (loadedUserId.current !== session.user.id) {
        // Session initialization and token refreshes for the same user must not
        // clear an already-loaded feed.
        setCards([]);
        await initialDataFeed(session.user.id);
      }

      setIsAuthReady(true);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    return () => {
      lookupAbortController.current?.abort();
    };
  }, []);

  const startLookup = async (item: Item, cardIndex?: number) => {
    if (cardIndex !== undefined) {
      lookupCardIndex.current = cardIndex;
    }

    lookupAbortController.current?.abort();
    const controller = new AbortController();
    const requestId = lookupRequestId.current + 1;
    lookupAbortController.current = controller;
    lookupRequestId.current = requestId;

    setLookupItem(item);
    setLookupResult(null);
    setLookupError(null);
    setLookupLoading(true);

    try {
      const result = await lookupPurchasableItem({
        itemId: item.id,
        itemName: item.name,
        maxResults: 5,
        signal: controller.signal,
      });

      if (!controller.signal.aborted && lookupRequestId.current === requestId) {
        setLookupResult(result);
      }
    } catch (error) {
      const safeError = toAiLookupError(error);
      if (safeError.code !== 'cancelled' && lookupRequestId.current === requestId) {
        setLookupError({ code: safeError.code, message: safeError.message });
      }
    } finally {
      if (lookupRequestId.current === requestId) {
        setLookupLoading(false);
        lookupAbortController.current = null;
      }
    }
  };

  const closeLookup = () => {
    const cardIndexToRestore = lookupCardIndex.current;
    lookupCardIndex.current = null;
    lookupRequestId.current += 1;
    lookupAbortController.current?.abort();
    lookupAbortController.current = null;
    setLookupItem(null);
    setLookupLoading(false);
    setLookupResult(null);
    setLookupError(null);

    // Reset the deck's internal animation/index state after the native modal
    // starts dismissing so its top card remains visible.
    if (cardIndexToRestore !== null) {
      setTimeout(() => {
        swiper.current?.jumpToCardIndex(cardIndexToRestore);
      }, 0);
    }
  };

  const openReason = (item: Item, cardIndex: number) => {
    reasonCardIndex.current = cardIndex;
    setReasonItem(item);
  };

  const closeReason = () => {
    const cardIndexToRestore = reasonCardIndex.current;
    reasonCardIndex.current = null;
    setReasonItem(null);

    // Same as closeLookup: reset the deck after the modal starts dismissing so its top card stays visible.
    if (cardIndexToRestore !== null) {
      setTimeout(() => {
        swiper.current?.jumpToCardIndex(cardIndexToRestore);
      }, 0);
    }
  };

  if (!isAuthReady || (isAuthenticated && isFeedLoading)) {
    return (
      <View style={[styles.messageContainer, { backgroundColor: theme.background }]} accessibilityRole="progressbar" accessibilityLabel="Loading your feed">
        <ActivityIndicator size="large" color={theme.text} />
        <Text style={[styles.messageText, { color: theme.text, marginTop: 16 }]}>Loading your feed...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.messageContainer}>
        <Text style={[styles.messageText, { color: theme.text }]}>Please sign in to view your style feed.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {outOfCards ? (
        <View style={styles.messageContainer}>
          <Text style={[styles.messageText, { color: theme.text }]}>
            {emptyDeckMessage(activeFilterCount(filter) > 0, refreshFailed)}
          </Text>
          <Pressable
            accessibilityLabel="Load more items"
            accessibilityRole="button"
            disabled={isRefreshing}
            onPress={() => void refreshDeck()}
            style={({ pressed }) => [
              styles.refreshButton,
              { backgroundColor: theme.primary },
              pressed && styles.refreshButtonPressed,
            ]}
          >
            {isRefreshing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Ionicons name="refresh" color="#FFFFFF" size={30} />
            )}
          </Pressable>
        </View>
      ) : (
        <Swiper<Item>
          key={deckKey}
          ref={swiper}
          cards={cards}
          renderCard={(card: Item, cardIndex: number) => {
            if (!card) return null;
            return (
             <CardFrame>
              <View style={styles.imagePlaceholder}>
                <Image
                  draggable={false}
                  style={[styles.image, Platform.OS === 'web' && { backgroundColor: 'transparent' }]}
                  source={{ uri: card.imageUrl }}
                  placeholder={{ blurhash }}
                  contentFit={Platform.OS === 'web' && viewportWidth > TAB_CONTENT_MAX_WIDTH ? 'contain' : 'cover'}
                  transition={1000}
                />
              </View>
              <View style={styles.cardInfo}>
                <View style={styles.cardDetails}>
                  <CardName name={card.name} />
                  <CardPrice price={card.price} />
                </View>
                <Pressable
                  accessibilityHint="Searches for shopping options for this item"
                  accessibilityLabel={`Find ${card.name} with AI`}
                  accessibilityRole="button"
                  onPress={() => void startLookup(card, cardIndex)}
                  style={({ pressed }) => [styles.lookupButton, pressed && styles.lookupButtonPressed]}
                >
                  <Ionicons name="search" color="#FFFFFF" size={17} />
                  <Text style={styles.lookupButtonText}>Find it</Text>
                </Pressable>
              </View>
              {card.requested && (
                <View style={styles.requestedBadge}>
                  <Ionicons name="checkmark-circle" color="#FFFFFF" size={16} />
                  <Text style={styles.requestedBadgeText}>You requested this</Text>
                </View>
              )}
              {card.reason && (
                <Pressable
                  accessibilityHint="Explains why this item is in your feed"
                  accessibilityLabel="Why am I seeing this?"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => openReason(card, cardIndex)}
                  style={({ pressed }) => [styles.reasonButton, pressed && styles.reasonButtonPressed]}
                >
                  <Ionicons name="help-circle" color="#FFFFFF" size={16} />
                  <Text style={styles.reasonButtonText}>Why this?</Text>
                </Pressable>
              )}
              {card.trending && <TrendingBadge style={styles.trendingBadge} />}
            </CardFrame>
            );
          }}
          onSwiped={async (index: number) => {
            //console.log('Swiped index:', index);
            if (!isAuthenticated) {
              return;
            }

            const cardsRemaining = cards.length - (index + 1);
            if (cardsRemaining <= prefetchWhenCardsRemaining) {
              void loadMoreCards();
            }
          }}
          onSwipedAll={() => {
            // Swiping up opens the listing but keeps the card, so it doesn't empty the deck.
            if (keepCardAfterTopSwipe.current) {
              keepCardAfterTopSwipe.current = false;
              return;
            }
            markOutOfCards();
          }}
          onSwipedTop={(cardIndex) => {
            keepCardAfterTopSwipe.current = cardIndex === cards.length - 1;
            // Swiper updates to next card after this callback. Scheduled after React-Native-Deck-Swiper update.
            setTimeout(() => {
              swiper.current?.jumpToCardIndex(cardIndex);
            }, 0);
            const item = cards[cardIndex];
            if (item?.itemUrl) {
              try {
                const parsedUrl = new URL(item.itemUrl);
                if (parsedUrl.protocol === 'https:') {
                  if (Platform.OS === 'web') {
                    // Opening a blank tab lets us check for blocking before severing its opener.
                    const tab = window.open('about:blank', '_blank');
                    if (tab) {
                      tab.opener = null;
                      tab.location.replace(parsedUrl.toString());
                    } else {
                      window.location.assign(parsedUrl.toString());
                    }
                  } else {
                    void WebBrowser.openBrowserAsync(parsedUrl.toString());
                  }
                } else {
                  Alert.alert('Link unavailable', 'Keepers blocked an insecure listing link.');
                }
              } catch {
                Alert.alert('Link unavailable', 'This item does not have a valid listing link.');
              }
            }
          }}
          onSwipedLeft={async (cardIndex: number) => {
            await sendSwipeToServer(cards[cardIndex].id, false);
          }}
          onSwipedRight ={async (cardIndex: number) => {
            await sendSwipeToServer(cards[cardIndex].id, true);
          
          }}
          disableBottomSwipe={true}
          horizontalThreshold={HORIZONTAL_SWIPE_THRESHOLD}
          verticalThreshold={VERTICAL_SWIPE_THRESHOLD}
          overlayOpacityHorizontalThreshold={HORIZONTAL_LABEL_HINT}
          overlayOpacityVerticalThreshold={VERTICAL_LABEL_HINT}
          animateOverlayLabelsOpacity
          inputOverlayLabelsOpacityRangeX={[-HORIZONTAL_SWIPE_THRESHOLD, -HORIZONTAL_LABEL_HINT, 0, HORIZONTAL_LABEL_HINT, HORIZONTAL_SWIPE_THRESHOLD]}
          outputOverlayLabelsOpacityRangeX={LABEL_OPACITY_OUTPUT}
          inputOverlayLabelsOpacityRangeY={[-VERTICAL_SWIPE_THRESHOLD, -VERTICAL_LABEL_HINT, 0, VERTICAL_LABEL_HINT, VERTICAL_SWIPE_THRESHOLD]}
          outputOverlayLabelsOpacityRangeY={LABEL_OPACITY_OUTPUT}
          overlayLabels={overlayLabels}
          stackSize={3}
          stackSeparation={15}
          cardVerticalMargin={CARD_VERTICAL_MARGIN}
          cardStyle={Platform.select({ web: { width: 'auto', height: 'auto', top: headerHeight + 12, bottom: 24,
            right: 20, userSelect: 'none', cursor: 'grab', touchAction: 'none' } })}
          containerStyle={Platform.select({ web: { overflow: 'hidden', touchAction: 'none' } })}
          backgroundColor="transparent"
        />
      )}

      <ImageLookupModal
        errorCode={lookupError?.code ?? null}
        errorMessage={lookupError?.message ?? null}
        item={lookupItem}
        loading={lookupLoading}
        onClose={closeLookup}
        onRetry={() => {
          if (lookupItem) void startLookup(lookupItem);
        }}
        result={lookupResult}
      />

      <ReasonSheet item={reasonItem} onClose={closeReason} />
    </View>
  );
};

export default App;

// The deck only re-renders cards when `cards` changes, so these card pieces read the setting and
// theme themselves to pick up changes from the Settings tab or a system light/dark switch.
function CardFrame({ children }: { children: React.ReactNode }) {
  const { theme } = useAppTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {children}
    </View>
  );
}

function CardName({ name }: { name: string }) {
  const { theme } = useAppTheme();
  return <Text numberOfLines={2} style={[styles.cardName, { color: theme.text }]}>{name}</Text>;
}

function CardPrice({ price }: { price: string }) {
  const { showPriceAsTier } = usePriceDisplay();
  const { theme } = useAppTheme();
  return (
    <Text style={[styles.cardPrice, { color: theme.accentBrown }]}>
      {showPriceAsTier ? getPriceTierSymbol(price) : price}
    </Text>
  );
}

const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

const overlayLabels = {
  left: {
    title: "NOPE",
    style: {
      label: { color: "white", backgroundColor: "red", fontSize: 28, fontWeight: "bold", borderColor: "red", borderWidth: 2, borderRadius: 8, overflow: "hidden", padding: 8 },
      wrapper: { flexDirection: "column", alignItems: "flex-end", justifyContent: "flex-start", marginTop: 20, marginLeft: -20 },
    },
  },
  right: {
    title: "LIKE",
    style: {
      label: { color: "white", backgroundColor: "green", fontSize: 28, fontWeight: "bold", borderColor: "green", borderWidth: 2, borderRadius: 8, overflow: "hidden", padding: 8 },
      wrapper: { flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-start", marginTop: 20, marginLeft: 20 },
    },
  },
  top: {
    title: "GO TO ITEM",
    style: {
      label: { color: "white", backgroundColor: "#007AFF", fontSize: 28, fontWeight: "bold", borderColor: "#007AFF", borderWidth: 2, borderRadius: 8, overflow: "hidden", padding: 8 },
      wrapper: { flexDirection: "column", alignItems: "center", justifyContent: "flex-center", marginTop: 570},
    },
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  messageText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  refreshButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  refreshButtonPressed: {
    opacity: 0.72,
  },
  buttonContainer: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 28,
    zIndex: 20,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  requestedBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#2E8B57',
  },
  requestedBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  reasonButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(26, 26, 26, 0.72)',
  },
  reasonButtonPressed: {
    opacity: 0.6,
  },
  // Mirrors the "Why this?" button on the other side, so the two line up.
  trendingBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  reasonButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  card: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  text: {
    fontSize: 24,
  },
   image: {
    flex: 1,
    width: '100%',
    backgroundColor: '#0553',
  },
  imagePlaceholder: {
    flex: 1,
    width: "100%",
    backgroundColor: "#F0F0F0",
    alignItems: "center",
    justifyContent: "center",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    overflow: "hidden",
  },
  imagePlaceholderText: {
    fontSize: 80,
  },
  cardInfo: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    marginBottom: 20,
  },
  cardDetails: {
    flex: 1,
    gap: 6,
  },
  cardName: {
    fontSize: 20,
    fontWeight: "600",
  },
  cardPrice: {
    fontSize: 18,
    fontWeight: "500",
  },
  lookupButton: {
    alignItems: 'center',
    backgroundColor: '#1A6F55',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  lookupButtonPressed: {
    opacity: 0.72,
  },
  lookupButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
