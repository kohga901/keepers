/**
 * File: termsScroll.ts
 * Description: Pure helpers for tracking how far the user has scrolled through the Terms of Service.
 * Author: Kai Markley
 * Date: 2026-11-28
 */

// How close (in px) to the very bottom counts as "read to the end", so a few pixels of
// bounce or rounding never leave the Accept button locked.
export const TERMS_END_THRESHOLD = 32;

export type ScrollMetrics = {
  offsetY: number;
  viewportHeight: number;
  contentHeight: number;
};

/** Fraction of the document scrolled through, from 0 to 1. Content that fits on screen counts as fully read. */
export function scrollProgress({ offsetY, viewportHeight, contentHeight }: ScrollMetrics): number {
  const scrollable = contentHeight - viewportHeight;
  if (viewportHeight <= 0 || contentHeight <= 0) return 0;
  if (scrollable <= 0) return 1;
  return Math.min(1, Math.max(0, offsetY / scrollable));
}

/** True once the bottom of the viewport is within the threshold of the end of the content. */
export function hasReachedEnd(metrics: ScrollMetrics, threshold = TERMS_END_THRESHOLD): boolean {
  const { offsetY, viewportHeight, contentHeight } = metrics;
  if (viewportHeight <= 0 || contentHeight <= 0) return false;
  return offsetY + viewportHeight >= contentHeight - threshold;
}
