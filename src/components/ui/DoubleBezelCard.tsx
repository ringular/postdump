/**
 * DoubleBezelCard (Doppelrand) — "Machined hardware feel" card component.
 *
 * Implementation of high-end-visual-design Double-Bezel / Raised Plate pattern:
 *   1. Outer shell: 3px padding + 1px border (8% opacity tint)
 *   2. Inner core: background-surface, border-radius (outer - padding)
 *
 * Creates a subtle "raised" physical boundary that reads as premium hardware.
 * Never pure black borders — use semantic borders at ~8% opacity.
 */

import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme, bezel, borderRadius, shadows, spacing } from '@/theme';

// ─── Types ──────────────────────────────────────────────────────
type CardSize = 'sm' | 'md' | 'lg';

interface DoubleBezelCardProps {
  children: React.ReactNode;
  size?: CardSize;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
  withShadow?: boolean;
  shadowLevel?: keyof typeof shadows;
  AnimatedComponent?: boolean; // wrap in Animated.View?
}

// ─── Size → radius mapping ──────────────────────────────────────
const sizeMap: Record<CardSize, { outer: number; inner: number; padding: number }> = {
  sm: { outer: bezel.outerRadiusSm, inner: bezel.innerRadiusSm, padding: bezel.outerPadding },
  md: { outer: bezel.outerRadiusMd, inner: bezel.innerRadiusMd, padding: bezel.outerPadding + 1 },
  lg: { outer: bezel.outerRadiusLg, inner: bezel.innerRadiusLg, padding: bezel.outerPadding + 2 },
};

export function DoubleBezelCard({
  children,
  size = 'md',
  style,
  innerStyle,
  withShadow = true,
  shadowLevel = 'sm',
  AnimatedComponent = false,
}: DoubleBezelCardProps) {
  const { theme } = useTheme();
  const dims = sizeMap[size];
  const outerBorderColor = theme.colours.border.hairline;
  const innerBg = theme.colours.surface.primary;

  // Build the inner core
  const core = (
    <View
      style={[
        styles.innerCore,
        {
          backgroundColor: innerBg,
          borderRadius: dims.inner,
          padding: spacing.md,
        },
        innerStyle,
      ]}>
      {children}
    </View>
  );

  // Outer shell wrapper
  const outerStyle: StyleProp<ViewStyle>[] = [
    styles.outerShell,
    {
      padding: dims.padding,
      borderRadius: dims.outer,
      borderWidth: bezel.outerBorderWidth,
      borderColor: outerBorderColor,
      backgroundColor: 'transparent',
    },
    withShadow ? shadows[shadowLevel] : null,
    style,
  ];

  return AnimatedComponent ? (
    <Animated.View style={outerStyle}>{core}</Animated.View>
  ) : (
    <View style={outerStyle}>{core}</View>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    overflow: 'hidden',
  },
  innerCore: {
    overflow: 'hidden',
  },
});
