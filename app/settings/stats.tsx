import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';
import { useAppStore } from '@/store';
import { Card, ProgressBar } from '@/components/ui';
import { ArrowLeft } from 'phosphor-react-native';

export default function StatsScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const drafts = useAppStore((s) => s.drafts);
  const approvedDraftIds = useAppStore((s) => s.approvedDraftIds);
  const rejectedDraftIds = useAppStore((s) => s.rejectedDraftIds);

  const total = drafts.length;
  const approved = approvedDraftIds.length;
  const rejected = rejectedDraftIds.length;
  const pending = total - approved - rejected;

  const linkedInDrafts = drafts.filter((d) => d.platform === 'linkedin').length;
  const xDrafts = drafts.filter((d) => d.platform === 'x').length;

  const statCards = [
    { label: 'Total Drafts', value: total },
    { label: 'Approved', value: approved, colour: theme.colours.text.success },
    { label: 'Rejected', value: rejected, colour: theme.colours.text.error },
    { label: 'Pending', value: pending, colour: theme.brand.primary },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
        </Pressable>
        <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>My Stats</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.grid}>
          {statCards.map((s) => (
            <Card key={s.label} style={styles.statCard} padded>
              <Text style={[textStyles.h2, { color: s.colour || theme.colours.text.primary }]}>
                {s.value}
              </Text>
              <Text style={[textStyles.caption, { color: theme.colours.text.secondary, marginTop: spacing.xs }]}>
                {s.label}
              </Text>
            </Card>
          ))}
        </View>

        <Card style={{ marginTop: spacing.lg }} padded>
          <Text style={[textStyles.h4, { color: theme.colours.text.primary, marginBottom: spacing.md }]}>
            Platform Breakdown
          </Text>

          <View style={styles.breakdownRow}>
            <Text style={[textStyles.body, { color: theme.colours.text.secondary }]}>LinkedIn</Text>
            <Text style={[textStyles.body, { color: theme.colours.text.primary, fontFamily: theme.typography.family.bodySemi }]}>
              {linkedInDrafts}
            </Text>
          </View>
          <ProgressBar progress={total ? linkedInDrafts / total : 0} colour={theme.platform.linkedin} />

          <View style={[styles.breakdownRow, { marginTop: spacing.md }]}>
            <Text style={[textStyles.body, { color: theme.colours.text.secondary }]}>X / Twitter</Text>
            <Text style={[textStyles.body, { color: theme.colours.text.primary, fontFamily: theme.typography.family.bodySemi }]}>
              {xDrafts}
            </Text>
          </View>
          <ProgressBar progress={total ? xDrafts / total : 0} colour={theme.platform.x} />
        </Card>

        <Card style={{ marginTop: spacing.lg }} padded>
          <Text style={[textStyles.h4, { color: theme.colours.text.primary, marginBottom: spacing.md }]}>
            Approval Rate
          </Text>
          <View style={{ alignItems: 'center' }}>
            <Text style={[textStyles.h1, { color: theme.brand.primary }]}>
              {total ? Math.round((approved / total) * 100) : 0}%
            </Text>
            <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
              of drafts approved
            </Text>
          </View>
        </Card>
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: 140,
    alignItems: 'center',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
});
