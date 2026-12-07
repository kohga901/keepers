import type { ClothingRow } from '../models/Items';
import type { WrapData } from '../utils/styleWrap';
const origin = typeof window === 'undefined' ? 'https://keepers.fashion' : window.location.origin;
const garments = [
  ['Olive Canvas Work Jacket', '$68', 'canvas-jacket'],
  ['Cable Knit Sweater', '$48', 'cable-knit'],
  ['Straight-Leg Jeans', '$62', 'washed-denim'],
];
const row = (id: number): ClothingRow => {
  const [name, price, image] = garments[(id - 1) % garments.length];
  return { item_id: String(id), item_name: name, item_price: price, item_gender: 'unisex',
    item_img: `${origin}/images/preview/${image}.jpg`, item_web_listing: 'https://keepers.fashion' };
};
const user = { id: 'sample' };
export const supabase = { auth: {
  getUser: async () => ({ data: { user }, error: null }),
  getSession: async () => ({ data: { session: { user } }, error: null }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
} };
export const getRecommendationsFromServer = async () => Array.from({ length: 10 }, (_, i) => row(i + 1));
export const getTagsFromServer = async () => [];
export const sendSwipeToServer = async () => true;
export const getLikedItems = async () => [1, 2, 3, 4].map(id => ({ Clothing: row(id) }));
export const getDislikedItems = async () => [5].map(id => ({ Clothing: row(id) }));
export const getClothingById = async (id: string) => row(Number(id));
export const deleteLikedItem = async () => {};
export const deleteDislikedItem = async () => {};
export const getGraphItems = async (ids: number[]) => ids.map(row);
export const getGraphHistory = async () => ({ liked: new Set([1, 2, 3, 4]), passed: new Set([5]) });
export const getUserCoordinates = async () => ({ x: -1.5, y: 4.8 });
export const loadGenderFilter = async () => null;
export const loadPriceRange = async () => null;
export const loadTagFilter = async () => [];
export const saveGenderFilter = async () => {};
export const savePriceRange = async () => {};
export const saveTagFilter = async () => {};
export const savePriceAlert = async () => {};
export const deletePriceAlert = async () => {};
export const lookupPurchasableItem = async () => { throw new Error('Open Keepers to search for this piece.'); };
export const toAiLookupError = () => ({ code: 'unavailable', message: 'Open Keepers to search for this piece.' });

export const getStyleWrap = async (): Promise<WrapData> => {
  const likes = Array.from({ length: 18 }, (_, index) => {
    const item = row(index + 1);
    return { id: item.item_id, name: item.item_name, imageUrl: item.item_img, itemUrl: item.item_web_listing };
  });
  return {
    likes,
    dislikeIds: ['19', '20', '21', '22', '23', '24'],
    tagsUnavailable: false,
    tags: likes.flatMap((item, index) => [
      { itemId: item.id, name: index < 12 ? 'casual' : 'vintage', category: 'style' },
      { itemId: item.id, name: ['olive', 'brown', 'blue'][index % 3], category: 'color' },
      { itemId: item.id, name: ['jacket', 'sweater', 'jeans'][index % 3], category: 'garment-type' },
      { itemId: item.id, name: 'relaxed', category: 'fit' },
    ]),
  };
};

export const getStylePicksFromServer = async () => [25, 26, 27].map(id => {
  const item = row(id);
  return { id: item.item_id, name: item.item_name, price: item.item_price, imageUrl: item.item_img,
    itemUrl: item.item_web_listing, tags: ['casual', 'relaxed'] };
});
