// ============================================================
// Accounts Screen — Connect/disconnect LinkedIn & X (Twitter)
// ============================================================
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAppStore } from '@/store';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { ArrowLeft, LinkedinLogo, XLogo, CheckCircle, Plugs } from 'phosphor-react-native';
import { initiateOAuth } from '@/api/services/oauth';

interface PlatformMeta {
  key: 'linkedin' | 'x';
  label: string;
  icon: React.ElementType;
  color: string;
  connectedDesc: string;
  disconnectedDesc: string;
}

const PLATFORMS: PlatformMeta[] = [
  {
    key: 'linkedin',
    label: 'LinkedIn',
    icon: LinkedinLogo,
    color: '#0A66C2',
    connectedDesc: 'Posting and engaging',
    disconnectedDesc: 'Tap to connect your LinkedIn account',
  },
  {
    key: 'x',
    label: 'X / Twitter',
    icon: XLogo,
    color: '#1DA1F2',
    connectedDesc: 'Posting and engaging',
    disconnectedDesc: 'Tap to connect your X account',
  },
];

export default function AccountsScreen() {
  const { theme } = useTheme();
  const connectedAccounts = useAppStore((s) => s.connectedAccounts);
  const userId = useAppStore((s) => s.userId);
  const connectAccount = useAppStore((s) => s.connectAccount);
  const disconnectAccountFromStore = useAppStore((s) => s.disconnectAccount);
  const isLoadingAuthPlatform = useAppStore((s) => s.isLoadingAuthPlatform);
  const authError = useAppStore((s) => s.authError);
  const setConnectedAccount = useAppStore((s) => s.setConnectedAccount);

  // Per-platform loading / error
  const [platformLoading, setPlatformLoading] = useState<Record<string, boolean>>({});
  const [platformError, setPlatformError] = useState<Record<string, string | null>>({});

  const isBusy = Object.values(isLoadingAuthPlatform).some(Boolean) || Object.values(platformLoading).some(Boolean);

  const handleConnect = async (platform: 'linkedin' | 'x') => {
    setPlatformLoading((prev) => ({ ...prev, [platform]: true }));
    setPlatformError((prev) => ({ ...prev, [platform]: null }));

    try {
      // Use the store's connectAccount which wires into initiateOAuth
      await connectAccount(platform);
    } catch (err: any) {
      const message = err?.message || `Failed to connect ${platform}`;
      setPlatformError((prev) => ({ ...prev, [platform]: message }));
    } finally {
      setPlatformLoading((prev) => ({ ...prev, [platform]: false }));
    }
  };

  const handleDisconnect = async (platform: 'linkedin' | 'x') => {
    setPlatformLoading((prev) => ({ ...prev, [platform]: true }));
    setPlatformError((prev) => ({ ...prev, [platform]: null }));

    try {
      await disconnectAccountFromStore(platform);
    } catch (err: any) {
      const message = err?.message || `Failed to disconnect ${platform}`;
      setPlatformError((prev) => ({ ...prev, [platform]: message }));
    } finally {
      setPlatformLoading((prev) => ({ ...prev, [platform]: false }));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
          hitSlop={10}>
          <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
        </Pressable>
        <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
          Account Connections
        </Text>
      </View>

      <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginBottom: spacing.xl }]}>
        Connect your social accounts so PostDump can schedule and publish your posts.
      </Text>

      {/* Global auth error from store */}
      {authError && !isBusy ? (
        <View style={[styles.errorBanner, { backgroundColor: theme.colours.text.error + '20', borderColor: theme.colours.text.error }]}>
          <Text style={[textStyles.bodySm, { color: theme.colours.text.error }]}>{authError}</Text>
        </View>
      ) : null}

      {/* Platform cards */}
      {PLATFORMS.map((p) => {
        const connected = connectedAccounts[p.key];
        const loading = platformLoading[p.key] || false;
        const error = platformError[p.key] || null;

        return (
          <View
            key={p.key}
            style={[
              styles.card,
              {
                backgroundColor: theme.colours.surface.secondary,
                borderColor: connected ? p.color + '40' : theme.colours.border.default,
                borderWidth: connected ? 1.5 : 1,
                opacity: isBusy ? 0.5 : 1,
              },
            ]}>
            {/* Platform icon + name */}
            <View style={styles.cardRow}>
              <View style={[styles.iconBox, { backgroundColor: p.color + '18' }]}>
                <p.icon size={24} color={p.color} weight="fill" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[textStyles.h5, { color: theme.colours.text.primary }]}>{p.label}</Text>
                <Text style={[textStyles.caption, { color: connected ? p.color : theme.colours.text.tertiary, marginTop: 2 }]}>
                  {connected ? p.connectedDesc : p.disconnectedDesc}
                </Text>
                {error ? (
                  <Text style={[textStyles.caption, { color: theme.colours.text.error, marginTop: 4 }]} numberOfLines={2}>
                    {error}
                  </Text>
                ) : null}
              </View>

              {/* Action button */}
              {loading ? (
                <ActivityIndicator size="small" color={p.color} />
              ) : connected ? (
                <Pressable
                  onPress={() => handleDisconnect(p.key)}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    {
                      backgroundColor: theme.colours.background.primary,
                      borderColor: theme.colours.text.error + '60',
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}>
                  <Text style={[textStyles.bodySm, { color: theme.colours.text.error }]}>Disconnect</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => handleConnect(p.key)}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    {
                      backgroundColor: p.color,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}>
                  <Plugs size={14} color="#fff" weight="fill" style={{ marginRight: 4 }} />
                  <Text style={[textStyles.bodySm, { color: '#fff', fontFamily: theme.typography.family.bodySemi }]}>
                    Connect
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        );
      })}

      {/* Coming soon note */}
      <View style={[styles.comingSoon, { backgroundColor: theme.colours.surface.secondary }]}>
        <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, textAlign: 'center' }]}>
          More platforms coming soon — Instagram, Threads, TikTok, and more.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  backBtn: { padding: spacing.xs },
  errorBanner: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  comingSoon: {
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
});