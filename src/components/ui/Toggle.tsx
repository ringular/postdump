import React from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { useTheme, spacing, textStyles } from '@/theme';

interface ToggleProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export function Toggle({ label, value, onValueChange }: ToggleProps) {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.row}>
      <Text style={[textStyles.body, { color: theme.colours.text.primary, flex: 1 }]}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colours.surface.tertiary, true: theme.brand.primary }}
        thumbColor={value ? theme.colours.text.inverse : theme.colours.text.tertiary}
        ios_backgroundColor={theme.colours.surface.tertiary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    width: '100%',
  },
});
