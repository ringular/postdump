import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  Switch,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAppStore } from '@/store';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { ArrowLeft, Minus, Plus, CaretRight } from 'phosphor-react-native';
import * as Haptics from 'expo-haptics';
import { setPauseStatus } from '@/api/services/schedule';

const INTERVALS = [
  { key: 'daily' as const, label: 'Daily' },
  { key: 'weekly' as const, label: 'Weekly' },
  { key: 'monthly' as const, label: 'Monthly' },
];

function freqLabel(interval: string, freq: number): string {
  const noun = interval === 'daily' ? 'day' : interval === 'weekly' ? 'week' : 'month';
  return `${freq} posts per ${noun}`;
}

export default function ScheduleScreen() {
  const { theme } = useTheme();
  const schedules = useAppStore((s) => s.schedules);
  const setInterval = useAppStore((s) => s.setInterval);
  const setFrequency = useAppStore((s) => s.setFrequency);
  const isPaused = useAppStore((s) => s.isPaused);
  const setPaused = useAppStore((s) => s.setPaused);
  const userId = useAppStore((s) => s.userId);
  const rebalanceSchedule = useAppStore((s) => s.rebalanceSchedule);

  const [togglingPause, setTogglingPause] = useState(false);

  const handleTogglePause = useCallback(
    async (val: boolean) => {
      if (!userId) return;
      setTogglingPause(true);
      try {
        await setPauseStatus(userId, val);
        setPaused(val);
        // On resume, rebalance to fill missed slots
        if (!val) {
          await Promise.all([
            rebalanceSchedule(userId, 'linkedin'),
            rebalanceSchedule(userId, 'x'),
          ]);
        }
      } catch (err: any) {
        console.warn('[killswitch] toggle failed:', err.message);
      } finally {
        setTogglingPause(false);
      }
    },
    [userId, setPaused, rebalanceSchedule],
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
            hitSlop={10}>
            <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
          </Pressable>
          <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
            Posting Schedule
          </Text>
        </View>

        <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginBottom: spacing.xl }]}>
          How often should PostDump queue content for each platform?
        </Text>

        {/* Auto-posting toggle */}
        <View style={[styles.pauseCard, { backgroundColor: theme.colours.surface.secondary }]}>
          <View style={styles.pauseRow}>
            <View style={{ flex: 1 }}>
              <Text style={[textStyles.h5, { color: theme.colours.text.primary }]}>
                Auto-Posting
              </Text>
              <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginTop: 2 }]}>
                {isPaused ? 'Paused — no posts will go out' : 'Active — scheduled posts will publish'}
              </Text>
            </View>
            {togglingPause ? (
              <ActivityIndicator size="small" color={theme.colours.text.secondary} />
            ) : (
              <Switch
                value={isPaused}
                onValueChange={handleTogglePause}
                trackColor={{ false: theme.colours.border.default, true: '#e74c3c40' }}
                thumbColor={isPaused ? '#e74c3c' : theme.colours.text.primary}
              />
            )}
          </View>
        </View>

        {/* LinkedIn */}
        <PlatformSchedule
          label="LinkedIn"
          color={theme.platform.linkedin}
          config={schedules.linkedin}
          onSetInterval={(i) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setInterval('linkedin', i);
          }}
          onChangeFreq={(delta) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setFrequency('linkedin', schedules.linkedin.frequency + delta);
          }}
          theme={theme}
        />

        {/* X / Twitter */}
        <PlatformSchedule
          label="X / Twitter"
          color={theme.platform.x}
          config={schedules.x}
          onSetInterval={(i) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setInterval('x', i);
          }}
          onChangeFreq={(delta) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setFrequency('x', schedules.x.frequency + delta);
          }}
          theme={theme}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function PlatformSchedule({
  label,
  color,
  config,
  onSetInterval,
  onChangeFreq,
  theme,
}: {
  label: string;
  color: string;
  config: { interval: string; frequency: number; timezone: string };
  onSetInterval: (i: 'daily' | 'weekly' | 'monthly') => void;
  onChangeFreq: (delta: number) => void;
  theme: any;
}) {
  return (
    <View style={[styles.card, { backgroundColor: theme.colours.surface.secondary }]}>
      {/* Platform header */}
      <View style={styles.cardHeader}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={[textStyles.h4, { color: theme.colours.text.primary, flex: 1 }]}>{label}</Text>
        <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
          {config.timezone}
        </Text>
      </View>

      {/* Interval selector */}
      <Text style={[textStyles.label, { color: theme.colours.text.secondary, marginTop: spacing.md }]}>
        Interval
      </Text>
      <View style={styles.intervalRow}>
        {INTERVALS.map((int) => {
          const active = config.interval === int.key;
          return (
            <Pressable
              key={int.key}
              onPress={() => onSetInterval(int.key)}
              style={[
                styles.intervalChip,
                {
                  backgroundColor: active ? color : theme.colours.background.primary,
                  borderColor: active ? color : theme.colours.border.default,
                },
              ]}>
              <Text
                style={[
                  textStyles.bodySm,
                  {
                    color: active ? '#fff' : theme.colours.text.secondary,
                    fontFamily: active ? theme.typography.family.bodySemi : theme.typography.family.body,
                  },
                ]}>
                {int.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Frequency */}
      <Text style={[textStyles.label, { color: theme.colours.text.secondary, marginTop: spacing.lg }]}>
        Frequency
      </Text>
      <View style={styles.freqRow}>
        <Pressable
          onPress={() => onChangeFreq(-1)}
          style={[styles.freqBtn, { backgroundColor: theme.colours.background.primary }]}
          hitSlop={10}>
          <Minus size={18} color={theme.colours.text.primary} weight="bold" />
        </Pressable>

        <View style={styles.freqValue}>
          <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
            {config.frequency}
          </Text>
          <Text style={[textStyles.caption, { color: theme.colours.text.secondary, marginTop: 2 }]}
            numberOfLines={1}>
            {freqLabel(config.interval, config.frequency)}
          </Text>
        </View>

        <Pressable
          onPress={() => onChangeFreq(1)}
          style={[styles.freqBtn, { backgroundColor: theme.colours.background.primary }]}
          hitSlop={10}>
          <Plus size={18} color={theme.colours.text.primary} weight="bold" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  backBtn: {
    padding: spacing.xs,
  },
  pauseCard: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  pauseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  intervalRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  intervalChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  freqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    gap: spacing.md,
  },
  freqBtn: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  freqValue: {
    alignItems: 'center',
    minWidth: 140,
  },
});
