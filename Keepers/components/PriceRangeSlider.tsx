/**
 * File: PriceRangeSlider.tsx
 * Description: Two-knob slider for the swiper's price range, shown in the filter sheet under Gender.
 *              The knobs follow the finger while dragged and spring onto the nearest stop in
 *              PRICE_STOPS when let go. Each stop crossed ticks (haptics on phones) and updates the
 *              summary above the track. Quick-pick chips sit under it for a one-tap budget, and both
 *              knobs work with screen readers (swipe up / down to move a knob one stop).
 *              Built on PanResponder so it works the same on iOS, Android and web.
 * Date: 2026-11-30
 */

import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { useAppTheme } from '../hooks/useAppTheme';
import {
  formatPriceRange,
  formatStop,
  LAST_STOP,
  PRICE_PRESETS,
  rangeFromStops,
  samePriceRange,
  stopsFromRange,
  type PriceRange,
} from '../utils/priceRange';
import { Text } from './Text';

type Props = {
  value: PriceRange | null | undefined;
  onChange: (range: PriceRange | null) => void;
};

type Knob = 'low' | 'high';

const KNOB_SIZE = 28;
const TRACK_HEIGHT = 6;
const AREA_HEIGHT = KNOB_SIZE + 16;
// Everything on the track is centred on this line.
const MID = AREA_HEIGHT / 2;

// Where a stop sits along a track this wide.
const stopX = (stop: number, width: number) => (width * stop) / LAST_STOP;

const tick = () => {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
};

export const PriceRangeSlider: React.FC<Props> = ({ value, onChange }) => {
  const { theme } = useAppTheme();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<Knob | null>(null);
  const [low, high] = stopsFromRange(value);

  const [lowX] = useState(() => new Animated.Value(0));
  const [highX] = useState(() => new Animated.Value(0));
  const [lowScale] = useState(() => new Animated.Value(1));
  const [highScale] = useState(() => new Animated.Value(1));

  // The PanResponders are created once, so they read what changes between renders through this ref.
  // While a knob is held the drag owns low/high; otherwise they follow the value.
  const live = useRef({ width: 0, low, high, onChange });
  useEffect(() => {
    live.current.onChange = onChange;
    if (active === null) {
      live.current.low = low;
      live.current.high = high;
    }
  }, [onChange, low, high, active]);

  // Keep the knobs on their stops when the value changes from outside (a preset, Clear) or the track resizes.
  useEffect(() => {
    if (active !== null || width === 0) return;
    Animated.spring(lowX, { toValue: stopX(low, width), useNativeDriver: false, speed: 20, bounciness: 6 }).start();
    Animated.spring(highX, { toValue: stopX(high, width), useNativeDriver: false, speed: 20, bounciness: 6 }).start();
  }, [low, high, width, active, lowX, highX]);

  // PanResponder stores these handlers; they read the ref only when a gesture occurs.
  const responders = useMemo(() => {
    const make = (knob: Knob) => {
      const x = knob === 'low' ? lowX : highX;
      const scale = knob === 'low' ? lowScale : highScale;
      const held = () => (knob === 'low' ? live.current.low : live.current.high);
      let startX = 0;

      // Moves this knob's stop, and reports the new range when it crosses into another stop.
      const report = (stop: number) => {
        const state = live.current;
        if (stop === held()) return;
        if (knob === 'low') state.low = stop;
        else state.high = stop;
        tick();
        state.onChange(rangeFromStops(state.low, state.high));
      };

      // Lets go: the knob springs onto its stop and shrinks back.
      const finish = () => {
        Animated.spring(x, { toValue: stopX(held(), live.current.width), useNativeDriver: false, speed: 24, bounciness: 8 }).start();
        Animated.spring(scale, { toValue: 1, useNativeDriver: false, speed: 30 }).start();
        setActive(null);
      };

      return PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        // Don't let the sheet's ScrollView take the drag away halfway through.
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startX = stopX(held(), live.current.width);
          setActive(knob);
          Animated.spring(scale, { toValue: 1.18, useNativeDriver: false, speed: 30 }).start();
        },
        onPanResponderMove: (_, gesture) => {
          const state = live.current;
          if (state.width === 0) return;
          const step = state.width / LAST_STOP;
          // A knob can't reach the other one: they always keep at least one stop between them.
          const [minX, maxX] = knob === 'low'
            ? [0, stopX(state.high, state.width) - step]
            : [stopX(state.low, state.width) + step, state.width];
          const next = Math.min(maxX, Math.max(minX, startX + gesture.dx));
          x.setValue(next);
          report(Math.round(next / step));
        },
        onPanResponderRelease: finish,
        onPanResponderTerminate: finish,
      });
    };
    // eslint-disable-next-line react-hooks/refs
    return { low: make('low'), high: make('high') };
  }, [lowX, highX, lowScale, highScale]);

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    live.current.width = next;
    lowX.setValue(stopX(live.current.low, next));
    highX.setValue(stopX(live.current.high, next));
    setWidth(next);
  };

  // Screen readers move a knob one stop at a time.
  const nudge = (knob: Knob, by: 1 | -1) => {
    const nextLow = knob === 'low' ? Math.min(Math.max(0, low + by), high - 1) : low;
    const nextHigh = knob === 'high' ? Math.max(Math.min(LAST_STOP, high + by), low + 1) : high;
    if (nextLow === low && nextHigh === high) return;
    tick();
    onChange(rangeFromStops(nextLow, nextHigh));
  };

  const isAny = !value;

  const renderKnob = (knob: Knob) => {
    const stop = knob === 'low' ? low : high;
    const isActive = active === knob;
    const scale = knob === 'low' ? lowScale : highScale;
    return (
      <Animated.View
        key={knob}
        {...responders[knob].panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={knob === 'low' ? 'Minimum price' : 'Maximum price'}
        accessibilityValue={{ text: formatStop(stop) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => nudge(knob, nativeEvent.actionName === 'increment' ? 1 : -1)}
        hitSlop={14}
        style={[
          styles.knobSlot,
          // The knob that was touched last sits on top, so two knobs one stop apart can both be grabbed.
          { zIndex: isActive ? 3 : 2, transform: [{ translateX: knob === 'low' ? lowX : highX }, { scale }] },
          Platform.OS === 'web' && ({ cursor: isActive ? 'grabbing' : 'grab', touchAction: 'none' } as object),
        ]}
      >
        <View style={[styles.halo, { backgroundColor: theme.primary, opacity: isActive ? 0.22 : 0 }]} />
        <View style={[styles.knob, { borderColor: theme.primary }]}>
          <View style={[styles.knobDot, { backgroundColor: isActive ? theme.emphasis : theme.primary }]} />
        </View>
      </Animated.View>
    );
  };

  return (
    // On web a mouse drag would otherwise select the labels' text.
    <View style={[styles.wrapper, Platform.OS === 'web' && ({ userSelect: 'none' } as object)]}>
      <View style={styles.summaryRow}>
        <Text style={[styles.summary, { color: isAny ? theme.mutedText : theme.text }]}>
          {formatPriceRange(value)}
        </Text>
        {!isAny && (
          <Pressable accessibilityRole="button" accessibilityLabel="Any price" onPress={() => onChange(null)} hitSlop={8}>
            <Text style={[styles.reset, { color: theme.primary }]}>Any price</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.trackArea} onLayout={onLayout}>
        {/* A sage tint rather than a grey, so the empty track reads on both the light and the dark sheet. */}
        <View style={[styles.track, { backgroundColor: theme.primary, opacity: 0.28 }]} />
        {width > 0 && (
          <>
            {/* Dots on the stops, so the snap points are visible. */}
            {Array.from({ length: LAST_STOP + 1 }, (_, i) => (
              <View
                key={i}
                pointerEvents="none"
                style={[
                  styles.stopDot,
                  {
                    left: stopX(i, width) - 2,
                    backgroundColor: i >= low && i <= high ? 'rgba(255,255,255,0.75)' : theme.primary,
                  },
                ]}
              />
            ))}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.fill,
                { backgroundColor: theme.primary, left: lowX, width: Animated.subtract(highX, lowX) },
              ]}
            />
            {renderKnob('low')}
            {renderKnob('high')}
          </>
        )}
      </View>

      <View style={styles.endLabels}>
        <Text style={[styles.endLabel, { color: theme.mutedText }]}>{formatStop(0)}</Text>
        <Text style={[styles.endLabel, { color: theme.mutedText }]}>{formatStop(LAST_STOP)}</Text>
      </View>

      <View style={styles.presets}>
        {PRICE_PRESETS.map(({ label, range }) => {
          const isOn = samePriceRange(value, range);
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: isOn }}
              onPress={() => {
                tick();
                onChange(isOn ? null : range);
              }}
              style={[
                styles.preset,
                { borderColor: isOn ? theme.primary : theme.border, backgroundColor: isOn ? theme.primary : theme.subtleBg },
              ]}
            >
              <Text style={[styles.presetText, { color: isOn ? '#FFFFFF' : theme.text }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { gap: 4 },
  summaryRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  summary: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  reset: { fontSize: 14, fontWeight: '600' },
  // Side padding keeps the knobs inside the sheet at both ends of the track.
  trackArea: { height: AREA_HEIGHT, marginHorizontal: KNOB_SIZE / 2 },
  track: { position: 'absolute', left: 0, right: 0, top: MID - TRACK_HEIGHT / 2, height: TRACK_HEIGHT, borderRadius: TRACK_HEIGHT / 2 },
  fill: { position: 'absolute', top: MID - TRACK_HEIGHT / 2, height: TRACK_HEIGHT, borderRadius: TRACK_HEIGHT / 2 },
  stopDot: { position: 'absolute', top: MID - 2, width: 4, height: 4, borderRadius: 2, zIndex: 1 },
  knobSlot: {
    position: 'absolute',
    left: -KNOB_SIZE,
    top: MID - KNOB_SIZE,
    width: KNOB_SIZE * 2,
    height: KNOB_SIZE * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: { position: 'absolute', width: KNOB_SIZE * 1.8, height: KNOB_SIZE * 1.8, borderRadius: KNOB_SIZE },
  knob: {
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    borderWidth: 3,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  knobDot: { width: 8, height: 8, borderRadius: 4 },
  endLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -6 },
  endLabel: { fontSize: 12, fontWeight: '600' },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  preset: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  presetText: { fontSize: 13, fontWeight: '600' },
});
