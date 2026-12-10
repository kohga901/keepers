export * from '../../../Keepers/tutorial-site/preview-runtime';
export const THEME_PREFERENCES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
export const useThemePreference = () => ({ preference: 'light', setPreference() {}, isLoaded: true });
export const usePriceAlerts = () => ({
  userId: 'sample', loading: false, error: null, unreadCount: 1,
  refresh: async () => {}, dismissBanner() {},
  alerts: [{ clothes_id: 2, target_price: 40, direction: 'decrease',
    Clothing: { item_name: 'Cable Knit Sweater', item_price: '$48' } }],
  notifications: [{ id: 'sample-update', clothes_id: 1, item_name: 'Olive Canvas Work Jacket',
    price: 54, target_price: 55, direction: 'decrease', read_at: null,
    created_at: new Date(Date.now() - 3600000).toISOString() }],
});
