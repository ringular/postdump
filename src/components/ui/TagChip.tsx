import React from 'react';
import {
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';

interface TagChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function TagChip({ label, selected, onPress }: TagChipProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? theme.brand.primary
            : theme.colours.surface.secondary,
          borderColor: selected
            ? theme.brand.primary
            : theme.colours.border.default,
        },
      ]}
    >
      <Text
        style={[
          textStyles.label,
          {
            color: selected
              ? theme.colours.text.inverse
              : theme.colours.text.primary,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    margin: spacing.xs,
  },
});
