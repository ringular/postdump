import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAppStore } from '@/store';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import {
  Clock,
  MaskHappy,
  Shield,
  Link,
  Tag,
  Bell,
  ChartBar,
  ArrowFatUp,
  Question,
  Info,
  SignOut,
  CaretRight,
  Heart,
  ArrowLeft,
} from 'phosphor-react-native';

const SETTINGS_ROWS: Array<{
  label: string;
  icon: React.FC<any>;
  route?: string;
  destructive?: boolean;
}> = [
  { label: 'Posting Schedule', icon: Clock, route: '/settings/schedule' },
  { label: 'Tone & Brand Voice', icon: MaskHappy, route: '/settings/tone' },
  { label: 'Sample Posts', icon: Heart, route: '/settings/sample-posts' },
  { label: 'Guardrails', icon: Shield, route: '/settings/guardrails' },
  { label: 'Connected Accounts', icon: Link, route: '/settings/accounts' },
  { label: 'Niche Tags', icon: Tag },
  { label: 'Notifications', icon: Bell },
  { label: 'My Stats', icon: ChartBar },
  { label: 'Export My Data', icon: ArrowFatUp },
  { label: 'Help & Support', icon: Question },
  { label: 'About PostDump', icon: Info },
];

export default function SettingsIndexScreen() {
  const { theme } = useTheme();
  const resetUser = useAppStore((s) => s.resetUser);
  const { signOut, isAuthenticated } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      if (isAuthenticated) {
        await signOut();
      }
      resetUser();
      router.replace('/');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Logout failed');
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Navbar: back chevron + Settings heading */}
        <View style={styles.navbar}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
            hitSlop={10}>
            <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
          </Pressable>
          <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
            Settings
          </Text>
        </View>

        {SETTINGS_ROWS.map((row) => {
          const IconComponent = row.icon;
          return (
            <Pressable
              key={row.label}
              onPress={() => {
                if (row.route) router.push(row.route as any);
              }}
              android_ripple={{ color: theme.colours.border.default }}
              style={[
                styles.row,
                { borderBottomColor: theme.colours.border.default },
                !row.route && { opacity: 0.5 },
              ]}>
              <IconComponent
                size={22}
                color={row.destructive ? theme.colours.text.error : theme.brand.primary}
                weight="fill"
              />
              <Text
                style={[
                  textStyles.body,
                  {
                    flex: 1,
                    marginLeft: spacing.md,
                    color: row.destructive ? theme.colours.text.error : theme.colours.text.primary,
                  },
                ]}>
                {row.label}
              </Text>
              {row.route && (
                <CaretRight size={18} color={theme.colours.text.tertiary} />
              )}
            </Pressable>
          );
        })}

        {/* Log Out */}
        <Pressable
          onPress={handleLogout}
          disabled={loggingOut}
          android_ripple={{ color: theme.colours.border.default }}
          style={[
            styles.row,
            { borderBottomColor: theme.colours.border.default, marginTop: spacing.xl, opacity: loggingOut ? 0.5 : 1 },
          ]}>
          <SignOut size={22} color={theme.colours.text.error} weight="fill" />
          <Text
            style={[
              textStyles.body,
              { flex: 1, marginLeft: spacing.md, color: theme.colours.text.error },
            ]}>
            {loggingOut ? 'Logging out...' : 'Log Out'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: 120 },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  backBtn: {
    padding: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});