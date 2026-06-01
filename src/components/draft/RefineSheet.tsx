import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';
import { Button } from '@/components/ui';

const QUICK_SUGGESTIONS = ['Punchier', 'Shorter', 'More data', 'Add hook', 'Add CTA', 'Softer tone'];

export interface RefineSheetProps {
  visible: boolean;
  onClose: () => void;
  onRefine: (instruction: string) => void;
  draftBody?: string;  // shown as a condensed preview above the sheet
}

export function RefineSheet({ visible, onClose, onRefine, draftBody }: RefineSheetProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [instruction, setInstruction] = useState('');

  if (!visible) return null;

  const handleSuggestion = (s: string) => {
    setInstruction((prev) => (prev ? `${prev}, ${s.toLowerCase()}` : s));
  };

  const handleSubmit = () => {
    if (!instruction.trim()) return;
    onRefine(instruction.trim());
    setInstruction('');
    onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardWrap}>
      {/* Backdrop (dismiss on tap) */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      {/* Sheet — anchored to bottom via flexbox so KAV can push it up */}
      <View style={[styles.sheet, { backgroundColor: theme.colours.background.elevated, paddingBottom: insets.bottom + spacing.xl }]}>
        {/* Condensed draft preview */}
        {draftBody ? (
          <View style={[styles.draftPreview, { backgroundColor: theme.colours.surface.secondary, borderColor: theme.colours.border.default }]}>
            <Text numberOfLines={3} style={[textStyles.body, { color: theme.colours.text.secondary }]}>
              {draftBody}
            </Text>
          </View>
        ) : null}

        <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
          How should we refine this draft?
        </Text>

        <TextInput
          multiline
          placeholder="Make it punchier, add a hook about AI agents..."
          placeholderTextColor={theme.colours.text.tertiary}
          value={instruction}
          onChangeText={setInstruction}
          style={[
            styles.input,
            {
              backgroundColor: theme.colours.surface.secondary,
              color: theme.colours.text.primary,
              borderColor: theme.colours.border.default,
            },
          ]}
        />

        <View style={styles.suggestions}>
          {QUICK_SUGGESTIONS.map((s) => (
            <Pressable
              key={s}
              onPress={() => handleSuggestion(s)}
              style={[styles.chip, { backgroundColor: theme.colours.background.secondary }]}>
              <Text style={[textStyles.caption, { color: theme.colours.text.secondary }]}>{s}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.actions}>
          <Button title="Cancel" onPress={onClose} variant="ghost" style={{ flex: 1 }} />
          <Button title="Refine" onPress={handleSubmit} variant="primary" style={{ flex: 1 }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.85)', // dark overlay behind the sheet — dim the card for focus
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    gap: spacing.md,
  },
  draftPreview: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  input: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 16,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
