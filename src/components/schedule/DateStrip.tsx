/**
 * DateStrip — 7-day horizontal scroller for picking a schedule date.
 *
 * Top row: Monogram + month/year label
 * Bottom row: 7 day cells with day name, date number, and post count badge.
 * Tapping a cell selects that date. Scrolling reveals adjacent weeks.
 *
 * Props:
 *   selectedDate   — currently selected Date
 *   onSelectDate   — callback when user taps a day
 *   datePostCounts — Map<"YYYY-MM-DD", count> of scheduled posts per date
 */

import React, { useCallback, useEffect, useRef } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useTheme, textStyles, spacing, borderRadius, brand } from '@/theme';

// Helpers
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// Build an infinite-ish list of date objects centered on today.
// We'll use a flatlist with initialScrollIndex to start near "today."
const TOTAL_DAYS = 365; // ~1 year in each direction (730 total)
const ORIGIN_OFFSET = TOTAL_DAYS / 2;

function buildDateList(center: Date) {
  const days: Date[] = [];
  for (let i = -ORIGIN_OFFSET; i < ORIGIN_OFFSET; i++) {
    const d = new Date(center);
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
}

interface DateStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  datePostCounts: Map<string, number>;
}

export function DateStrip({ selectedDate, onSelectDate, datePostCounts }: DateStripProps) {
  const { theme } = useTheme();
  const flatListRef = useRef<FlatList<Date>>(null);
  const dates = React.useMemo(() => buildDateList(new Date()), []);
  const now = new Date();

  // Find the index of today so we can start there
  const todayIndex = dates.findIndex((d) => isSameDay(d, now));
  const initialIndex = todayIndex >= 0 ? todayIndex : ORIGIN_OFFSET;

  // Selected index
  const selectedIndex = dates.findIndex((d) => isSameDay(d, selectedDate));

  // Deferred scroll to selected date (avoids jitter on initial mount where
  // initialScrollIndex and this useEffect would fight over scroll position).
  const didMount = useRef(false);
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return; // initialScrollIndex handles first paint
    }
    if (selectedIndex >= 0 && flatListRef.current) {
      // Use scrollToOffset for reliable centering (scrollToIndex can fail
      // subtly with getItemLayout if index not yet measured)
      const targetOffset = Math.max(
        0,
        selectedIndex * DAY_CELL_WIDTH - (styles.dayCell.width == null ? 0 : 0),
      );
      flatListRef.current.scrollToOffset({
        offset: selectedIndex * DAY_CELL_WIDTH - (DAY_CELL_WIDTH * 3),
        animated: true,
      });
    }
  }, [selectedIndex]);

  const renderDay = useCallback(
    ({ item: date, index }: { item: Date; index: number }) => {
      const isSelected = isSameDay(date, selectedDate);
      // Do NOT highlight "today" — only the actual selected day highlights
      const isPast = date < new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dateKey = toDateKey(date);
      const count = datePostCounts.get(dateKey) || 0;

      return (
        <Pressable
          onPress={() => onSelectDate(date)}
          style={[
            styles.dayCell,
            isSelected && {
              backgroundColor: brand.coral + '10', // elegant tint, not opaque
            },
          ]}>
          {/* Day name */}
          <Text
            style={[
              textStyles.caption,
              {
                color: isSelected ? brand.coral : theme.colours.text.tertiary,
                fontFamily: theme.typography.family.bodySemi,
              },
            ]}>
            {DAYS[date.getDay()]}
          </Text>

          {/* Date number */}
          <View style={styles.dateNumberContainer}>
            <Text
              style={[
                textStyles.h4,
                {
                  color: isSelected
                    ? brand.coral
                    : isPast
                      ? theme.colours.text.tertiary
                      : theme.colours.text.primary,
                },
              ]}>
              {date.getDate()}
            </Text>

            {/* Post count badge */}
            {count > 0 && (
              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: isSelected ? brand.coral : theme.colours.text.tertiary + '30',
                  },
                ]}>
                <Text
                  style={[
                    textStyles.micro,
                    {
                      color: isSelected ? '#FFFFFF' : theme.colours.text.secondary,
                      fontFamily: theme.typography.family.bodySemi,
                    },
                  ]}>
                  {count}
                </Text>
              </View>
            )}
          </View>

          {/* Selection underline */}
          {isSelected && <View style={[styles.selectionBar, { backgroundColor: brand.coral }]} />}
        </Pressable>
      );
    },
    [selectedDate, theme, datePostCounts, onSelectDate],
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colours.background.primary }]}>
      <FlatList
        ref={flatListRef}
        data={dates}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, idx) => idx.toString()}
        renderItem={renderDay}
        initialScrollIndex={initialIndex}
        getItemLayout={(_, index) => ({
          length: DAY_CELL_WIDTH,
          offset: DAY_CELL_WIDTH * index,
          index,
        })}
        contentContainerStyle={{ paddingHorizontal: spacing.md }}
        onScrollToIndexFailed={(info) => {
          // Fallback: just scroll to a nearby position
          flatListRef.current?.scrollToOffset({
            offset: info.index * DAY_CELL_WIDTH,
            animated: true,
          });
        }}
        windowSize={31}
        maxToRenderPerBatch={31}
      />
    </View>
  );
}

const DAY_CELL_WIDTH = 56;

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
  },
  dayCell: {
    width: DAY_CELL_WIDTH,
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
  },
  dateNumberContainer: {
    position: 'relative',
    marginTop: 2,
    alignItems: 'center',
  },
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -16,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionBar: {
    width: 24,
    height: 3,
    borderRadius: 2,
    marginTop: 4,
  },
});