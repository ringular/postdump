import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { Button, Slider, TagChip, Toggle } from '@/components/ui';
import { useAppStore } from '@/store';
import { type QuestionnaireData, DEFAULT_WRITING_STYLE } from '@/store/slices/userSlice';

const TOTAL_STEPS = 5;

const NICHE_OPTIONS = [
  'Tech', 'AI/ML', 'Startups', 'Design', 'Marketing',
  'Finance', 'Health', 'Career', 'Personal Growth',
];

export default function QuestionnaireScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const setQuestionnaire = useAppStore((s) => s.setQuestionnaire);

  // --- Step state ---
  const [step, setStep] = useState(1);

  // --- Step 1: Writing Style ---
  const [writingStyle, setWritingStyle] = useState(DEFAULT_WRITING_STYLE);

  // --- Step 2: Niche & Topics ---
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [customTopic, setCustomTopic] = useState('');

  const toggleTopic = useCallback((topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic)
        ? prev.filter((t) => t !== topic)
        : [...prev, topic],
    );
  }, []);

  const addCustomTopic = useCallback(() => {
    const trimmed = customTopic.trim();
    if (trimmed && !selectedTopics.includes(trimmed)) {
      setSelectedTopics((prev) => [...prev, trimmed]);
      setCustomTopic('');
    }
  }, [customTopic, selectedTopics]);

  // --- Step 3: Guardrails (topics to avoid) ---
  const [guardedTopics, setGuardedTopics] = useState<string[]>([]);
  const [customGuardTopic, setCustomGuardTopic] = useState('');
  const [factualAccuracy, setFactualAccuracy] = useState(false);

  const toggleGuardTopic = useCallback((topic: string) => {
    setGuardedTopics((prev) =>
      prev.includes(topic)
        ? prev.filter((t) => t !== topic)
        : [...prev, topic],
    );
  }, []);

  const addCustomGuardTopic = useCallback(() => {
    const trimmed = customGuardTopic.trim();
    if (trimmed && !guardedTopics.includes(trimmed)) {
      setGuardedTopics((prev) => [...prev, trimmed]);
      setCustomGuardTopic('');
    }
  }, [customGuardTopic, guardedTopics]);

  // --- Step 4: Gold Standard Posts ---
  const [goldPosts, setGoldPosts] = useState<string[]>([]);

  const addGoldPost = useCallback(() => {
    setGoldPosts((prev) => [...prev, '']);
  }, []);

  const updateGoldPost = useCallback((index: number, value: string) => {
    setGoldPosts((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }, []);

  const removeGoldPost = useCallback((index: number) => {
    setGoldPosts((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // --- Step 5: Target Platforms ---
  const [linkedin, setLinkedin] = useState(false);
  const [x, setX] = useState(false);

  // --- Validation ---
  const isStepValid = () => {
    switch (step) {
      case 1:
        return true; // sliders always have values
      case 2:
        return selectedTopics.length > 0;
      case 3:
        return true; // guardrails text is optional
      case 4:
        return true; // optional
      case 5:
        return linkedin || x;
      default:
        return false;
    }
  };

  const handleContinue = () => {
    if (step < TOTAL_STEPS) {
      setStep((s) => s + 1);
    } else {
      // Submit
      const data: QuestionnaireData = {
        writingStyle,
        nicheTopics: selectedTopics,
        guardrails: guardedTopics.join(', '),
        factualAccuracy,
        goldStandardPosts: goldPosts.filter((p) => p.trim().length > 0),
        targetPlatforms: [
          ...(linkedin ? ['linkedin' as const] : []),
          ...(x ? ['x' as const] : []),
        ],
      };
      setQuestionnaire(data);
      // Also seed the guardrails slice
      useAppStore.getState().setNoGoTopics(guardedTopics);
      router.push('/connect');
    }
  };

  const handleBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  const bg = theme.colours.background.primary;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
      {/* Step indicator */}
      <View style={styles.stepIndicator}>
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.stepDot,
              {
                backgroundColor:
                  i + 1 <= step ? theme.brand.primary : theme.colours.surface.tertiary,
              },
            ]}
          />
        ))}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardWrap}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ===== STEP 1: Writing Style ===== */}
          {step === 1 && (
            <View style={styles.stepPanel}>
              <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
                How would you describe your writing style?
              </Text>

              <Slider
                label="Tone"
                leftLabel="Casual"
                rightLabel="Formal"
                value={writingStyle.casualFormal}
                onValueChange={(v) =>
                  setWritingStyle((prev) => ({ ...prev, casualFormal: v }))
                }
              />
              <Slider
                label="Approach"
                leftLabel="Story-driven"
                rightLabel="Data-driven"
                value={writingStyle.storyData}
                onValueChange={(v) =>
                  setWritingStyle((prev) => ({ ...prev, storyData: v }))
                }
              />
              <Slider
                label="Risk"
                leftLabel="Provocative"
                rightLabel="Safe"
                value={writingStyle.provocativeSafe}
                onValueChange={(v) =>
                  setWritingStyle((prev) => ({ ...prev, provocativeSafe: v }))
                }
              />
              <Slider
                label="Mood"
                leftLabel="Humorous"
                rightLabel="Serious"
                value={writingStyle.humorousSerious}
                onValueChange={(v) =>
                  setWritingStyle((prev) => ({ ...prev, humorousSerious: v }))
                }
              />
            </View>
          )}

          {/* ===== STEP 2: Niche & Topics ===== */}
          {step === 2 && (
            <View style={styles.stepPanel}>
              <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
                What topics do you write about?
              </Text>
              <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginBottom: spacing.md }]}>
                Select at least one.
              </Text>

              <View style={styles.chipGrid}>
                {NICHE_OPTIONS.map((topic) => (
                  <TagChip
                    key={topic}
                    label={topic}
                    selected={selectedTopics.includes(topic)}
                    onPress={() => toggleTopic(topic)}
                  />
                ))}
                {selectedTopics
                  .filter((t) => !NICHE_OPTIONS.includes(t))
                  .map((topic) => (
                    <TagChip
                      key={topic}
                      label={topic}
                      selected
                      onPress={() => toggleTopic(topic)}
                    />
                  ))}
              </View>

              <View style={styles.customInputRow}>
                <TextInput
                  value={customTopic}
                  onChangeText={setCustomTopic}
                  placeholder="Add your own..."
                  placeholderTextColor={theme.colours.text.tertiary}
                  style={[
                    styles.customInput,
                    {
                      color: theme.colours.text.primary,
                      backgroundColor: theme.colours.surface.secondary,
                      borderColor: theme.colours.border.default,
                    },
                  ]}
                  onSubmitEditing={addCustomTopic}
                  returnKeyType="done"
                />
                <View style={{ marginLeft: spacing.sm }}>
                  <Button
                    title="Add"
                    onPress={addCustomTopic}
                    size="sm"
                    variant="secondary"
                  />
                </View>
              </View>
            </View>
          )}

          {/* ===== STEP 3: Guardrails (topics to avoid) ===== */}
          {step === 3 && (
            <View style={styles.stepPanel}>
              <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
                Any topics or words you&apos;d like to avoid?
              </Text>
              <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginBottom: spacing.md }]}>
                Tap to select, or type your own below.
              </Text>

              <View style={styles.chipGrid}>
                {NICHE_OPTIONS.map((topic) => (
                  <TagChip
                    key={topic}
                    label={topic}
                    selected={guardedTopics.includes(topic)}
                    onPress={() => toggleGuardTopic(topic)}
                  />
                ))}
                {guardedTopics
                  .filter((t) => !NICHE_OPTIONS.includes(t))
                  .map((topic) => (
                    <TagChip
                      key={topic}
                      label={topic}
                      selected
                      onPress={() => toggleGuardTopic(topic)}
                    />
                  ))}
              </View>

              <View style={styles.customInputRow}>
                <TextInput
                  value={customGuardTopic}
                  onChangeText={setCustomGuardTopic}
                  placeholder="Add your own..."
                  placeholderTextColor={theme.colours.text.tertiary}
                  style={[
                    styles.customInput,
                    {
                      color: theme.colours.text.primary,
                      backgroundColor: theme.colours.surface.secondary,
                      borderColor: theme.colours.border.default,
                    },
                  ]}
                  onSubmitEditing={addCustomGuardTopic}
                  returnKeyType="done"
                />
                <View style={{ marginLeft: spacing.sm }}>
                  <Button
                    title="Add"
                    onPress={addCustomGuardTopic}
                    size="sm"
                    variant="secondary"
                  />
                </View>
              </View>

              <View style={{ marginTop: spacing.lg }}>
                <Toggle
                  label="Factual accuracy mode"
                  value={factualAccuracy}
                  onValueChange={setFactualAccuracy}
                />
                <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginTop: spacing.xs }]}>
                  AI won&apos;t introduce claims not in your input.
                </Text>
              </View>
            </View>
          )}

          {/* ===== STEP 4: Gold Standard Posts ===== */}
          {step === 4 && (
            <View style={styles.stepPanel}>
              <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
                Paste posts you're proud of
              </Text>
              <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginBottom: spacing.md }]}>
                Optional — these help the AI match your voice.
              </Text>

              {goldPosts.map((post, i) => (
                <View key={i} style={styles.postCard}>
                  <View style={styles.postCardHeader}>
                    <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
                      Post {i + 1}
                    </Text>
                    <Pressable onPress={() => removeGoldPost(i)}>
                      <Text style={{ color: theme.colours.text.error, fontSize: 20, fontWeight: '600' }}>
                        ×
                      </Text>
                    </Pressable>
                  </View>
                  <TextInput
                    value={post}
                    onChangeText={(v) => updateGoldPost(i, v)}
                    placeholder="Paste your best post here..."
                    placeholderTextColor={theme.colours.text.tertiary}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    style={[
                      styles.postInput,
                      {
                        color: theme.colours.text.primary,
                        backgroundColor: theme.colours.surface.secondary,
                        borderColor: theme.colours.border.default,
                      },
                    ]}
                  />
                </View>
              ))}

              <View style={{ marginTop: spacing.md }}>
                <Button
                  title="+ Add Post"
                  onPress={addGoldPost}
                  size="sm"
                  variant="secondary"
                />
              </View>
            </View>
          )}

          {/* ===== STEP 5: Target Platforms ===== */}
          {step === 5 && (
            <View style={styles.stepPanel}>
              <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>
                Where do you want to post?
              </Text>
              <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginBottom: spacing.lg }]}>
                Select at least one platform.
              </Text>

              <Toggle
                label="LinkedIn"
                value={linkedin}
                onValueChange={setLinkedin}
              />
              <Toggle
                label="X / Twitter"
                value={x}
                onValueChange={setX}
              />

              {!isStepValid() && (
                <Text style={[textStyles.caption, { color: theme.colours.text.error, marginTop: spacing.md }]}>
                  Please select at least one platform to continue.
                </Text>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom action bar */}
      <View style={[styles.bottomBar, { borderTopColor: theme.colours.border.default }]}>
        {step > 1 ? (
          <Button
            title="Back"
            onPress={handleBack}
            variant="ghost"
            size="md"
          />
        ) : (
          <View style={{ width: 80 }} />
        )}

        <Button
          title={step === TOTAL_STEPS ? 'Continue' : 'Next'}
          onPress={handleContinue}
          size="md"
          disabled={!isStepValid()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  keyboardWrap: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  stepPanel: {
    paddingTop: spacing.md,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
    marginBottom: spacing.md,
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    fontSize: 14,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: 14,
    minHeight: 100,
  },
  postCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  postCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  postInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: 14,
    minHeight: 100,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
});
