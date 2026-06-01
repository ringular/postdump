import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme, textStyles, spacing } from '@/theme';
import { useAppStore } from '@/store';

const ANALYSIS_STEPS = [
  'Fetching recent posts...',
  'Detecting tone & style...',
  'Building your voice profile...',
  'Ready!',
];

const STEP_INTERVAL = 1200; // ms per step

export default function ProfileAnalysisScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [stepIndex, setStepIndex] = useState(0);
  const [done, setDone] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setStepIndex((prev) => {
        const next = prev + 1;
        if (next >= ANALYSIS_STEPS.length) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setDone(true);
          return prev;
        }
        return next;
      });
    }, STEP_INTERVAL);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (done) {
      completeOnboarding();
      // Short delay to show "Ready!" before navigating
      const id = setTimeout(() => {
        router.replace('/drafts');
      }, 600);
      return () => clearTimeout(id);
    }
  }, [done, completeOnboarding, router]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]}>
      <View style={styles.spacer} />

      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color={theme.brand.primary}
          animating={!done}
        />

        <Text style={[textStyles.h3, { color: theme.colours.text.primary, marginTop: spacing.xl }]}>
          Analysing your profile
        </Text>

        <View style={styles.steps}>
          {ANALYSIS_STEPS.map((label, i) => (
            <View key={label} style={styles.stepRow}>
              <View
                style={[
                  styles.bullet,
                  {
                    backgroundColor:
                      i <= stepIndex ? theme.brand.primary : theme.colours.surface.tertiary,
                  },
                ]}
              />
              <Text
                style={[
                  textStyles.body,
                  {
                    color:
                      i <= stepIndex
                        ? theme.colours.text.primary
                        : theme.colours.text.tertiary,
                  },
                ]}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.spacer} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  spacer: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
  },
  steps: {
    marginTop: spacing.xl,
    alignSelf: 'stretch',
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
