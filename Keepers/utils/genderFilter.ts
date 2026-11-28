/**
 * File: genderFilter.ts
 * Description: Pure functions for the swiper's gender filter. Gender is strict, unlike tags: Men
 *              shows only items for men, and Women only items for women. Unisex items and items
 *              with no known gender are for both, so they show under either. The server applies
 *              the same rule (server/services/Startup.py); this copy is for the offline fallback.
 * Date: 2026-11-28
 */

// The gender the feed is narrowed to, or null for everyone.
export type GenderFilter = 'men' | 'women' | null;

// The choices in the filter sheet, in the order they are shown.
export const GENDER_OPTIONS: readonly { value: GenderFilter; label: string }[] = [
  { value: null, label: 'Any' },
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
];

// Words in Clothing.item_gender that mean one gender only. Must match _GENDER_WORDS on the server.
const GENDER_WORDS: Record<'men' | 'women', readonly string[]> = {
  men: ['men', 'mens', "men's", 'man', 'male', 'm', 'boy', 'boys'],
  women: ['women', 'womens', "women's", 'woman', 'female', 'f', 'w', 'girl', 'girls', 'lady', 'ladies'],
};

// The one gender an item is for, or null if it is for both (unisex, unknown, empty or unrecognised).
//
// Example:  "Women's" → 'women',  "MEN" → 'men',  "unisex" → null,  null → null
export const normalizeGender = (stored: string | null | undefined): 'men' | 'women' | null => {
  const word = (stored ?? '').trim().toLowerCase();
  if (GENDER_WORDS.men.includes(word)) return 'men';
  if (GENDER_WORDS.women.includes(word)) return 'women';
  return null;
};

// Whether an item with this stored gender belongs in a feed narrowed to `filter`.
export const matchesGender = (stored: string | null | undefined, filter: GenderFilter): boolean => {
  if (filter === null) return true;
  const gender = normalizeGender(stored);
  return gender === null || gender === filter;
};

// Reads a saved choice back. Anything that isn't a known gender means no filter.
export const parseGenderFilter = (saved: string | null | undefined): GenderFilter =>
  saved === 'men' || saved === 'women' ? saved : null;
