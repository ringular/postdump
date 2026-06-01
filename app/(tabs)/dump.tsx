import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { useAppStore } from '@/store';
import { formatRelativeTime } from '@/utils/date';
import {
  Microphone,
  TextT,
  Link as LinkIcon,
  Camera,
} from 'phosphor-react-native';
import type { Dump, DumpMode } from '@/store/slices/dumpSlice';

// ─────────────────────────────────────────────────────────────────
// Dump Screen — History of all dumps (single-column list)
// The 4-button grid + input modalities live in DumpDrawer,
// triggered by the + tab button.
// ─────────────────────────────────────────────────────────────────

const MODALITY_ICON: Record<DumpMode, typeof Microphone> = {
  voice: Microphone,
  text: TextT,
  link: LinkIcon,
  photo: Camera,
};

export default function DumpScreen() {
  const { theme } = useTheme();
  const pendingDumps = useAppStore((s) => s.pendingDumps);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
          Dumps
        </Text>
        <Text
          style={[
            textStyles.bodySm,
            { color: theme.colours.text.tertiary },
          ]}>
          Your raw thoughts, links and voice notes
        </Text>
      </View>

      {/* Dump list — single column */}
      <FlatList
        data={pendingDumps}
        keyExtractor={(d) => d.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text
              style={[
                textStyles.bodySm,
                {
                  color: theme.colours.text.tertiary,
                  textAlign: 'center',
                },
              ]}>
              No dumps yet.{'\n'}Tap the + button to get started.
            </Text>
          </View>
        }
        renderItem={({ item }) => <DumpRow dump={item} theme={theme} />}
      />
    </SafeAreaView>
  );
}

// ─── DumpRow — single-column card with modality icon ─────────────

function DumpRow({ dump, theme }: { dump: Dump; theme: any }) {
  const statusColor =
    dump.status === 'ready'
      ? theme.colours.text.success
      : dump.status === 'error'
        ? theme.colours.text.error
        : dump.status === 'generating'
          ? theme.brand.primary
          : theme.colours.text.tertiary;

  const statusLabel =
    dump.status === 'generating'
      ? 'Generating...'
      : dump.status === 'ready'
        ? `${dump.draftsGenerated} draft${dump.draftsGenerated !== 1 ? 's' : ''}`
        : dump.status === 'error'
          ? 'Failed'
          : dump.status;

  const Icon = MODALITY_ICON[dump.type] ?? TextT;

  return (
    <View
      style={[
        styles.dumpRow,
        {
          backgroundColor: theme.colours.surface.primary,
          borderColor: theme.colours.border.default,
        },
      ]}>
      {/* Modality icon */}
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: theme.brand.primary + '14' },
        ]}>
        <Icon size={20} color={theme.brand.primary} weight="fill" />
      </View>

      {/* Content */}
      <View style={styles.textWrap}>
        <Text
          numberOfLines={2}
          style={[textStyles.body, { color: theme.colours.text.primary }]}>
          {dump.rawInput || 'No preview'}
        </Text>
        <View style={styles.meta}>
          <Text
            style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
            {formatRelativeTime(dump.createdAt)}
          </Text>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[textStyles.caption, { color: statusColor }]}>
            {statusLabel}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    marginBottom: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  emptyState: {
    paddingVertical: spacing['5xl'],
    alignItems: 'center',
  },
  dumpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrap: {
    flex: 1,
    gap: spacing.xxs,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
