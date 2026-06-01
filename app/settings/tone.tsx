import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAppStore } from '@/store';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { ArrowLeft } from 'phosphor-react-native';

const FORMALITY_OPTS: Array<'casual' | 'neutral' | 'formal'> = ['casual', 'neutral', 'formal'];
const VERBOSITY_OPTS: Array<'concise' | 'balanced' | 'detailed'> = ['concise', 'balanced', 'detailed'];
const EMOJI_OPTS: Array<'none' | 'minimal' | 'moderate' | 'heavy'> = ['none', 'minimal', 'moderate', 'heavy'];

export default function ToneScreen() {
  const { theme } = useTheme();
  const formality = useAppStore((s) => s.formality);
  const verbosity = useAppStore((s) => s.verbosity);
  const emojiUsage = useAppStore((s) => s.emojiUsage);
  const personaName = useAppStore((s) => s.personaName);
  const personaDescription = useAppStore((s) => s.personaDescription);
  const setFormality = useAppStore((s) => s.setFormality);
  const setVerbosity = useAppStore((s) => s.setVerbosity);
  const setEmojiUsage = useAppStore((s) => s.setEmojiUsage);
  const setPersona = useAppStore((s) => s.setPersona);

  const [localName, setLocalName] = useState(personaName);
  const [localDesc, setLocalDesc] = useState(personaDescription);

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
            Tone & Brand Voice
          </Text>
        </View>

        {/* Formality */}
        <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginBottom: spacing.sm }]}>
          Formality
        </Text>
        <View style={styles.segRow}>
          {FORMALITY_OPTS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => setFormality(opt)}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    formality === opt ? theme.brand.primary : theme.colours.surface.secondary,
                },
              ]}>
              <Text
                style={[
                  textStyles.bodySm,
                  {
                    color:
                      formality === opt ? theme.colours.text.inverse : theme.colours.text.secondary,
                    fontFamily: formality === opt ? theme.typography.family.bodySemi : theme.typography.family.body,
                    textTransform: 'capitalize',
                  },
                ]}>
                {opt}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Verbosity */}
        <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          Verbosity
        </Text>
        <View style={styles.segRow}>
          {VERBOSITY_OPTS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => setVerbosity(opt)}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    verbosity === opt ? theme.brand.primary : theme.colours.surface.secondary,
                },
              ]}>
              <Text
                style={[
                  textStyles.bodySm,
                  {
                    color:
                      verbosity === opt ? theme.colours.text.inverse : theme.colours.text.secondary,
                    fontFamily: verbosity === opt ? theme.typography.family.bodySemi : theme.typography.family.body,
                    textTransform: 'capitalize',
                  },
                ]}>
                {opt}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Emoji Usage */}
        <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          Emoji Usage
        </Text>
        <View style={styles.segRow}>
          {EMOJI_OPTS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => setEmojiUsage(opt)}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    emojiUsage === opt ? theme.brand.primary : theme.colours.surface.secondary,
                },
              ]}>
              <Text
                style={[
                  textStyles.bodySm,
                  {
                    color:
                      emojiUsage === opt ? theme.colours.text.inverse : theme.colours.text.secondary,
                    fontFamily: emojiUsage === opt ? theme.typography.family.bodySemi : theme.typography.family.body,
                    textTransform: 'capitalize',
                  },
                ]}>
                {opt}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Persona */}
        <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          Persona Name
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.colours.surface.secondary,
              color: theme.colours.text.primary,
              borderColor: theme.colours.border.default,
            },
          ]}
          placeholder="e.g. The Pragmatic Optimist"
          placeholderTextColor={theme.colours.text.tertiary}
          value={localName}
          onChangeText={setLocalName}
          onBlur={() => setPersona(localName, localDesc)}
        />

        <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          Persona Description
        </Text>
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            {
              backgroundColor: theme.colours.surface.secondary,
              color: theme.colours.text.primary,
              borderColor: theme.colours.border.default,
            },
          ]}
          placeholder="Describe your voice in a few sentences..."
          placeholderTextColor={theme.colours.text.tertiary}
          value={localDesc}
          onChangeText={setLocalDesc}
          onBlur={() => setPersona(localName, localDesc)}
          multiline
        />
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
  segRow: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  input: {
    height: 44,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    borderWidth: 1,
  },
  textArea: {
    height: 100,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
});
