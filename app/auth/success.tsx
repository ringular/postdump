import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, textStyles, spacing } from '@/theme';
import { useAppStore } from '@/store';

/**
 * OAuth Success Callback Screen
 * Deep-linked from the backend after OAuth completes.
 * Route: postdump://auth/success?provider=linkedin|x
 */
export default function OAuthSuccessScreen() {
  const { theme } = useTheme();
  const { provider } = useLocalSearchParams<{ provider?: string }>();
  const syncAuthStatus = useAppStore((s) => s.syncAuthStatus);

  useEffect(() => {
    let cancelled = false;

    async function finish() {
      if (!cancelled) {
        await syncAuthStatus();
        // Small delay so the user sees the success state
        setTimeout(() => {
          if (!cancelled) {
            router.replace('/settings/accounts' as any);
          }
        }, 1200);
      }
    }

    finish();

    return () => {
      cancelled = true;
    };
  }, [syncAuthStatus]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]}>
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.brand.primary} />
        <Text style={[textStyles.h4, { color: theme.colours.text.primary, marginTop: spacing.lg }]}>
          {provider ? `Connected to ${provider === 'x' ? 'X' : 'LinkedIn'}` : 'Account connected'}
        </Text>
        <Text style={[textStyles.body, { color: theme.colours.text.tertiary, marginTop: spacing.sm }]}>
          Finishing up...
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
});
