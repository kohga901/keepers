/**
 * File: priceRange.ts
 * Description: Pure functions for the swiper's price range filter. The slider's knobs snap to the
 *              stops in PRICE_STOPS; the top stop means "and up", so a range can be open-ended.
 *              An item whose price can't be read (missing, a range, another currency) is outside
 *              every range, because there is no way to tell it fits the budget. The server applies
 *              the same rule (server/services/Startup.py); this copy is for the offline fallback.
 * Date: 2026-11-30
 */

import { parseAlertPrice } from './priceAlerts';

// The prices the slider's knobs snap to, in USD. Closer together at the low end, where most of the
// catalog sits (half of it is under $45). The last stop is shown as "$300+" and means no upper limit.
export const PRICE_STOPS: readonly number[] = [0, 10, 20, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300];

export const LAST_STOP = PRICE_STOPS.length - 1;

// The prices the feed is narrowed to. `max` is null for "and up". The filter holds null, not a
// range, when every price is allowed.
export type PriceRange = { min: number; max: number | null };

// Quick picks shown under the slider.
export const PRICE_PRESETS: readonly { label: string; range: PriceRange }[] = [
  { label: 'Under $30', range: { min: 0, max: 30 } },
  { label: '$30 – $75', range: { min: 30, max: 75 } },
  { label: '$75 – $150', range: { min: 75, max: 150 } },
  { label: '$150+', range: { min: 150, max: null } },
];

// The price the item is listed at, or null if it isn't a plain USD price.
//
// Example:  "$14.99" → 14.99,  "$1,250.00" → 1250,  "" → null,  "$20 - $30" → null
export const parseItemPrice = (stored: string | null | undefined): number | null => parseAlertPrice(stored);

// Whether an item listed at this price belongs in a feed narrowed to `range`.
export const matchesPrice = (stored: string | null | undefined, range: PriceRange | null | undefined): boolean => {
  if (!range) return true;
  const price = parseItemPrice(stored);
  return price !== null && price >= range.min && (range.max === null || price <= range.max);
};

// The range between two slider stops, or null when the knobs sit at both ends (every price).
export const rangeFromStops = (low: number, high: number): PriceRange | null =>
  low <= 0 && high >= LAST_STOP
    ? null
    : { min: PRICE_STOPS[Math.max(0, low)], max: high >= LAST_STOP ? null : PRICE_STOPS[high] };

// The stop closest to a price.
const nearestStop = (price: number): number =>
  PRICE_STOPS.reduce((best, stop, i) => (Math.abs(stop - price) < Math.abs(PRICE_STOPS[best] - price) ? i : best), 0);

// Where the knobs sit for a range: [low stop, high stop]. A price between stops snaps to the closest one.
export const stopsFromRange = (range: PriceRange | null | undefined): [number, number] => {
  if (!range) return [0, LAST_STOP];
  const low = Math.min(nearestStop(range.min), LAST_STOP - 1);
  const high = range.max === null ? LAST_STOP : Math.max(nearestStop(range.max), low + 1);
  return [low, high];
};

// "$40", or "$300+" for the top stop.
export const formatStop = (stop: number): string =>
  stop >= LAST_STOP ? `$${PRICE_STOPS[LAST_STOP]}+` : `$${PRICE_STOPS[stop]}`;

// A short description of a range, for the slider's summary.
//
// Example:  null → "Any price",  {0, 75} → "Up to $75",  {150, null} → "$150+",  {40, 150} → "$40 – $150"
export const formatPriceRange = (range: PriceRange | null | undefined): string => {
  if (!range) return 'Any price';
  if (range.max === null) return `$${range.min}+`;
  if (range.min === 0) return `Up to $${range.max}`;
  return `$${range.min} – $${range.max}`;
};

// Two ranges are the same filter if they have the same ends. null and undefined both mean any price.
export const samePriceRange = (a: PriceRange | null | undefined, b: PriceRange | null | undefined): boolean =>
  (a ?? null) === null || (b ?? null) === null
    ? (a ?? null) === (b ?? null)
    : a!.min === b!.min && a!.max === b!.max;

// Turns a range into the text saved on the device (null removes the saved range).
export const serializePriceRange = (range: PriceRange | null): string | null =>
  range === null ? null : JSON.stringify(range);

// Reads a saved range back. Anything that isn't a valid range means any price.
export const parsePriceRange = (saved: string | null | undefined): PriceRange | null => {
  if (!saved) return null;
  try {
    const value = JSON.parse(saved);
    const { min, max } = value ?? {};
    const validMin = typeof min === 'number' && Number.isFinite(min) && min >= 0;
    const validMax = max === null || (typeof max === 'number' && Number.isFinite(max) && max > min);
    if (!validMin || !validMax || (min === 0 && max === null)) return null;
    return { min, max };
  } catch {
    return null;
  }
};
