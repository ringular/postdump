import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { Button } from '@/components/ui';

export default function WelcomeScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const features = [
    'Dump ideas as voice',
    'AI writes your posts',
    'Swipe to publish',
    'Stay in your voice',
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]}>
      {/* Top: Brand */}
      <View style={styles.topSection}>
        <Text
          style={[
            textStyles.h2,
            { color: theme.colours.text.primary, textAlign: 'center' },
          ]}
          accessibilityRole="header"
        >
          PostDump
        </Text>
      </View>

      {/* Middle: Tagline + Features */}
      <View style={styles.middleSection}>
        <Text
          style={[
            textStyles.h3,
            { color: theme.colours.text.primary, textAlign: 'center' },
          ]}
        >
          "Capture in seconds.{'\n'}Publish with a swipe."
        </Text>

        <View style={styles.featureList}>
          {features.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <View
                style={[
                  styles.bullet,
                  { backgroundColor: theme.brand.primary },
                ]}
                accessibilityElementsHidden
              />
              <Text
                style={[
                  textStyles.body,
                  { color: theme.colours.text.secondary },
                ]}
              >
                {feature}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Bottom: CTA */}
      <View style={styles.bottomSection}>
        <Button
          title="Get Started"
          onPress={() => router.push('/questionnaire')}
          size="lg"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topSection: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  middleSection: {
    flex: 2,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  featureList: {
    alignSelf: 'stretch',
    gap: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    marginTop: 2,
  },
  bottomSection: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
});
