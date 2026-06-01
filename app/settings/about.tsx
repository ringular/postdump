import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, spacing, textStyles } from '@/theme';
import { Card } from '@/components/ui';
import { ArrowLeft } from 'phosphor-react-native';

export default function AboutScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
        </Pressable>
        <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>About</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
          <View style={[styles.logo, { backgroundColor: theme.brand.primary }]}>
            <Text style={[textStyles.h1, { color: theme.colours.text.inverse }]}>P</Text>
          </View>
          <Text style={[textStyles.h2, { color: theme.colours.text.primary, marginTop: spacing.md }]}>
            PostDump
          </Text>
          <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
            Version 1.0.0
          </Text>
        </View>

        <Card padded>
          <Text style={[textStyles.body, { color: theme.colours.text.secondary, lineHeight: 24 }]}>
            PostDump is an AI-powered social media drafting tool built for professionals who want to maintain a consistent online presence without the daily grind.
          </Text>
          <Text style={[textStyles.body, { color: theme.colours.text.secondary, lineHeight: 24, marginTop: spacing.md }]}>
            Dump your ideas. We turn them into polished posts. You approve, we schedule. Simple.
          </Text>
        </Card>

        <Card style={{ marginTop: spacing.lg }} padded>
          <Text style={[textStyles.label, { color: theme.colours.text.primary, marginBottom: spacing.sm }]}>
            Credits
          </Text>
          <Text style={[textStyles.bodySm, { color: theme.colours.text.tertiary }]}>
            Built with React Native, Expo, and Zustand.
Designed for dark mode lovers.
          </Text>
        </Card>

        <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, textAlign: 'center', marginTop: spacing.xl }]}>
          © 2025 PostDump. All rights reserved.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  backBtn: { padding: spacing.xs },
  scroll: { padding: spacing.lg },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
