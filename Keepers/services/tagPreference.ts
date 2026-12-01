/**
 * File: tagPreference.ts
 * Description: Saves the swiper's tag filter on this device (like the gender and price choices, see
 *              genderPreference.ts and pricePreference.ts), so the styles picked during account setup,
 *              and any tags picked later in the filter sheet, are still set after the app restarts.
 * Date: 2026-11-30
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'settings:tagFilter';

// Reads a saved selection back. Anything that isn't a list of tag names means no tags.
export const parseTagFilter = (saved: string | null | undefined): readonly string[] => {
  if (!saved) return [];
  try {
    const value = JSON.parse(saved);
    return Array.isArray(value) ? [...new Set(value.filter((tag): tag is string => typeof tag === 'string' && tag !== ''))] : [];
  } catch {
    return [];
  }
};

// The saved tags, or none if nothing is saved or storage can't be read.
export const loadTagFilter = async (): Promise<readonly string[]> => {
  try {
    return parseTagFilter(await AsyncStorage.getItem(STORAGE_KEY));
  } catch (error) {
    console.log('Could not read the saved tag filter', error);
    return [];
  }
};

// Saves the tags. A failure only means they won't be remembered next time.
export const saveTagFilter = async (tags: readonly string[]): Promise<void> => {
  try {
    if (tags.length === 0) await AsyncStorage.removeItem(STORAGE_KEY);
    else await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tags));
  } catch (error) {
    console.log('Could not save the tag filter', error);
  }
};
