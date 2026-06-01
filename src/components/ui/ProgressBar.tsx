import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useTheme, borderRadius } from '@/theme';

export interface ProgressBarProps {
  progress: number; // 0-1
  colour?: string;
  height?: number;
}

export function ProgressBar({ progress, colour, height = 6 }: ProgressBarProps) {
  const { theme } = useTheme();
  const clamped = Math.min(Math.max(progress, 0), 1);
  return (
    <View style={[styles.track, { backgroundColor: theme.colours.surface.tertiary, height, borderRadius: height / 2 }]}>
      <View
        style={[
          styles.fill,
          {
            backgroundColor: colour || theme.brand.primary,
            width: `${clamped * 100}%`,
            borderRadius: height / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
