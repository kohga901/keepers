export * from '../../../Keepers/tutorial-site/preview-data';
export { isSafeLookupUrl } from '../../../Keepers/services/ai/types';
const user = { id: 'sample', email: 'alex@example.com' };
export const supabase = { auth: {
  getUser: async () => ({ data: { user }, error: null }),
  getSession: async () => ({ data: { session: { user } }, error: null }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
} };
export const getTagsFromServer = async () => [
  ...['casual', 'vintage', 'streetwear', 'minimalist'].map(Tag => ({ Tag, Category: 'style' })),
  ...['olive', 'blue', 'brown'].map(Tag => ({ Tag, Category: 'color' })),
  ...['jacket', 'sweater', 'jeans'].map(Tag => ({ Tag, Category: 'garment-type' })),
];
export const getEmailNotificationsEnabled = async () => true;
export const setEmailNotificationsEnabled = async () => {};
export const fetchMyItemRequests = async () => ({ requests: [], error: null });
export const clearHistoryOnServer = async () => null;
export const markPriceNotificationsRead = async () => {};
export const clearPriceNotifications = async () => {};
export const lookupPurchasableItem = async () => ({
  provider: 'catalog', model: 'none', listings: [], sources: [],
  identifiedItem: { name: 'Olive Canvas Work Jacket', brand: 'unknown', category: 'jacket', colors: [], identifiers: [] },
  searchSummary: 'Marketplace searches use only the catalog item name. No image identification or listing verification was performed.',
  searchLinks: [
    { marketplace: 'Google Shopping', title: 'Search Google Shopping', query: 'Olive Canvas Work Jacket', url: 'https://www.google.com/search?tbm=shop&q=Olive+Canvas+Work+Jacket' },
    { marketplace: 'eBay', title: 'Search eBay', query: 'Olive Canvas Work Jacket', url: 'https://www.ebay.com/sch/i.html?_nkw=Olive+Canvas+Work+Jacket' },
    { marketplace: 'Poshmark', title: 'Search Poshmark', query: 'Olive Canvas Work Jacket', url: 'https://poshmark.com/search?query=Olive+Canvas+Work+Jacket' },
  ],
});
