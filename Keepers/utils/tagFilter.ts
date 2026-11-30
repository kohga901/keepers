/**
 * File: tagFilter.ts
 * Description: Pure functions for the swiper's tag filter. Nothing here touches state, the network or
 *              the UI, so every function returns the same output for the same input and never mutates
 *              its arguments.
 * Author: Derek Tinoco
 * Date: 2026-10-19
 */

import type { GenderFilter } from './genderFilter';
import { samePriceRange, type PriceRange } from './priceRange';

export type Tag = {
  Tag: string;
  Category: string;
};

export type TagGroup = {
  category: string;
  tags: readonly Tag[];
};

// Adds the tag to the selection if it is missing, removes it if it is there.
export const toggleTag = (selected: readonly string[], tag: string): readonly string[] =>
  selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag];

// Orders tags by category, then by name, so each category's tags sit together in the list.
// `||` falls through to the name comparison only when the categories are equal (compare returns 0).
const byCategoryThenName = (a: Tag, b: Tag): number =>
  a.Category.localeCompare(b.Category) || a.Tag.localeCompare(b.Tag);

// Groups tags by category. Groups and the tags inside them are sorted by name.
//
// Example:  [{Tag:'red',Category:'color'}, {Tag:'slim',Category:'fit'}, {Tag:'blue',Category:'color'}]
//     →     [{category:'color', tags:[blue, red]}, {category:'fit', tags:[slim]}]
//
// The idea: sort once so every category forms one unbroken run, then
//   1. keep only the first tag of each run (the one whose category differs from the tag before it), and
//   2. for each of those, collect the tags that share its category.
// Nothing is mutated and no group is rebuilt per tag (the old version copied the whole group each time).
export const groupByCategory = (tags: readonly Tag[]): readonly TagGroup[] => {
  // Copy before sorting, because sort() changes the array it is called on.
  const sorted = [...tags].sort(byCategoryThenName);

  return sorted
    // i === 0 is the very first tag, which always starts a group. After that, a tag starts a
    // new group exactly when its category differs from the previous tag's.
    .filter((tag, i) => i === 0 || tag.Category !== sorted[i - 1].Category)
    .map((first) => ({
      category: first.Category,
      tags: sorted.filter((tag) => tag.Category === first.Category),
    }));
};

// Categories shown first in the filter sheet, right below Gender, in this order. The rest follow by name.
export const PINNED_CATEGORIES: readonly string[] = ['style'];

// Moves the pinned categories to the front, keeping every other group in its existing order.
// Category names are matched without regard to case. Nothing is mutated.
//
// Example:  [color, fit, style]  →  [style, color, fit]
export const pinCategories = (
  groups: readonly TagGroup[],
  pinned: readonly string[] = PINNED_CATEGORIES,
): readonly TagGroup[] => {
  const rank = (group: TagGroup) => {
    const i = pinned.findIndex((name) => name.toLowerCase() === group.category.toLowerCase());
    return i === -1 ? pinned.length : i;
  };
  // sort() is stable, so groups with the same rank keep their order.
  return [...groups].sort((a, b) => rank(a) - rank(b));
};

// The tag groups that start open when the filter sheet opens: the pinned ones (Style), plus any
// group that already has a picked tag, so a choice is never hidden. Every other group starts folded.
export const initiallyOpenCategories = (
  groups: readonly TagGroup[],
  selected: readonly string[],
  pinned: readonly string[] = PINNED_CATEGORIES,
): readonly string[] =>
  groups
    .filter(({ category, tags }) =>
      pinned.some((name) => name.toLowerCase() === category.toLowerCase()) ||
      tags.some(({ Tag }) => selected.includes(Tag)))
    .map(({ category }) => category);

// How many of a group's tags are picked, for the count on a folded group's header.
export const selectedInGroup = (group: TagGroup, selected: readonly string[]): number =>
  group.tags.filter(({ Tag }) => selected.includes(Tag)).length;

// Two selections are the same filter if they hold the same tags, in any order.
export const sameSelection = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((tag) => b.includes(tag));

// Everything the swiper's filter sheet picks: tags (alternatives within a category), a strict gender
// and a price range (null for any price).
export type FeedFilter = {
  tags: readonly string[];
  gender: GenderFilter;
  price?: PriceRange | null;
};

export const NO_FILTER: FeedFilter = { tags: [], gender: null, price: null };

// Two filters are the same if they pick the same gender, the same price range and the same tags, in any order.
export const sameFilter = (a: FeedFilter, b: FeedFilter): boolean =>
  a.gender === b.gender && samePriceRange(a.price, b.price) && sameSelection(a.tags, b.tags);

// How many choices the filter holds, for the badge on the filter button. A gender counts as one, and so does a price range.
export const activeFilterCount = (filter: FeedFilter): number =>
  filter.tags.length + (filter.gender === null ? 0 : 1) + (filter.price ? 1 : 0);

// What the deck should say when it has no cards left.
export const emptyDeckMessage = (filterActive: boolean, loadFailed: boolean): string =>
  loadFailed
    ? "We still couldn't load more items. Check your connection and try again."
    : filterActive
      ? 'No more items match these filters. Try removing some, or tap refresh.'
      : "You're swiping faster than we can keep up! Tap refresh to load more items.";
