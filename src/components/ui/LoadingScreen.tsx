import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '@/theme';
import { spacing, textStyles, borderRadius } from '@/theme/tokens';

interface LoadingScreenProps {
  message?: string;
  progress?: number; // 0-1, optional progress indicator
  steps?: { label: string; complete: boolean; active: boolean }[];
}

export function LoadingScreen({ message, progress, steps }: LoadingScreenProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.brand.primary} />
      {message && (
        <Text style={[textStyles.body, styles.message, { color: theme.colours.text.secondary }]}>
          {message}
        </Text>
      )}
      {steps && steps.length > 0 && (
        <View style={styles.steps}>
          {steps.map((step, index) => (
            <View key={index} style={styles.step}>
              <View
                style={[
                  styles.stepDot,
                  step.complete && { backgroundColor: theme.colours.text.success },
                  step.active && { backgroundColor: theme.brand.primary },
                  !step.complete && !step.active && { backgroundColor: theme.colours.border.default },
                ]}
              />
              <Text
                style={[
                  textStyles.bodySm,
                  { color: step.active ? theme.colours.text.primary : theme.colours.text.tertiary },
                ]}>
                {step.label}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  message: { textAlign: 'center', marginTop: spacing.md },
  steps: { gap: spacing.sm, alignItems: 'flex-start' },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  stepDot: { width: 8, height: 8, borderRadius: 4 },
});

export default LoadingScreen;
