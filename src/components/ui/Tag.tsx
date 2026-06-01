import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';

export interface TagProps {
  label: string;
  colour?: string;
  bgColour?: string;
  onRemove?: () => void;
}

export function Tag({ label, colour, bgColour, onRemove }: TagProps) {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: bgColour || theme.colours.background.secondary,
        },
      ]}>
      <Text style={[textStyles.caption, { color: colour || theme.brand.primary, fontFamily: theme.typography.family.bodySemi }]}>
        {label}
      </Text>
      {onRemove && (
        <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginLeft: spacing.xs }]} onPress={onRemove}>
          ×
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
});
