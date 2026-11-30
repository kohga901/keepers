/**
 * File: pricePreference.ts
 * Description: Saves the swiper's price range on this device, so a budget is still set after the app
 *              restarts (like the gender choice, see genderPreference.ts).
 * Date: 2026-11-30
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { parsePriceRange, serializePriceRange, type PriceRange } from '../utils/priceRange';

const STORAGE_KEY = 'settings:priceRange';

// The saved range, or null (any price) if nothing is saved or storage can't be read.
export const loadPriceRange = async (): Promise<PriceRange | null> => {
  try {
    return parsePriceRange(await AsyncStorage.getItem(STORAGE_KEY));
  } catch (error) {
    console.log('Could not read the saved price range', error);
    return null;
  }
};

// Saves the range. A failure only means it won't be remembered next time.
export const savePriceRange = async (range: PriceRange | null): Promise<void> => {
  try {
    const saved = serializePriceRange(range);
    if (saved === null) await AsyncStorage.removeItem(STORAGE_KEY);
    else await AsyncStorage.setItem(STORAGE_KEY, saved);
  } catch (error) {
    console.log('Could not save the price range', error);
  }
};
