import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';
import { useAppStore } from '@/store';
import { Button, IconButton, Tag } from '@/components/ui';
import { RefineSheet, FeedbackSheet, CharacterCounter } from '@/components/draft';
import type { Draft, Platform as DraftPlatform } from '@/store/slices/draftsSlice';
import { formatRelativeTime } from '@/utils/date';

const PLATFORM_LIMITS: Record<DraftPlatform, number> = {
  linkedin: 3000,
  x: 280,
};

export default function DraftDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();

  const drafts = useAppStore((s) => s.drafts);
  const editDraftBody = useAppStore((s) => s.editDraftBody);
  const approveDraft = useAppStore((s) => s.approveDraft);
  const submitFeedback = useAppStore((s) => s.submitFeedback);
  const refineDraft = useAppStore((s) => s.refineDraft);

  const draft = drafts.find((d) => d.id === id);

  const [isEditing, setIsEditing] = useState(false);
  const [editBody, setEditBody] = useState(draft?.body || '');
  const [showRefine, setShowRefine] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  // Thread navigation (simulated from threadCount)
  const threadDrafts = draft?.threadCount && draft.threadCount > 1
    ? drafts.filter((d) => d.body.substring(0, 30) === draft.body.substring(0, 30)).slice(0, draft.threadCount || 1)
    : [draft].filter((d): d is Draft => !!d);
  const threadIndex = threadDrafts.findIndex((d) => d.id === id);
  const hasPrev = threadIndex > 0;
  const hasNext = threadIndex < threadDrafts.length - 1;

  const handlePrev = useCallback(() => {
    if (hasPrev) {
      const prev = threadDrafts[threadIndex - 1];
      if (prev) router.replace(`/drafts/detail?id=${prev.id}`);
    }
  }, [hasPrev, threadDrafts, threadIndex, router]);

  const handleNext = useCallback(() => {
    if (hasNext) {
      const next = threadDrafts[threadIndex + 1];
      if (next) router.replace(`/drafts/detail?id=${next.id}`);
    }
  }, [hasNext, threadDrafts, threadIndex, router]);

  const handleSaveEdit = () => {
    if (draft) {
      editDraftBody(draft.id, editBody);
      setIsEditing(false);
    }
  };

  const handleApprove = () => {
    if (draft) {
      approveDraft(draft.id);
      router.back();
    }
  };

  const handleRefine = (instruction: string) => {
    if (draft) {
      refineDraft(draft.id, instruction);
    }
  };

  const handleFeedback = (reason: string, text?: string) => {
    if (draft) {
      submitFeedback(draft.id, reason, text);
      router.back();
    }
  };

  if (!draft) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]}>
        <View style={styles.header}>
          <IconButton icon="←" onPress={() => router.back()} />
          <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>Draft not found</Text>
          <View style={{ width: 44 }} />
        </View>
      </SafeAreaView>
    );
  }

  const limit = PLATFORM_LIMITS[draft.platform as DraftPlatform];
  const isOverLimit = editBody.length > limit;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <IconButton icon="←" onPress={() => router.back()} />
        <View style={{ alignItems: 'center' }}>
          <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
            {draft.threadCount && draft.threadCount > 1 ? `Thread (${threadIndex + 1}/${threadDrafts.length})` : 'Draft'}
          </Text>
          <Tag
            label={draft.platform === 'linkedin' ? 'LinkedIn' : 'X / Twitter'}
            colour={draft.platform === 'linkedin' ? theme.platform.linkedin : theme.platform.x}
            bgColour={
              draft.platform === 'linkedin'
                ? theme.platform.linkedinLight
                : theme.platform.xLight
            }
          />
        </View>
        <IconButton
          icon={isEditing ? '✓' : '✎'}
          onPress={() => {
            if (isEditing) {
              handleSaveEdit();
            } else {
              setEditBody(draft.body);
              setIsEditing(true);
            }
          }}
          colour={isEditing ? theme.colours.text.success : theme.colours.text.primary}
        />
      </View>

      {/* Thread nav */}
      {draft.threadCount && draft.threadCount > 1 && (
        <View style={styles.threadNav}>
          <Pressable onPress={handlePrev} disabled={!hasPrev} style={[styles.navArrow, !hasPrev && { opacity: 0.3 }]}>
            <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>← Prev</Text>
          </Pressable>
          <View style={[styles.threadDot, { backgroundColor: theme.colours.surface.tertiary }]}>
            <Text style={[textStyles.caption, { color: theme.colours.text.secondary }]}>
              Part {threadIndex + 1} of {threadDrafts.length}
            </Text>
          </View>
          <Pressable onPress={handleNext} disabled={!hasNext} style={[styles.navArrow, !hasNext && { opacity: 0.3 }]}>
            <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>Next →</Text>
          </Pressable>
        </View>
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Source dump — original raw dump text */}
          {draft.sourceDumpText ? (
            <View
              style={[
                styles.sourceDump,
                {
                  backgroundColor: theme.colours.surface.tertiary,
                  borderColor: theme.colours.border.subtle,
                },
              ]}>
              <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginBottom: spacing.xs }]}>
                from your dump
              </Text>
              <Text
                style={[textStyles.bodySm, { color: theme.colours.text.secondary, lineHeight: 20 }]}
                numberOfLines={8}>
                {draft.sourceDumpText}
              </Text>
            </View>
          ) : null}

          {/* Body */}
          {isEditing ? (
            <View>
              <TextInput
                multiline
                value={editBody}
                onChangeText={setEditBody}
                style={[
                  styles.editInput,
                  {
                    backgroundColor: theme.colours.surface.secondary,
                    color: theme.colours.text.primary,
                    borderColor: isOverLimit ? theme.colours.border.error : theme.colours.border.default,
                  },
                ]}
                textAlignVertical="top"
                autoFocus
              />
              <View style={{ marginTop: spacing.sm }}>
                <CharacterCounter current={editBody.length} max={limit} />
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.bodyCard,
                {
                  backgroundColor: theme.colours.surface.secondary,
                  borderColor: theme.colours.border.default,
                },
              ]}>
              <Text style={[textStyles.bodyLg, { color: theme.colours.text.primary, lineHeight: 26 }]}>
                {draft.body}
              </Text>
              <View style={{ marginTop: spacing.md, alignItems: 'flex-end' }}>
                <CharacterCounter current={draft.body.length} max={limit} />
              </View>
            </View>
          )}



          {/* Meta */}
          <View style={styles.meta}>
            <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
              Created {formatRelativeTime(draft.createdAt)}
            </Text>
            {draft.status !== 'new' && (
              <Text
                style={[
                  textStyles.caption,
                  {
                    color:
                      draft.status === 'approved'
                        ? theme.colours.text.success
                        : theme.colours.text.error,
                      fontFamily: theme.typography.family.bodySemi,
                  },
                ]}>
                {draft.status === 'approved' ? '✓ Approved' : draft.status === 'rejected' ? '✕ Rejected' : draft.status}
              </Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Actions */}
      {!isEditing && draft.status === 'new' && (
        <View style={[styles.actions, { borderTopColor: theme.colours.border.default }]}>
          <Button title="✕ Reject" onPress={() => setShowFeedback(true)} variant="danger" style={{ flex: 1 }} />
          <Button title="↻ Refine" onPress={() => setShowRefine(true)} variant="secondary" style={{ flex: 1 }} />
          <Button title="✓ Approve" onPress={handleApprove} variant="primary" style={{ flex: 1 }} />
        </View>
      )}

      {/* Sheets */}
      <RefineSheet visible={showRefine} onClose={() => setShowRefine(false)} onRefine={handleRefine} />
      <FeedbackSheet visible={showFeedback} onClose={() => setShowFeedback(false)} onSubmit={handleFeedback} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  threadNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  navArrow: {
    paddingVertical: spacing.xs,
  },
  threadDot: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  bodyCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  editInput: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    minHeight: 200,
    fontSize: 16,
    lineHeight: 24,
  },
  sourceDump: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    borderStyle: 'dashed',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    paddingBottom: spacing.lg,
  },
});
