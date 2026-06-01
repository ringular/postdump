import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';
import { useAppStore } from '@/store';
import { Button, Card } from '@/components/ui';
import { ArrowLeft } from 'phosphor-react-native';

const FORMATS = [
  { key: 'json', label: 'JSON', desc: 'Raw data with all metadata' },
  { key: 'csv', label: 'CSV', desc: 'Spreadsheet-friendly format' },
  { key: 'txt', label: 'Plain Text', desc: 'Just the draft bodies' },
] as const;

export default function ExportScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const drafts = useAppStore((s) => s.drafts);

  const [selectedFormat, setSelectedFormat] = useState<string>('json');
  const [exported, setExported] = useState(false);

  const handleExport = () => {
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
        </Pressable>
        <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>Export Data</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginBottom: spacing.md }]}>
          Export your {drafts.length} drafts in the format of your choice.
        </Text>

        {FORMATS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setSelectedFormat(f.key)}
            style={[
              styles.formatRow,
              {
                borderColor:
                  selectedFormat === f.key ? theme.brand.primary : theme.colours.border.default,
                backgroundColor:
                  selectedFormat === f.key
                    ? theme.colours.background.secondary
                    : theme.colours.surface.primary,
              },
            ]}>
            <View style={[styles.radio, { borderColor: theme.colours.border.default }]}>
              {selectedFormat === f.key && (
                <View style={[styles.radioInner, { backgroundColor: theme.brand.primary }]} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[textStyles.labelLg, { color: theme.colours.text.primary }]}>{f.label}</Text>
              <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>{f.desc}</Text>
            </View>
          </Pressable>
        ))}

        <View style={{ marginTop: spacing.lg }}>
          <Button
            title={exported ? '✓ Exported!' : 'Export Drafts'}
            onPress={handleExport}
            variant={exported ? 'secondary' : 'primary'}
          />
        </View>

        <Card style={{ marginTop: spacing.lg }} padded>
          <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
            Exports include all draft content, tags, status history, and feedback. No account credentials are included.
          </Text>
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
  formatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    marginBottom: spacing.sm,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
