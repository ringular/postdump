import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';
import { Card } from '@/components/ui';
import { ArrowLeft } from 'phosphor-react-native';

const FAQS = [
  {
    q: 'How does PostDump work?',
    a: 'PostDump captures your raw ideas (the "Dump"), analyses them with AI, and turns them into polished drafts for LinkedIn and X. You review, approve, and schedule — we handle the rest.',
  },
  {
    q: 'Is my data private?',
    a: 'Yes. All drafts and raw dumps are stored locally on your device. We do not upload your content to any server.',
  },
  {
    q: 'Can I edit drafts before posting?',
    a: 'Absolutely. Tap any draft to open the detail view, then tap the pencil icon to edit inline.',
  },
  {
    q: 'What platforms are supported?',
    a: 'Currently LinkedIn and X (Twitter). More platforms coming soon.',
  },
  {
    q: 'How do I connect my accounts?',
    a: 'Go to Settings → LinkedIn / X Accounts and follow the OAuth flow.',
  },
];

export default function HelpScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <ArrowLeft size={24} color={theme.colours.text.primary} weight="bold" />
        </Pressable>
        <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>Help</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[textStyles.h3, { color: theme.colours.text.primary, marginBottom: spacing.md }]}>
          Frequently Asked Questions
        </Text>

        {FAQS.map((faq, i) => (
          <Pressable
            key={i}
            onPress={() => setOpenIndex(openIndex === i ? null : i)}
            style={[
              styles.faqItem,
              {
                backgroundColor: theme.colours.surface.secondary,
                borderColor: theme.colours.border.default,
              },
            ]}>
            <View style={styles.faqHeader}>
              <Text style={[textStyles.labelLg, { color: theme.colours.text.primary, flex: 1 }]}>
                {faq.q}
              </Text>
              <Text style={[textStyles.h4, { color: theme.colours.text.tertiary }]}>
                {openIndex === i ? '−' : '+'}
              </Text>
            </View>
            {openIndex === i && (
              <Text style={[textStyles.body, { color: theme.colours.text.secondary, marginTop: spacing.sm }]}>
                {faq.a}
              </Text>
            )}
          </Pressable>
        ))}

        <View style={[styles.contactBox, { borderColor: theme.colours.border.default }]}>
          <Text style={[textStyles.bodySm, { color: theme.colours.text.tertiary, textAlign: 'center' }]}>
            Still need help?
Email us at support@postdump.app
          </Text>
        </View>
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
  faqItem: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contactBox: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
});
