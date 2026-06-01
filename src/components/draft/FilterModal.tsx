import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';
import { Faders, X } from 'phosphor-react-native';

export type FilterState = {
  type: 'all' | 'post' | 'reply';
  platform: 'all' | 'linkedin' | 'x';
  status: 'all' | 'new' | 'approved' | 'rejected' | 'scheduled';
};

interface FilterModalProps {
  current: FilterState;
  onApply: (filters: FilterState) => void;
}

function FilterOption<T extends string>({
  label,
  value,
  selected,
  onSelect,
  theme,
}: {
  label: string;
  value: T;
  selected: boolean;
  onSelect: (v: T) => void;
  theme: any;
}) {
  return (
    <Pressable
      style={[
        styles.optionChip,
        {
          backgroundColor: selected ? theme.brand.primary + '12' : theme.colours.surface.secondary,
          borderColor: selected ? theme.brand.primary : theme.colours.border.default,
        },
      ]}
      onPress={() => onSelect(value)}>
      <Text
        style={[
          textStyles.caption,
          {
            color: selected ? theme.brand.primary : theme.colours.text.secondary,
            fontFamily: selected ? 'Outfit_600SemiBold' : 'Outfit_400Regular',
          },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function FilterModal({ current, onApply }: FilterModalProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState<FilterState>(current);

  const handleOpen = () => {
    setDraft(current);
    setVisible(true);
  };

  const handleApply = () => {
    onApply(draft);
    setVisible(false);
  };

  const handleClear = () => {
    const cleared: FilterState = { type: 'all', platform: 'all', status: 'all' };
    setDraft(cleared);
    onApply(cleared);
    setVisible(false);
  };

  const anyActive = current.type !== 'all' || current.platform !== 'all' || current.status !== 'all';

  return (
    <>
      <Pressable onPress={handleOpen} style={styles.iconBtn}>
        <Faders
          size={20}
          color={anyActive ? theme.brand.primary : theme.colours.text.tertiary}
          weight={anyActive ? 'fill' : 'regular'}
        />
        {anyActive && <View style={[styles.dot, { backgroundColor: theme.brand.primary }]} />}
      </Pressable>

      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setVisible(false)}>
        <View style={[styles.sheet, { paddingTop: insets.top + spacing.md, backgroundColor: theme.colours.background.primary }]}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <Text style={[textStyles.h3, { color: theme.colours.text.primary, fontFamily: 'Outfit_600SemiBold' }]}>
              Filter
            </Text>
            <Pressable onPress={() => setVisible(false)}>
              <X size={24} color={theme.colours.text.tertiary} weight="bold" />
            </Pressable>
          </View>

          {/* Type filter */}
          <Text style={[textStyles.caption, styles.sectionLabel, { color: theme.colours.text.tertiary }]}>
            POST TYPE
          </Text>
          <View style={styles.chipRow}>
            {(['all', 'post', 'reply'] as const).map((v) => (
              <FilterOption key={v} label={v === 'all' ? 'All' : v === 'post' ? 'Posts' : 'Replies'} value={v} selected={draft.type === v} onSelect={(val) => setDraft((p) => ({ ...p, type: val }))} theme={theme} />
            ))}
          </View>

          {/* Platform filter */}
          <Text style={[textStyles.caption, styles.sectionLabel, { color: theme.colours.text.tertiary }]}>
            PLATFORM
          </Text>
          <View style={styles.chipRow}>
            {(['all', 'linkedin', 'x'] as const).map((v) => (
              <FilterOption key={v} label={v === 'all' ? 'All' : v === 'linkedin' ? 'LinkedIn' : 'X'} value={v} selected={draft.platform === v} onSelect={(val) => setDraft((p) => ({ ...p, platform: val }))} theme={theme} />
            ))}
          </View>

          {/* Status filter */}
          <Text style={[textStyles.caption, styles.sectionLabel, { color: theme.colours.text.tertiary }]}>
            STATUS
          </Text>
          <View style={styles.chipRow}>
            {(['all', 'new', 'approved', 'rejected', 'scheduled'] as const).map((v) => (
              <FilterOption key={v} label={v === 'all' ? 'All' : v.charAt(0).toUpperCase() + v.slice(1)} value={v} selected={draft.status === v} onSelect={(val) => setDraft((p) => ({ ...p, status: val }))} theme={theme} />
            ))}
          </View>

          {/* Action buttons */}
          <View style={styles.actionRow}>
            <Pressable
              style={[styles.actionBtn, { backgroundColor: theme.colours.surface.secondary, borderColor: theme.colours.border.default }]}
              onPress={handleClear}>
              <Text style={[textStyles.body, { color: theme.colours.text.secondary, fontFamily: 'Outfit_600SemiBold' }]}>
                Clear All
              </Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, { backgroundColor: theme.brand.primary }]}
              onPress={handleApply}>
              <Text style={[textStyles.body, { color: '#fff', fontFamily: 'Outfit_600SemiBold' }]}>
                Apply Filters
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg,
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sheet: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
    letterSpacing: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing['2xl'],
  },
  actionBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
});
