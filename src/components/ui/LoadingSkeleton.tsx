/**
 * LoadingSkeleton — Ultra-premium list placeholder.
 *
 * Per design-taste-frontend: "Spinny CSS circles kill trust —
 * a pulsing grey block feels intentional."
 *
 * Uses react-native-reanimated for a smooth shimmer/pulse
 * that composites with the surface background.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { useTheme, spacing, borderRadius, bezel, shadows } from '@/theme';
import { DoubleBezelCard } from './DoubleBezelCard';

interface SkeletonLineProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

function SkeletonLine({ width = '100%', height = 12, borderRadius: br = 6, style }: SkeletonLineProps) {
  const { theme } = useTheme();
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1400 }),
      -1, // infinite
      true // reverse
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(progress.value, [0, 0.5, 1], [0.45, 0.65, 0.45]);
    return { opacity };
  });

  return (
    <Animated.View
      style={[
        {
          width: width as number,
          height,
          borderRadius: br,
          backgroundColor: theme.colours.border.subtle,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

// ─── Card Skeleton ──────────────────────────────────────────────
interface CardSkeletonProps {
  lines?: number;
  hasHeader?: boolean;
  hasFooter?: boolean;
}

export function CardSkeleton({ lines = 3, hasHeader = true, hasFooter = false }: CardSkeletonProps) {
  return (
    <DoubleBezelCard size="md" withShadow={false} shadowLevel="xs">
      {hasHeader && (
        <View style={styles.headerRow}>
          <SkeletonLine width={40} height={40} borderRadius={20} />
          <View style={styles.headerText}>
            <SkeletonLine width={'60%'} height={14} borderRadius={7} />
            <SkeletonLine width={'40%'} height={10} borderRadius={5} style={{ marginTop: spacing.xs }} />
          </View>
        </View>
      )}

      <View style={{ marginTop: hasHeader ? spacing.md : 0 }}>
        {Array.from({ length: lines }).map((_, i) => (
          <SkeletonLine
            key={i}
            width={i === lines - 1 ? '75%' : '100%'}
            height={12}
            style={{ marginTop: i === 0 ? 0 : spacing.sm }}
          />
        ))}
      </View>

      {hasFooter && (
        <View style={[styles.footerRow, { marginTop: spacing.md }]}>
          <SkeletonLine width={60} height={28} borderRadius={8} />
          <SkeletonLine width={60} height={28} borderRadius={8} />
        </View>
      )}
    </DoubleBezelCard>
  );
}

// ─── Staggered List Skeleton ────────────────────────────────────
interface SkeletonListProps {
  count?: number;
  linesPerCard?: number;
}

export function SkeletonList({ count = 3, linesPerCard = 3 }: SkeletonListProps) {
  const { theme } = useTheme();
  return (
    <View style={[styles.list, { backgroundColor: theme.colours.background.primary }]}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={{ marginBottom: spacing.md }}>
          <CardSkeleton lines={linesPerCard} hasHeader hasFooter />
        </View>
      ))}
    </View>
  );
}

// ─── Inline Shimmer Bar (for fresh fetches) ─────────────────────
export function InlineShimmer({ style }: { style?: ViewStyle }) {
  const { theme } = useTheme();
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1200 }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(progress.value, [0, 1], [0.3, 0.6]);
    return { opacity };
  });

  return (
    <Animated.View
      style={[
        {
          height: 4,
          width: '100%',
          backgroundColor: theme.colours.border.default,
          overflow: 'hidden',
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});
