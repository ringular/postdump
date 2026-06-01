import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';

export interface BadgeProps {
  count?: number;
  dot?: boolean;
  colour?: string;
}

export function Badge({ count, dot, colour }: BadgeProps) {
  const { theme } = useTheme();
  if (dot) {
    return (
      <View
        style={[
          styles.dot,
          { backgroundColor: colour || theme.colours.text.error },
        ]}
      />
    );
  }
  if (count === undefined || count === 0) return null;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colour || theme.colours.text.error },
      ]}>
      <Text style={[textStyles.caption, { color: theme.colours.text.inverse, fontFamily: theme.typography.family.bold, fontSize: 10 }]}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
});
