import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAppStore } from '@/store';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { ArrowLeft } from 'phosphor-react-native';

const PRESET_TOPICS = [
  'Politics', 'Religion', 'Health Advice', 'Finance', 'Personal Life',
  'Family', 'Current Events', 'Controversy', 'Competitors', 'Unverified Claims',
];

const PRESET_PHRASES = [
  'game-changer', 'revolutionary', 'secret sauce', 'hack', 'growth hack',
  'crushing it', 'killing it', 'rockstar', 'ninja', 'guru',
];

export default function GuardrailsScreen() {
  const { theme } = useTheme();
  const noGoTopics = useAppStore((s) => s.noGoTopics);
  const bannedPhrases = useAppStore((s) => s.bannedPhrases);
  const autoApproveThreshold = useAppStore((s) => s.autoApproveThreshold);
  const requireApprovalForThreads = useAppStore((s) => s.requireApprovalForThreads);
  const addNoGoTopic = useAppStore((s) => s.addNoGoTopic);
  const removeNoGoTopic = useAppStore((s) => s.removeNoGoTopic);
  const addBannedPhrase = useAppStore((s) => s.addBannedPhrase);
  const removeBannedPhrase = useAppStore((s) => s.removeBannedPhrase);
  const setAutoApproveThreshold = useAppStore((s) => s.setAutoApproveThreshold);
  const setRequireApproval = useAppStore((s) => s.setRequireApproval);

  const [topicInput, setTopicInput] = useState('');
  const [phraseInput, setPhraseInput] = useState('');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}>
            <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
          </Pressable>
          <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
            Guardrails
          </Text>
        </View>

        {/* Auto-approve threshold */}
        <View style={styles.section}>
          <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginBottom: spacing.sm }]}>
            Auto-approve threshold
          </Text>
          <View style={styles.row}>
            <Pressable
              onPress={() => setAutoApproveThreshold(Math.max(0, autoApproveThreshold - 5))}
              style={styles.thumbBtn}>
              <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>−</Text>
            </Pressable>
            <Text style={[textStyles.h3, { color: theme.colours.text.primary, minWidth: 60, textAlign: 'center' }]}>
              {autoApproveThreshold}%
            </Text>
            <Pressable
              onPress={() => setAutoApproveThreshold(Math.min(100, autoApproveThreshold + 5))}
              style={styles.thumbBtn}>
              <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>+</Text>
            </Pressable>
          </View>
        </View>

        {/* Require approval for threads */}
        <View style={[styles.row, styles.section]}>
          <Text style={[textStyles.body, { color: theme.colours.text.primary }]}>Require approval for threads</Text>
          <Switch value={requireApprovalForThreads} onValueChange={setRequireApproval} />
        </View>

        {/* No-go topics */}
        <View style={styles.section}>
          <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginBottom: spacing.sm }]}>
            Topics to avoid
          </Text>
          {/* Preset pill chips */}
          <View style={[styles.tagRow, { marginBottom: spacing.sm }]}>
            {PRESET_TOPICS.map((topic) => {
              const isActive = noGoTopics.includes(topic);
              return (
                <Pressable
                  key={topic}
                  onPress={() => isActive ? removeNoGoTopic(topic) : addNoGoTopic(topic)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: isActive
                        ? theme.brand.primary
                        : theme.colours.surface.secondary,
                      borderColor: isActive
                        ? theme.brand.primary
                        : theme.colours.border.default,
                    },
                  ]}>
                  <Text
                    style={[
                      textStyles.bodySm,
                      {
                        color: isActive
                          ? theme.colours.text.inverse
                          : theme.colours.text.secondary,
                        fontFamily: isActive
                          ? theme.typography.family.bodySemi
                          : theme.typography.family.body,
                      },
                    ]}>
                    {topic}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {/* Selected topics (removable tags) */}
          {noGoTopics.filter((t) => !PRESET_TOPICS.includes(t)).length > 0 && (
            <View style={[styles.tagRow, { marginBottom: spacing.xs }]}>
              {noGoTopics.filter((t) => !PRESET_TOPICS.includes(t)).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => removeNoGoTopic(t)}
                  style={[styles.pill, { backgroundColor: theme.brand.primary }]}>
                  <Text style={[textStyles.bodySm, { color: theme.colours.text.inverse }]}>
                    {t} ✕
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {/* Custom topic input */}
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colours.surface.secondary,
                color: theme.colours.text.primary,
                borderColor: theme.colours.border.default,
              },
            ]}
            placeholder="Add custom topic..."
            placeholderTextColor={theme.colours.text.tertiary}
            value={topicInput}
            onChangeText={setTopicInput}
            onSubmitEditing={() => {
              if (topicInput.trim()) {
                addNoGoTopic(topicInput.trim());
                setTopicInput('');
              }
            }}
            returnKeyType="done"
          />
        </View>

        {/* Banned phrases */}
        <View style={styles.section}>
          <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginBottom: spacing.sm }]}>
            Words / phrases to avoid
          </Text>
          {/* Preset phrase pills */}
          <View style={[styles.tagRow, { marginBottom: spacing.sm }]}>
            {PRESET_PHRASES.map((phrase) => {
              const isActive = bannedPhrases.includes(phrase);
              return (
                <Pressable
                  key={phrase}
                  onPress={() => isActive ? removeBannedPhrase(phrase) : addBannedPhrase(phrase)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: isActive
                        ? theme.brand.primary
                        : theme.colours.surface.secondary,
                      borderColor: isActive
                        ? theme.brand.primary
                        : theme.colours.border.default,
                    },
                  ]}>
                  <Text
                    style={[
                      textStyles.bodySm,
                      {
                        color: isActive
                          ? theme.colours.text.inverse
                          : theme.colours.text.secondary,
                        fontFamily: isActive
                          ? theme.typography.family.bodySemi
                          : theme.typography.family.body,
                      },
                    ]}>
                    {phrase}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {/* Custom phrases (removable) */}
          {bannedPhrases.filter((p) => !PRESET_PHRASES.includes(p)).length > 0 && (
            <View style={[styles.tagRow, { marginBottom: spacing.xs }]}>
              {bannedPhrases.filter((p) => !PRESET_PHRASES.includes(p)).map((p) => (
                <Pressable
                  key={p}
                  onPress={() => removeBannedPhrase(p)}
                  style={[styles.pill, { backgroundColor: theme.brand.primary }]}>
                  <Text style={[textStyles.bodySm, { color: theme.colours.text.inverse }]}>
                    {p} ✕
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {/* Custom phrase input */}
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colours.surface.secondary,
                color: theme.colours.text.primary,
                borderColor: theme.colours.border.default,
              },
            ]}
            placeholder="Add custom phrase..."
            placeholderTextColor={theme.colours.text.tertiary}
            value={phraseInput}
            onChangeText={setPhraseInput}
            onSubmitEditing={() => {
              if (phraseInput.trim()) {
                addBannedPhrase(phraseInput.trim());
                setPhraseInput('');
              }
            }}
            returnKeyType="done"
          />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg, gap: spacing.md },
  backBtn: { padding: spacing.xs },
  section: { marginBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  thumbBtn: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    minHeight: 36,
  },
  input: {
    height: 44,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    borderWidth: 1,
  },
});
