import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { Button } from '@/components/ui';
import { useAppStore } from '@/store';

interface AccountCardProps {
  platform: 'linkedin' | 'x';
  label: string;
  connected: boolean;
  connecting: boolean;
  onConnect: () => void;
}

function AccountCard({ platform, label, connected, connecting, onConnect }: AccountCardProps) {
  const { theme } = useTheme();

  const isLinkedIn = platform === 'linkedin';
  const brandColor = isLinkedIn ? theme.platform.linkedin : theme.platform.x;
  const brandBg = isLinkedIn ? theme.platform.linkedinLight : theme.platform.xLight;

  const statusText = connected
    ? 'Connected'
    : connecting
    ? 'Opening browser...'
    : 'Tap to connect';

  return (
    <Pressable
      onPress={onConnect}
      disabled={connected || connecting}
      style={[
        styles.card,
        {
          backgroundColor: brandBg,
          borderColor: connected ? brandColor : theme.colours.border.default,
          opacity: connecting ? 0.7 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${label} connection status: ${connected ? 'connected' : 'not connected'}`}
    >
      <View style={styles.cardRow}>
        <View
          style={[
            styles.iconDot,
            { backgroundColor: brandColor },
          ]}
        />
        <View style={{ flex: 1 }}>
          <Text style={[textStyles.body, { color: theme.colours.text.primary, fontFamily: theme.typography.family.bodySemi }]}>
            {label}
          </Text>
          <Text style={[textStyles.caption, { color: theme.colours.text.secondary }]}>
            {statusText}
          </Text>
        </View>
        {connecting && (
          <ActivityIndicator color={brandColor} />
        )}
        {connected && (
          <Text style={{ color: brandColor, fontFamily: 'Outfit_700Bold' }}>✓</Text>
        )}
      </View>
    </Pressable>
  );
}

export default function ConnectAccountsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const connectedAccounts = useAppStore((s) => s.connectedAccounts);
  const isLoadingAuthPlatform = useAppStore((s) => s.isLoadingAuthPlatform);
  const authError = useAppStore((s) => s.authError);
  const connectAccount = useAppStore((s) => s.connectAccount);

  const atLeastOneConnected = connectedAccounts.linkedin || connectedAccounts.x;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel="Go back"
        >
          <Text style={[textStyles.body, { color: theme.colours.text.secondary }]}>← Back</Text>
        </Pressable>
      </View>
      <View style={styles.content}>
        <Text style={[textStyles.h3, { color: theme.colours.text.primary, textAlign: 'center' }]}>
          Connect your accounts
        </Text>
        <Text
          style={[
            textStyles.body,
            { color: theme.colours.text.secondary, textAlign: 'center', marginTop: spacing.sm },
          ]}
        >
          Link at least one platform to continue.
        </Text>

        <View style={styles.cardsContainer}>
          <AccountCard
            platform="linkedin"
            label="LinkedIn"
            connected={connectedAccounts.linkedin}
            connecting={isLoadingAuthPlatform.linkedin}
            onConnect={() => connectAccount('linkedin')}
          />
          <AccountCard
            platform="x"
            label="X / Twitter"
            connected={connectedAccounts.x}
            connecting={isLoadingAuthPlatform.x}
            onConnect={() => connectAccount('x')}
          />
        </View>

        {authError && (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: theme.colours.surface.secondary, borderColor: theme.colours.border.error },
            ]}
          >
            <Text style={[textStyles.bodySm, { color: theme.colours.text.error }]}>{authError}</Text>
          </View>
        )}
      </View>

      <View style={styles.bottomBar}>
        <Button
          title="Continue"
          onPress={() => router.push('/analysis')}
          size="lg"
          disabled={!atLeastOneConnected}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  backButton: {
    paddingVertical: spacing.xs,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  cardsContainer: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  errorBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
});
