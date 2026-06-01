/**
 * Schedule Screen — Calendar + Timeline layout
 *
 * Two-row layout:
 *   Row 1 (fixed): DateStrip — horizontal 7-day scroll, select a date
 *   Row 2 (flex) : ScheduleTimeline — vertical scroll of scheduled posts
 *
 * Syncs config + slots from backend on mount. Auto-saves config changes
 * with 800ms debounce.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store';
import { useTheme, textStyles, spacing, borderRadius, brand } from '@/theme';
import { DateStrip } from '@/components/schedule/DateStrip';
import { ScheduleTimeline } from '@/components/schedule/ScheduleTimeline';
import { cancelSlot } from '@/api/services/schedule';
import { CalendarBlank } from 'phosphor-react-native';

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

export default function ScheduleTabScreen() {
  const { theme } = useTheme();
  const userId = useAppStore((s) => s.userId);
  const syncConfig = useAppStore((s) => s.syncConfig);
  const saveConfig = useAppStore((s) => s.saveConfig);
  const fetchSlots = useAppStore((s) => s.fetchSlots);
  const upcomingSlots = useAppStore((s) => s.upcomingSlots);
  const schedules = useAppStore((s) => s.schedules);
  const isLoading = useAppStore((s) => s.isLoading);
  const rescheduleSlot = useAppStore((s) => s.rescheduleSlot);
  const unapproveDraftFromSlot = useAppStore((s) => s.unapproveDraftFromSlot);
  const scheduleDraft = useAppStore((s) => s.scheduleDraft);

  const [selectedDate, setSelectedDate] = useState(() => new Date());

  // Sync schedule config + slots from backend on mount.
  // Set skipNextRebalance so the debounce effect doesn't fire just because
  // config was loaded from the backend (only user changes should trigger rebalance).
  useEffect(() => {
    if (userId) {
      skipNextRebalance.current = true;
      syncConfig(userId);
      fetchSlots(userId);
    }
  }, [userId]);

  // Auto-save config changes (debounced 800ms) + rebalance upcoming slots.
  // Skip on initial mount AND skip when config was just synced from backend —
  // only rebalance when the USER actually changes schedule settings.
  const rebalanceSchedule = useAppStore((s) => s.rebalanceSchedule);
  const isFirstRender = useRef(true);
  const skipNextRebalance = useRef(false);

  useEffect(() => {
    if (!userId) return;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (skipNextRebalance.current) {
      skipNextRebalance.current = false;
      return;
    }
    const t = setTimeout(() => {
      saveConfig(userId, 'linkedin');
      saveConfig(userId, 'x');
      rebalanceSchedule(userId, 'linkedin');
      rebalanceSchedule(userId, 'x');
    }, 800);
    return () => clearTimeout(t);
  }, [schedules.linkedin, schedules.x, userId]);

  // Dates that have scheduled posts, with counts
  const datePostCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const slot of upcomingSlots) {
      const key = toDateKey(new Date(slot.scheduledAt));
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [upcomingSlots]);

  // Filter slots for the selected day
  const slotsForDay = useMemo(() => {
    return upcomingSlots.filter((slot) => {
      const slotDate = new Date(slot.scheduledAt);
      return isSameDay(slotDate, selectedDate);
    });
  }, [upcomingSlots, selectedDate]);

  const handleSelectDate = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleJumpToday = useCallback(() => {
    setSelectedDate(new Date());
  }, []);

  // ── Slot actions ──
  const handleReschedule = useCallback(
    (slotId: string, scheduledAt: string) => {
      if (userId) rescheduleSlot(slotId, scheduledAt);
    },
    [userId, rescheduleSlot],
  );

  const handlePostNow = useCallback(
    (slotId: string) => {
      const now = new Date().toISOString();
      if (userId) rescheduleSlot(slotId, now);
    },
    [userId, rescheduleSlot],
  );

  const handleUnapprove = useCallback(
    (draftId: string) => {
      if (userId) unapproveDraftFromSlot(userId, draftId);
    },
    [userId, unapproveDraftFromSlot],
  );

  const handleDelete = useCallback(
    async (slotId: string) => {
      if (!userId) return;
      const slot = upcomingSlots.find((s) => s.id === slotId);
      const platform = (slot?.platform || 'linkedin') as 'linkedin' | 'x';
      await cancelSlot(slotId);
      await rebalanceSchedule(userId, platform);
      await fetchSlots(userId);
    },
    [userId, upcomingSlots, rebalanceSchedule, fetchSlots],
  );

  const handleEdited = useCallback(() => {
    if (userId) fetchSlots(userId);
  }, [userId, fetchSlots]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      {/* Header navbar: title + date badge */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>Schedule</Text>
          <Text style={[textStyles.bodySm, { color: theme.colours.text.secondary }]}>
            {isLoading ? 'Loading schedule...' : `${upcomingSlots.length} upcoming post${upcomingSlots.length === 1 ? '' : 's'}`}
          </Text>
        </View>
        {/* Calendar icon with today's date — always highlighted coral as a "Jump to Today" CTA */}
        <Pressable
          onPress={handleJumpToday}
          style={[styles.dateBadge, { backgroundColor: theme.colours.surface.secondary, borderColor: theme.colours.border.default }]}>
          <CalendarBlank size={18} color={brand.coral} weight="duotone" />
          <Text style={[styles.dateBadgeText, { color: brand.coral }]}>
            {new Date().getDate()}
          </Text>
        </Pressable>
      </View>

      {/* Row 1 — DateStrip (fixed) */}
      <View style={[styles.dateStripContainer, { borderBottomColor: theme.colours.border.subtle }]}>
        <DateStrip
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          datePostCounts={datePostCounts}
        />
      </View>

      {/* Row 2 — Timeline (flex, scrollable) */}
      <ScheduleTimeline
        slots={slotsForDay}
        isLoading={isLoading}
        onReschedule={handleReschedule}
        onPostNow={handlePostNow}
        onUnapprove={handleUnapprove}
        onDelete={handleDelete}
        onEdited={handleEdited}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
  },
  dateBadgeText: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  dateStripContainer: {
    borderBottomWidth: 1,
  },
});