// PostDump — Rejection feedback sheet
// Presents rejection reason presets + optional free-form text.
// Wired from the Drafts screen: swipe-left rejected → FeedbackSheet → backend.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'phosphor-react-native';
import { useTheme, textStyles, spacing, borderRadius, springPhysics } from '@/theme';
import { TactilePress } from '@/components/ui/TactilePress';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Rejection reason presets — match the backend validator enum
const REASONS: Array<{ value: string; label: string; description: string }> = [
  { value: 'wrong-tone', label: 'Wrong tone', description: "Doesn't match my voice" },
  { value: 'too-long', label: 'Too long', description: 'Needs to be more concise' },
  { value: 'off-topic', label: 'Off topic', description: "Doesn't reflect the source material" },
  { value: 'generic', label: 'Too generic', description: 'Lacks specificity or punch' },
  { value: 'inaccurate', label: 'Inaccurate', description: 'Contains wrong information' },
  { value: 'other', label: 'Other', description: 'Something else bothered me' },
];

export interface FeedbackSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: string, text?: string) => void;
}

export function FeedbackSheet({ visible, onClose, onSubmit }: FeedbackSheetProps) {
  const { theme } = useTheme();
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [freeText, setFreeText] = useState('');

  const handleSubmit = () => {
    if (!selectedReason) return;
    const text = freeText.trim() || undefined;
    onSubmit(selectedReason, text);
    // Reset
    setSelectedReason(null);
    setFreeText('');
  };

  const canSubmit = selectedReason !== null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      transparent={false}
      onRequestClose={onClose}>
      <SafeAreaView style={[styles.sheet, { backgroundColor: theme.colours.background.primary }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
              What went wrong?
            </Text>
            <Text style={[textStyles.bodySm, { color: theme.colours.text.secondary, marginTop: 4 }]}>
              This feedback helps us write better drafts for you
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
            <X size={24} color={theme.colours.text.secondary} weight="bold" />
          </Pressable>
        </View>

        {/* Reason chips */}
        <View style={styles.reasonsGrid}>
          {REASONS.map((reason) => {
            const isSelected = selectedReason === reason.value;
            return (
              <TactilePress
                key={reason.value}
                onPress={() => setSelectedReason(reason.value)}
                activeScale={0.97}
                hapticType="selection"
                style={{ flex: 1, minWidth: '45%' }}>
                <View
                  style={[
                    styles.reasonChip,
                    {
                      backgroundColor: isSelected
                        ? theme.brand.coral
                        : theme.colours.surface.secondary,
                      borderColor: isSelected
                        ? theme.brand.coral
                        : theme.colours.border.default,
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}>
                  <Text
                    style={[
                      textStyles.body,
                      {
                        color: isSelected
                          ? theme.colours.text.inverse
                          : theme.colours.text.primary,
                        fontFamily: isSelected
                          ? theme.typography.family.bodySemi
                          : theme.typography.family.body,
                      },
                    ]}>
                    {reason.label}
                  </Text>
                  <Text
                    style={[
                      textStyles.caption,
                      {
                        color: isSelected
                          ? theme.colours.text.inverse + 'CC'
                          : theme.colours.text.tertiary,
                        marginTop: 2,
                      },
                    ]}>
                    {reason.description}
                  </Text>
                </View>
              </TactilePress>
            );
          })}
        </View>

        {/* Free-form text */}
        <View style={styles.freeTextSection}>
          <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginBottom: 8 }]}>
            Add context (optional)
          </Text>
          <TextInput
            style={[
              styles.freeTextInput,
              {
                color: theme.colours.text.primary,
                backgroundColor: theme.colours.surface.secondary,
                borderColor: theme.colours.border.default,
              },
            ]}
            placeholder="e.g. 'This sounds like a corporate press release'"
            placeholderTextColor={theme.colours.text.tertiary}
            value={freeText}
            onChangeText={setFreeText}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            maxLength={500}
          />
        </View>

        {/* Submit */}
        <View style={styles.footer}>
          <TactilePress
            onPress={handleSubmit}
            activeScale={0.96}
            hapticType="notification"
            style={{ flex: 1 }}
            disabled={!canSubmit}>
            <View
              style={[
                styles.submitButton,
                {
                  backgroundColor: canSubmit ? theme.brand.coral : theme.colours.surface.secondary,
                  opacity: canSubmit ? 1 : 0.5,
                },
              ]}>
              <Text
                style={[
                  textStyles.labelLg,
                  {
                    color: canSubmit ? theme.colours.text.inverse : theme.colours.text.tertiary,
                  },
                ]}>
                Submit feedback
              </Text>
            </View>
          </TactilePress>
        </View>
        </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  reasonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  reasonChip: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    minHeight: 72,
    justifyContent: 'center',
  },
  freeTextSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  freeTextInput: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    minHeight: 80,
    fontSize: 15,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  submitButton: {
    height: 52,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});