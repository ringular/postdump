import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme, spacing, borderRadius, shadows } from '@/theme';

export interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
  padded?: boolean;
}

export function Card({ children, style, elevated = true, padded = true }: CardProps) {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colours.surface.secondary,
          borderColor: theme.colours.border.default,
          padding: padded ? spacing.lg : 0,
        },
        elevated && shadows.md,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
});
