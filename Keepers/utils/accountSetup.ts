/**
 * File: accountSetup.ts
 * Description: Pure functions for the account setup screen that new accounts see right after they agree
 *              to the Terms of Service and their account is created. It picks the feed's gender, price
 *              range and styles, and the app's appearance.
 * Author: Kai Markley
 * Date: 2026-11-30
 */

import type { Tag } from './tagFilter';

// Shown when the server's tag list can't be loaded, so the screen still offers styles. Must stay in
// step with the "style" tags in the database.
export const FALLBACK_STYLES: readonly string[] = [
  'alternative', 'athleisure', 'basics', 'boho', 'business', 'casual', 'formal', 'loungewear',
  'outdoor', 'preppy', 'resort', 'retro', 'streetwear', 'western', 'workwear', 'y2k',
];

// Whether this account still has to go through setup. Only accounts created through the Terms of
// Service flow (which records the accepted version) are asked; accounts from before it are not.
export const needsAccountSetup = (metadata: Record<string, unknown> | null | undefined): boolean =>
  !!metadata?.tos_accepted_version && !metadata?.account_setup_completed;

// The style tags offered on the setup screen, sorted by name, or the fallback list if there are none.
//
// Example:  [{Tag:'retro',Category:'style'}, {Tag:'red',Category:'color'}, {Tag:'boho',Category:'Style'}]
//     →     ['boho', 'retro']
export const styleOptions = (tags: readonly Tag[]): readonly string[] => {
  const styles = tags
    .filter((tag) => tag.Category.toLowerCase() === 'style')
    .map((tag) => tag.Tag)
    .sort((a, b) => a.localeCompare(b));
  return styles.length > 0 ? [...new Set(styles)] : FALLBACK_STYLES;
};

// "Y2K", "Streetwear": style tags are stored in lower case.
export const styleLabel = (style: string): string =>
  style === 'y2k' ? 'Y2K' : style.charAt(0).toUpperCase() + style.slice(1);
