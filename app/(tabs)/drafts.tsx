/**
 * Drafts Screen — Phase C: Tinder-like card stack
 *
 * Shows new drafts and reply drafts one at a time in a swipable card stack.
 * Swipe left = reject (feedback), swipe right = approve,
 * swipe up = refine, tap = detail view with source dump.
 */
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/LoadingSkeleton';
import { TactilePress } from '@/components/ui/TactilePress';
import { SwipeStack } from '@/components/draft/SwipeStack';
import { FilterModal, type FilterState } from '@/components/draft/FilterModal';
import { FeedbackSheet } from '@/components/draft/FeedbackSheet';
import { RefineSheet } from '@/components/draft/RefineSheet';
import { MagnifyingGlass, Gear, NotePencil } from 'phosphor-react-native';
import { router } from 'expo-router';
import type { Draft } from '@/store/slices/draftsSlice';

const FILTERS: Array<{ key: 'all' | 'linkedin' | 'x' | 'rejected'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'x', label: 'X' },
  { key: 'rejected', label: 'Rejected' },
];

export default function DraftsScreen() {
  const { theme } = useTheme();

  const drafts = useAppStore((s) => s.drafts);
  const draftFilter = useAppStore((s) => s.filterPlatform);
  const draftQuery = useAppStore((s) => s.draftQuery);
  const setDraftFilter = useAppStore((s) => s.setFilterPlatform);
  const setDraftQuery = useAppStore((s) => s.setDraftQuery);
  const fetchDrafts = useAppStore((s) => s.fetchDrafts);
  const fetchApprove = useAppStore((s) => s.fetchApprove);
  const fetchReject = useAppStore((s) => s.fetchReject);
  const fetchRefine = useAppStore((s) => s.fetchRefine);
  const refineDraft = useAppStore((s) => s.refineDraft);
  const userId = useAppStore((s) => s.userId);
  const isLoading = useAppStore((s) => s.isLoading);

  // Replies slice methods for reply-type drafts
  const fetchReplies = useAppStore((s) => s.fetchReplies);
  const approveReply = useAppStore((s) => s.approveReply);
  const rejectReply = useAppStore((s) => s.rejectReply);
  const refineReply = useAppStore((s) => s.refineReply);

  const [searchFocus, setSearchFocus] = useState(false);
  const [refineSheetVisible, setRefineSheetVisible] = useState(false);
  const [feedbackSheetVisible, setFeedbackSheetVisible] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);

  // Filter state
  const [filterState, setFilterState] = useState<FilterState>({
    type: 'all',
    platform: 'all',
    status: 'all',
  });

  useEffect(() => {
    if (userId) {
      fetchDrafts(userId);
      fetchReplies(userId);
    }
  }, [userId]);

  // ── Filtering (memoized — prevents cascading re-renders from fresh array references) ──
  const filtered = useMemo(() => {
    const seen = new Set<string>();
    return drafts.filter((d) => {
    // Legacy platform filter chip
    if (draftFilter === 'rejected' && d.status !== 'rejected') return false;
    if (draftFilter !== 'all' && draftFilter !== 'rejected' && d.platform !== draftFilter) return false;

    // Modal filter: type
    if (filterState.type === 'post' && d.draftType !== 'post') return false;
    if (filterState.type === 'reply' && d.draftType !== 'reply') return false;

    // Modal filter: platform
    if (filterState.platform !== 'all' && d.platform !== filterState.platform) return false;

    // Modal filter: status
    if (filterState.status !== 'all' && d.status !== filterState.status) return false;

    // Search query
    const q = draftQuery.toLowerCase();
    if (q && !d.body.toLowerCase().includes(q)) return false;

    // Deduplicate by ID
    if (seen.has(d.id)) return false;
    seen.add(d.id);

    return true;
  });
  }, [drafts, draftFilter, draftQuery, filterState.type, filterState.platform, filterState.status]);

  // ── Swipe callbacks (routes to correct slice based on draftType) ──

  const handleApprove = useCallback(
    async (draft: Draft) => {
      const store = useAppStore.getState();

      if (draft.draftType === 'reply') {
        await store.approveReply(draft.id);
      } else {
        if (store.fetchApprove) {
          await store.fetchApprove(draft.id);
        }
        if (store.rebalanceSchedule && store.userId) {
          await store.rebalanceSchedule(store.userId, draft.platform as 'linkedin' | 'x');
        }
      }
    },
    [fetchApprove],
  );

  const handleReject = useCallback((draft: Draft) => {
    setActiveDraftId(draft.id);
    setFeedbackSheetVisible(true);
  }, []);

  const handleRefine = useCallback((draft: Draft) => {
    setActiveDraftId(draft.id);
    setRefineSheetVisible(true);
  }, []);

  const handleTap = useCallback((draft: Draft) => {
    router.push(`/drafts/detail?id=${draft.id}`);
  }, []);

  const handleFeedbackSubmit = useCallback(
    (reason: string, text?: string) => {
      if (!activeDraftId) return;
      const store = useAppStore.getState();
      const draft = store.drafts.find((d: Draft) => d.id === activeDraftId);
      if (draft?.draftType === 'reply') {
        store.rejectReply(activeDraftId, reason, text);
      } else if (store.fetchReject) {
        store.fetchReject(activeDraftId, reason, text);
      }
      setActiveDraftId(null);
    },
    [activeDraftId, fetchReject],
  );

  const handleRefineSubmit = useCallback(
    (instruction: string) => {
      if (!activeDraftId) return;
      const store = useAppStore.getState();
      const draft = store.drafts.find((d: Draft) => d.id === activeDraftId);
      if (draft?.draftType === 'reply') {
        store.refineReply(activeDraftId, instruction);
      } else {
        store.refineDraft(activeDraftId, instruction);
        if (store.fetchRefine) store.fetchRefine(activeDraftId, instruction);
      }
      setActiveDraftId(null);
    },
    [activeDraftId, refineDraft, fetchRefine],
  );

  // ── Counts ──
  const postCount = drafts.filter((d) => d.draftType !== 'reply').length;
  const replyCount = drafts.filter((d) => d.draftType === 'reply').length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colours.background.primary }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[textStyles.h3, { color: theme.colours.text.primary }]}>Drafts</Text>
          <Text style={[textStyles.bodySm, { color: theme.colours.text.secondary }]}>
            {isLoading
              ? 'Loading...'
              : `${postCount} post${postCount === 1 ? '' : 's'}, ${replyCount} repl${replyCount === 1 ? 'y' : 'ies'}`}
          </Text>
        </View>
        <TactilePress onPress={() => router.push('/settings')} activeScale={0.9} hapticType="selection">
          <Gear size={24} color={theme.colours.text.primary} weight="fill" />
        </TactilePress>
      </View>

      {/* Search + Filter */}
      <View style={styles.searchWrap}>
        <View style={[
          styles.searchInputWrap,
          {
            backgroundColor: theme.colours.surface.secondary,
            borderColor: searchFocus ? theme.brand.coral : theme.colours.border.default,
            borderWidth: searchFocus ? 2 : 1,
          },
        ]}>
          <MagnifyingGlass size={18} color={theme.colours.text.tertiary} weight="fill" style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: theme.colours.text.primary }]}
            placeholder="Search drafts..."
            placeholderTextColor={theme.colours.text.tertiary}
            value={draftQuery}
            onChangeText={setDraftQuery}
            onFocus={() => setSearchFocus(true)}
            onBlur={() => setSearchFocus(false)}
            accessibilityLabel="Search drafts"
          />
          <FilterModal current={filterState} onApply={setFilterState} />
        </View>
      </View>

      {/* Filter Chips (legacy platform filter) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChips}
        style={{ flexGrow: 0 }}>
        {FILTERS.map((f) => (
          <TactilePress
            key={f.key}
            onPress={() => setDraftFilter(f.key)}
            activeScale={0.96}
            hapticType="selection">
            <View
              style={[
                styles.chip,
                {
                  backgroundColor:
                    draftFilter === f.key ? theme.brand.coral : theme.colours.surface.secondary,
                  borderWidth: 1,
                  borderColor: draftFilter === f.key ? theme.brand.coral : theme.colours.border.default,
                },
              ]}>
              <Text
                style={[
                  textStyles.bodySm,
                  {
                    color: draftFilter === f.key ? theme.colours.text.inverse : theme.colours.text.primary,
                    fontFamily: draftFilter === f.key ? theme.typography.family.bodySemi : theme.typography.family.body,
                  },
                ]}>
                {f.label}
              </Text>
            </View>
          </TactilePress>
        ))}
      </ScrollView>

      {/* Content — unified SwipeStack for all drafts (posts + replies) */}
      {isLoading ? (
        <SkeletonList count={3} linesPerCard={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<NotePencil size={28} color={theme.colours.text.secondary} weight="duotone" />}
          title="No drafts yet"
          subtitle="Head to the Dump tab and drop a voice memo, a link, or some raw thoughts. We'll turn them into polished drafts."
          actionLabel="Create a dump"
          onAction={() => router.push('/(tabs)/dump')}
          variant="card"
        />
      ) : draftFilter === 'rejected' ? (
        <ScrollView
          contentContainerStyle={styles.rejectedList}
          showsVerticalScrollIndicator={false}>
          {filtered.map((draft) => (
            <TactilePress
              key={draft.id}
              onPress={() => router.push(`/drafts/detail?id=${draft.id}`)}
              activeScale={0.98}>
              <View
                style={[styles.rejectedCard, { backgroundColor: theme.colours.surface.secondary, borderColor: theme.colours.border.default }]}>
                <View style={styles.rejectedMeta}>
                  <View
                    style={[
                      styles.platformBadge,
                      { backgroundColor: draft.platform === 'linkedin' ? theme.platform.linkedinLight : theme.platform.xLight },
                    ]}>
                    <Text
                      style={[
                        textStyles.caption,
                        { color: draft.platform === 'linkedin' ? theme.platform.linkedin : theme.platform.x, fontFamily: theme.typography.family.bodySemi },
                      ]}>
                      {draft.platform === 'linkedin' ? 'LI' : 'X'}
                    </Text>
                  </View>
                  <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
                    {draft.draftType === 'reply' ? 'Reply' : `${draft.wordCount ?? draft.body.split(/\s+/).length} words`}
                  </Text>
                </View>
                <Text
                  style={[textStyles.body, { color: theme.colours.text.primary }]}
                  numberOfLines={4}>
                  {draft.body}
                </Text>
                {draft.feedback && (
                  <View style={[styles.feedbackBadge, { backgroundColor: theme.colours.surface.primary, borderColor: theme.colours.border.default }]}>
                    <Text style={[textStyles.caption, { color: theme.colours.text.secondary }]}>
                      {draft.feedback.reason}: {draft.feedback.text || 'No additional notes'}
                    </Text>
                  </View>
                )}
              </View>
            </TactilePress>
          ))}
        </ScrollView>
      ) : (
        <SwipeStack
          drafts={filtered}
          onApprove={handleApprove}
          onReject={handleReject}
          onRefine={handleRefine}
          onTap={handleTap}
          disabled={refineSheetVisible || feedbackSheetVisible}
        />
      )}

      {/* Sheets */}
      <FeedbackSheet
        visible={feedbackSheetVisible}
        onClose={() => { setFeedbackSheetVisible(false); setActiveDraftId(null); }}
        onSubmit={handleFeedbackSubmit}
      />
      <RefineSheet
        visible={refineSheetVisible}
        onClose={() => { setRefineSheetVisible(false); setActiveDraftId(null); }}
        onRefine={handleRefineSubmit}
        draftBody={activeDraftId ? filtered.find(d => d.id === activeDraftId)?.body : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  searchWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
  },
  searchIcon: { marginRight: spacing.xs },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Outfit_400Regular',
  },
  filterChips: {
    paddingLeft: spacing.lg,
    paddingRight: spacing.xl,
    flexDirection: 'row',
    gap: 8,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  chip: {
    height: 40,
    paddingHorizontal: spacing.md,
    paddingVertical: 0,
    justifyContent: 'center',
    borderRadius: borderRadius.md,
    minWidth: 60,
    alignItems: 'center',
  },
  rejectedList: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 120,
    gap: spacing.md,
  },
  rejectedCard: {
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing.sm,
  },
  rejectedMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  platformBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  feedbackBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    marginTop: spacing.xs,
  },
});
