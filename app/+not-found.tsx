import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, textStyles, spacing } from '@/theme';

export default function NotFoundScreen() {
  const { theme } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]}>
      <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
        Page Not Found
      </Text>
      <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginTop: spacing.md }]}>
        This page doesn't exist — you might be lost in the social media void.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
