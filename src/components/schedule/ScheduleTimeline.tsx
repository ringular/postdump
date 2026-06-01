/**
 * ScheduleTimeline — Vertical timeline of scheduled posts for a given date.
 *
 * Layout per row:
 *   LEFT column (fixed ~56px) : time (e.g. "9:00 AM") + short date label
 *   Vertical line connector
 *   RIGHT column (flex)       : post card (platform badge, body preview, status)
 *
 * Tap a slot to open the SlotDetailSheet.
 * Scrolls vertically inside the parent. Shows an EmptyState when nothing
 * is scheduled for the selected day.
 */

import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { DoubleBezelCard } from '@/components/ui/DoubleBezelCard';
import { LinkedInLogo } from '@/components/icons/LinkedInLogo';
import { XLogo } from '@/components/icons/XLogo';
import { CalendarBlank, Clock } from 'phosphor-react-native';
import { SlotDetailSheet } from './SlotDetailSheet';
import * as Haptics from 'expo-haptics';
import type { ScheduleSlot } from '@/store/slices/schedulesSlice';

function formatTime(isoString: string): string {
  const d = new Date(isoString);
  const h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

function formatShortDate(isoString: string): string {
  const d = new Date(isoString);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

function statusColor(status: string, theme: any): string {
  switch (status) {
    case 'queued':
      return theme.colours.text.warning;
    case 'published':
      return theme.colours.text.success;
    case 'failed':
      return theme.colours.text.tertiary;
    case 'cancelled':
      return theme.colours.text.tertiary;
    default:
      return theme.colours.text.secondary;
  }
}

interface ScheduleTimelineProps {
  slots: ScheduleSlot[];
  isLoading?: boolean;
  onReschedule: (slotId: string, scheduledAt: string) => void;
  onPostNow: (slotId: string) => void;
  onUnapprove: (draftId: string) => void;
  onDelete: (slotId: string) => void;
  onEdited: () => void;
}

export function ScheduleTimeline({
  slots,
  isLoading,
  onReschedule,
  onPostNow,
  onUnapprove,
  onDelete,
  onEdited,
}: ScheduleTimelineProps) {
  const { theme } = useTheme();
  const [selectedSlot, setSelectedSlot] = useState<ScheduleSlot | null>(null);

  const handleSlotTap = useCallback((slot: ScheduleSlot) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSlot(slot);
  }, []);

  const handleCloseSheet = useCallback(() => {
    setSelectedSlot(null);
  }, []);

  // Sort by time ascending
  const sorted = [...slots].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );

  if (!isLoading && sorted.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <CalendarBlank size={40} color={theme.colours.text.tertiary} weight="duotone" />
        <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginTop: spacing.sm, textAlign: 'center' }]}>
          Nothing scheduled for this day
        </Text>
        <Text style={[textStyles.bodySm, { color: theme.colours.text.tertiary, marginTop: spacing.xxs, textAlign: 'center' }]}>
          Approve drafts to see them queued here.
        </Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {sorted.map((slot, idx) => {
          const isLast = idx === sorted.length - 1;
          const platformIcon =
            slot.platform === 'linkedin' ? (
              <LinkedInLogo size={14} color={theme.platform.linkedin} />
            ) : (
              <XLogo size={12} color={theme.colours.text.primary} />
            );
          const platformColor =
            slot.platform === 'linkedin' ? theme.platform.linkedin : theme.colours.text.primary;

          return (
            <Pressable key={slot.id} onPress={() => handleSlotTap(slot)}>
              <View style={styles.row}>
                {/* LEFT — time column (narrower) */}
                <View style={styles.timeColumn}>
                  <Text
                    style={[
                      textStyles.label,
                      {
                        color: theme.colours.text.primary,
                        fontFamily: theme.typography.family.bodySemi,
                      },
                    ]}>
                    {formatTime(slot.scheduledAt)}
                  </Text>
                  <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
                    {formatShortDate(slot.scheduledAt)}
                  </Text>
                </View>

                {/* CENTER — timeline connector */}
                <View style={styles.connector}>
                  <View
                    style={[
                      styles.connectorDot,
                      { backgroundColor: platformColor, borderColor: theme.colours.background.primary },
                    ]}
                  />
                  {!isLast && (
                    <View
                      style={[styles.connectorLine, { backgroundColor: theme.colours.border.default }]}
                    />
                  )}
                </View>

                {/* RIGHT — post card */}
                <View style={styles.cardColumn}>
                  <DoubleBezelCard size="sm" shadowLevel="xs">
                    {/* Platform badge + status */}
                    <View style={styles.cardHeader}>
                      <View style={[styles.platformBadge, { backgroundColor: platformColor + '14' }]}>
                        {platformIcon}
                        <Text
                          style={[
                            textStyles.caption,
                            {
                              color: platformColor,
                              fontFamily: theme.typography.family.bodySemi,
                              marginLeft: 4,
                            },
                          ]}>
                          {slot.platform === 'linkedin' ? 'LinkedIn' : 'X'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusColor(slot.status, theme) + '18' },
                        ]}>
                        <Text
                          style={[textStyles.micro, { color: statusColor(slot.status, theme) }]}>
                          {slot.status.toUpperCase()}
                        </Text>
                      </View>
                    </View>

                    {/* Post preview */}
                    {slot.draft?.content ? (
                      <Text
                        style={[
                          textStyles.bodySm,
                          { color: theme.colours.text.primary, marginTop: spacing.xs },
                        ]}
                        numberOfLines={3}>
                        {slot.draft.content}
                      </Text>
                    ) : (
                      <View style={[styles.draftPlaceholder, { borderColor: theme.colours.border.subtle }]}>
                        <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
                          Draft #{slot.draftId.slice(0, 8)}
                        </Text>
                      </View>
                    )}
                  </DoubleBezelCard>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Slot detail sheet */}
      {selectedSlot && (
        <SlotDetailSheet
          visible={true}
          slot={selectedSlot}
          onClose={handleCloseSheet}
          onReschedule={onReschedule}
          onPostNow={onPostNow}
          onUnapprove={onUnapprove}
          onDelete={onDelete}
          onEdited={onEdited}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing['4xl'],
  },
  row: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    minHeight: 80,
  },
  timeColumn: {
    width: 56,
    alignItems: 'flex-end',
    paddingTop: spacing.sm,
    paddingRight: spacing.sm,
  },
  connector: {
    width: 24,
    alignItems: 'center',
  },
  connectorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    marginTop: spacing.sm + 2,
  },
  connectorLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  cardColumn: {
    flex: 1,
    paddingLeft: spacing.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  platformBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  draftPlaceholder: {
    marginTop: spacing.xs,
    padding: spacing.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
});
