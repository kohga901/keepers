/**
 * File: TagFilter.tsx
 * Description: Filter button (shown in the header) and filter sheet for the swiper. The sheet picks a
 *              gender (Any / Men / Women), a price range (two-knob slider, see PriceRangeSlider) and
 *              tags. It edits a draft and reports it through `onChange` once, when it closes, so
 *              changing several choices costs one reload of the feed instead of one per choice. Tag groups fold from their header to keep the sheet short:
 *              Style and any group with a picked tag start open, the rest start folded.
 * Author: Derek Tinoco
 * Date: 2026-10-19
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAppTheme } from '../hooks/useAppTheme';
import { GENDER_OPTIONS } from '../utils/genderFilter';
import {
  activeFilterCount,
  groupByCategory,
  initiallyOpenCategories,
  NO_FILTER,
  pinCategories,
  selectedInGroup,
  toggleTag,
  type FeedFilter,
  type Tag,
} from '../utils/tagFilter';
import { PriceRangeSlider } from './PriceRangeSlider';
import { Text } from './Text';

type Props = {
  tags: readonly Tag[];
  filter: FeedFilter;
  onChange: (filter: FeedFilter) => void;
};

export const TagFilter: React.FC<Props> = ({ tags, filter, onChange }) => {
  const { theme } = useAppTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FeedFilter>(filter);
  // Tag groups currently unfolded. Reset each time the sheet opens (see initiallyOpenCategories).
  const [expanded, setExpanded] = useState<readonly string[]>([]);

  const groups = pinCategories(groupByCategory(tags));

  const openSheet = () => {
    setDraft(filter);
    setExpanded(initiallyOpenCategories(groups, filter.tags));
    setOpen(true);
  };
  const commit = () => {
    setOpen(false);
    onChange(draft);
  };

  const count = activeFilterCount(filter);
  const draftIsEmpty = activeFilterCount(draft) === 0;

  return (
    <>
      <Pressable
        accessibilityLabel="Filter items"
        accessibilityRole="button"
        onPress={openSheet}
        style={[styles.button, { backgroundColor: theme.tabBg, borderColor: theme.border }]}
      >
        <Ionicons name="filter" size={20} color={theme.tabActive} />
        {count > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.primary }]}>
            <Text style={styles.badgeText}>{count}</Text>
          </View>
        )}
      </Pressable>

      <Modal animationType="slide" transparent visible={open} onRequestClose={commit}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: theme.tabBg }]}>
            <View style={styles.header}>
              <Text style={styles.title}>Filter items</Text>
              <Pressable accessibilityRole="button" onPress={() => setDraft(NO_FILTER)} disabled={draftIsEmpty}>
                <Text style={[styles.clear, { color: theme.primary }, draftIsEmpty && styles.disabled]}>
                  Clear
                </Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.group}>
                <Text style={[styles.groupTitle, { color: theme.mutedText }]}>Gender</Text>
                <View
                  accessibilityRole="radiogroup"
                  style={[styles.segments, { borderColor: theme.primary }]}
                >
                  {GENDER_OPTIONS.map(({ value, label }, i) => {
                    const isOn = draft.gender === value;
                    return (
                      <Pressable
                        key={label}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isOn }}
                        onPress={() => setDraft({ ...draft, gender: value })}
                        style={[
                          styles.segment,
                          i > 0 && { borderLeftWidth: 1, borderLeftColor: theme.primary },
                          isOn && { backgroundColor: theme.primary },
                        ]}
                      >
                        <Text style={[styles.chipText, { color: isOn ? '#FFFFFF' : theme.primary }]}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={[styles.hint, { color: theme.mutedText }]}>Unisex pieces show under both.</Text>
              </View>

              <View style={styles.group}>
                <Text style={[styles.groupTitle, { color: theme.mutedText }]}>Price</Text>
                <PriceRangeSlider value={draft.price} onChange={(price) => setDraft((d) => ({ ...d, price }))} />
                {/* Always laid out, so the sheet doesn't grow (and move the knob under your finger) when a range is first set. */}
                <Text style={[styles.hint, { color: theme.mutedText, opacity: draft.price ? 1 : 0 }]}>
                  Pieces without a listed price are hidden.
                </Text>
              </View>

              {tags.length === 0 && <Text style={{ color: theme.mutedText }}>No other filters available.</Text>}
              {groups.map((group) => {
                const { category, tags: members } = group;
                const isExpanded = expanded.includes(category);
                const picked = selectedInGroup(group, draft.tags);
                return (
                  <View key={category} style={styles.group}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${category}${picked > 0 ? `, ${picked} selected` : ''}`}
                      accessibilityState={{ expanded: isExpanded }}
                      onPress={() => setExpanded(toggleTag(expanded, category))}
                      style={styles.groupHeader}
                    >
                      <Text style={[styles.groupTitle, { color: theme.mutedText }]}>{category}</Text>
                      {picked > 0 && (
                        <View style={[styles.groupCount, { backgroundColor: theme.primary }]}>
                          <Text style={styles.badgeText}>{picked}</Text>
                        </View>
                      )}
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={theme.mutedText}
                        style={styles.chevron}
                      />
                    </Pressable>
                    {isExpanded && <View style={styles.chips}>
                      {members.map(({ Tag: tag }) => {
                        const isOn = draft.tags.includes(tag);
                        return (
                          <Pressable
                            key={tag}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isOn }}
                            onPress={() => setDraft({ ...draft, tags: toggleTag(draft.tags, tag) })}
                            style={[
                              styles.chip,
                              { borderColor: theme.primary },
                              isOn && { backgroundColor: theme.primary },
                            ]}
                          >
                            <Text style={[styles.chipText, { color: isOn ? '#FFFFFF' : theme.primary }]}>{tag}</Text>
                          </Pressable>
                        );
                      })}
                    </View>}
                  </View>
                );
              })}
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              onPress={commit}
              style={[styles.done, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '75%', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700' },
  clear: { fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.4 },
  group: { marginBottom: 16, gap: 8 },
  groupTitle: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  groupCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: { marginLeft: 'auto' },
  segments: { flexDirection: 'row', borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  hint: { fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 14, fontWeight: '600' },
  done: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  doneText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
