import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, textStyles } from '@/theme';

export interface CharacterCounterProps {
  current: number;
  max: number;
}

export function CharacterCounter({ current, max }: CharacterCounterProps) {
  const { theme } = useTheme();
  const pct = current / max;
  const colour =
    pct > 1 ? theme.colours.text.error : pct > 0.9 ? theme.colours.text.warning : theme.colours.text.tertiary;

  return (
    <View style={styles.container}>
      <Text style={[textStyles.caption, { color: colour }]}>
        {current.toLocaleString()} / {max.toLocaleString()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
  },
});
