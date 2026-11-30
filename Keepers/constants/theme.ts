/**
 *File: theme.ts
 *Description: Defines the AppTheme type and exports light and dark theme objects for use in the app.
 *Author: Kai Markley
  *Date: 2026-04-18
*/

export type AppTheme = {
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  border: string;
  primary: string;
  tabBg: string;
  tabActive: string;
  tabInactive: string;
  tabBarBg: string;
  tabBarActive: string;
  tabBarInactive: string;
  headerBg: string;
  headerText: string;
  accentGold: string;
  accentBrown: string;
  // Fill for solid buttons with white text. Stays dark green in both modes, unlike `text`.
  emphasis: string;
  // Body text that needs more contrast than `mutedText`.
  secondaryText: string;
  // Light tints for highlighted rows, chips and icon circles.
  subtleBg: string;
  chipBg: string;
  warningBg: string;
  warningText: string;
  danger: string;
};

// Palette: sage #6D9773, dark green #1E6B4C (brightened from source #0C3B2E), brown #B46617, gold #FFBA00, white.
export const lightTheme: AppTheme = {
  background: '#F2EBDD',
  surface: '#FFFFFF',
  text: '#1E6B4C',
  mutedText: '#6D9773',
  border: '#D9E2DC',
  primary: '#6D9773',
  tabBg: '#FFFFFF',
  tabActive: '#1E6B4C',
  tabInactive: '#7E9787',
  tabBarBg: '#6D9773',
  tabBarActive: '#FFFFFF',
  tabBarInactive: 'rgba(255,255,255,0.6)',
  headerBg: '#6D9773',
  headerText: '#FFFFFF',
  accentGold: '#FFBA00',
  accentBrown: '#B46617',
  emphasis: '#1E6B4C',
  secondaryText: '#526B5C',
  subtleBg: '#F0F6EF',
  chipBg: '#DFEBDE',
  warningBg: '#FAEBD9',
  warningText: '#925014',
  danger: '#9B341C',
};

// Same palette on a deep green base (#0C3B2E): light text, dark surfaces, accents lifted for contrast.
export const darkTheme: AppTheme = {
  background: '#0F1A16',
  surface: '#18261F',
  text: '#E3EEE6',
  mutedText: '#8FB59A',
  border: '#2B3E34',
  primary: '#6D9773',
  tabBg: '#18261F',
  tabActive: '#E3EEE6',
  tabInactive: '#7E9787',
  tabBarBg: '#0C3B2E',
  tabBarActive: '#FFFFFF',
  tabBarInactive: 'rgba(255,255,255,0.6)',
  headerBg: '#0C3B2E',
  headerText: '#FFFFFF',
  accentGold: '#FFBA00',
  accentBrown: '#E0954A',
  emphasis: '#2E7D5B',
  secondaryText: '#A7C2AF',
  subtleBg: '#1E2F27',
  chipBg: '#27402F',
  warningBg: '#3B2A18',
  warningText: '#E9A462',
  danger: '#F08A70',
};
