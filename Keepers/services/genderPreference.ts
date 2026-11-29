/**
 * File: genderPreference.ts
 * Description: Saves the swiper's gender filter on this device, so it is still set after the app restarts.
 *              Tag filters are not saved; they last until the app closes.
 * Date: 2026-11-28
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseGenderFilter, type GenderFilter } from '../utils/genderFilter';

const STORAGE_KEY = 'settings:genderFilter';

// The saved choice, or null (no filter) if nothing is saved or storage can't be read.
export const loadGenderFilter = async (): Promise<GenderFilter> => {
  try {
    return parseGenderFilter(await AsyncStorage.getItem(STORAGE_KEY));
  } catch (error) {
    console.log('Could not read the saved gender filter', error);
    return null;
  }
};

// Saves the choice. A failure only means it won't be remembered next time.
export const saveGenderFilter = async (gender: GenderFilter): Promise<void> => {
  try {
    if (gender === null) await AsyncStorage.removeItem(STORAGE_KEY);
    else await AsyncStorage.setItem(STORAGE_KEY, gender);
  } catch (error) {
    console.log('Could not save the gender filter', error);
  }
};
