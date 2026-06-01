import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, LayoutAnimation, Platform, UIManager } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { useTheme, springPhysics, spacing, borderRadius, textStyles } from '@/theme';
import { useAppStore } from '@/store';
import { Tag } from '@/components/ui';
import { CharacterCounter } from './CharacterCounter';
import {
  XCircle,
  X,
  Check,
  CheckCircle,
  ArrowsClockwise,
  ImageSquare,
  TextIndent,
  ThumbsUp,
  ChatCircle,
  ShareNetwork,
  Heart,
  Repeat,
  Eye,
} from 'phosphor-react-native';
import type { Draft, SourcePostAuthor } from '@/store/slices/draftsSlice';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.33;

// LayoutAnimation is always enabled in New Architecture.
// The deprecated setLayoutAnimationEnabledExperimental call
// is unnecessary on Fabric renderer (Expo SDK 52+).
const VERTICAL_THRESHOLD = 140;
const EXIT_DURATION = 300;
const MAX_VISIBLE_STACK = 3;

const PLATFORM_LIMITS: Record<string, number> = {
  linkedin: 3000,
  x: 280,
};

export interface SwipeStackProps {
  drafts: Draft[];
  onApprove: (draft: Draft) => void;
  onReject: (draft: Draft) => void;
  onRefine: (draft: Draft) => void;
  onTap: (draft: Draft) => void;
  onEmpty?: () => void;
  disabled?: boolean;           // true when a sheet (refine/feedback) is open
}

function truncateBody(body: string, maxLen: number = 240): string {
  if (body.length <= maxLen) return body;
  return body.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

function relativeTime(timestamp?: string): string {
  if (!timestamp) return 'now';
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diffSec = Math.floor((now - then) / 1000);
  if (diffSec < 60) return 'now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  const diffWk = Math.floor(diffDay / 7);
  return `${diffWk}w`;
}

/**
 * Platform-native engagement bar.
 * LinkedIn: ThumbsUp + ChatCircle + ShareNetwork
 * X:        ChatCircle + Repeat + Heart + Eye
 */
function EngagementBar({
  platform,
  theme,
  compact = false,
}: {
  platform: string;
  theme: ReturnType<typeof useTheme>['theme'];
  compact?: boolean;
}) {
  const s = compact ? 13 : 14;
  const c = theme.colours.text.tertiary;

  if (platform === 'linkedin') {
    return (
      <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <ThumbsUp size={s} color={c} weight="regular" />
          <Text style={[textStyles.caption, { color: c, fontSize: 12 }]}>Like</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <ChatCircle size={s} color={c} weight="regular" />
          <Text style={[textStyles.caption, { color: c, fontSize: 12 }]}>Comment</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <ShareNetwork size={s} color={c} weight="regular" />
          <Text style={[textStyles.caption, { color: c, fontSize: 12 }]}>Share</Text>
        </View>
      </View>
    );
  }

  // X native bar: Reply | Repost | Like | View
  return (
    <View style={{ flexDirection: 'row', gap: compact ? 14 : 18, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 3 : 4 }}>
        <ChatCircle size={s} color={c} weight="regular" />
        <Text style={[textStyles.caption, { color: c, fontSize: compact ? 11 : 12 }]}>2</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 3 : 4 }}>
        <Repeat size={s} color={c} weight="regular" />
        <Text style={[textStyles.caption, { color: c, fontSize: compact ? 11 : 12 }]}>1</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 3 : 4 }}>
        <Heart size={s} color={c} weight="regular" />
        <Text style={[textStyles.caption, { color: c, fontSize: compact ? 11 : 12 }]}>8</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 3 : 4 }}>
        <Eye size={s} color={c} weight="regular" />
        <Text style={[textStyles.caption, { color: c, fontSize: compact ? 11 : 12 }]}>247</Text>
      </View>
    </View>
  );
}

/**
 * Initials avatar circle — consistent dimensions across both platforms.
 */
function AvatarCircle({
  letter,
  size = 36,
  bg,
  textColor,
}: {
  letter: string;
  size?: number;
  bg: string;
  textColor: string;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text
        style={{
          color: textColor,
          fontFamily: 'Outfit_600SemiBold',
          fontSize: size * 0.44,
        }}>
        {letter.toUpperCase()}
      </Text>
    </View>
  );
}

/**
 * Single swipable card with composed Tap + Pan gestures.
 */
type TriggerExitFn = (direction: 'left' | 'right' | 'up') => void;

function SwipeCard({
  draft,
  stackIndex,
  onApprove,
  onReject,
  onRefine,
  onTap,
  onDismissed,
  registerTrigger,
  disabled,
}: {
  draft: Draft;
  stackIndex: number;
  onApprove: (d: Draft) => void;
  onReject: (d: Draft) => void;
  onRefine: (d: Draft) => void;
  onTap: (d: Draft) => void;
  onDismissed: (id: string) => void;
  registerTrigger: (id: string, fn: TriggerExitFn | null) => void;
  disabled?: boolean;
}) {
  const { theme } = useTheme();
  const name = useAppStore((s) => s.name);
  const handle = useAppStore((s) => s.handle);
  const headline = useAppStore((s) => s.headline);
  const limit = PLATFORM_LIMITS[draft.platform] || 3000;

  // LinkedIn: full name + headline.  X: display name + @handle.
  const firstName = name.split(' ')[0] || name;
  const avatarLetter = (name || 'U').charAt(0).toUpperCase();

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isExiting = useSharedValue(false);
  const entranceProgress = useSharedValue(0);

  // ── Staggered entrance animation ──
  React.useEffect(() => {
    const delay = stackIndex * 80;
    entranceProgress.value = withDelay(
      delay,
      withSpring(1, { mass: 0.7, stiffness: 140, damping: 16 })
    );
  }, []); // only on mount

  const animateExit = useCallback(
    (direction: 'left' | 'right' | 'up') => {
      'worklet';
      // Refine: snap back, don't dismiss — card stays in stack
      if (direction === 'up') {
        translateX.value = withSpring(0, springPhysics.snappy);
        translateY.value = withSpring(0, springPhysics.snappy);
        runOnJS(onRefine)(draft);
        return;
      }

      isExiting.value = true;
      const exitX =
        direction === 'right'
          ? SCREEN_WIDTH * 1.5
          : -SCREEN_WIDTH * 1.5;

      translateX.value = withTiming(exitX, { duration: EXIT_DURATION });
      translateY.value = withTiming(-25, { duration: EXIT_DURATION }, () => {
        runOnJS(onDismissed)(draft.id);
        if (direction === 'left') runOnJS(onReject)(draft);
        else runOnJS(onApprove)(draft);
      });
    },
    [draft, onApprove, onReject, onRefine, onDismissed],
  );

  // Expose imperative exit for button presses
  const triggerExit = useCallback(
    (direction: 'left' | 'right' | 'up') => {
      // Refine: snap back, don't dismiss
      if (direction === 'up') {
        translateX.value = withSpring(0, springPhysics.snappy);
        translateY.value = withSpring(0, springPhysics.snappy);
        onRefine(draft);
        return;
      }

      if (isExiting.value) return;
      isExiting.value = true;
      const exitX =
        direction === 'right'
          ? SCREEN_WIDTH * 1.5
          : -SCREEN_WIDTH * 1.5;

      translateX.value = withTiming(exitX, { duration: EXIT_DURATION });
      translateY.value = withTiming(-25, { duration: EXIT_DURATION }, () => {
        runOnJS(onDismissed)(draft.id);
        if (direction === 'left') runOnJS(onReject)(draft);
        else runOnJS(onApprove)(draft);
      });
    },
    [draft, onApprove, onReject, onRefine, onDismissed],
  );

  // Register this card's trigger with the parent so buttons can call it
  React.useEffect(() => {
    if (stackIndex === 0) {
      registerTrigger(draft.id, triggerExit);
    }
    return () => {
      registerTrigger(draft.id, null);
    };
  }, [stackIndex, triggerExit, draft.id, registerTrigger]);

  const panGesture = Gesture.Pan()
    .enabled(stackIndex === 0 && !disabled)
    .activeOffsetX([-15, 15])
    .activeOffsetY([-15, 15])
    .onUpdate((event) => {
      if (isExiting.value) return;
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd((event) => {
      if (isExiting.value) return;

      const tx = event.translationX;
      const ty = event.translationY;

      if (Math.abs(ty) > VERTICAL_THRESHOLD && ty < 0) {
        animateExit('up');
      } else if (tx > SWIPE_THRESHOLD) {
        animateExit('right');
      } else if (tx < -SWIPE_THRESHOLD) {
        animateExit('left');
      } else {
        translateX.value = withSpring(0, springPhysics.snappy);
        translateY.value = withSpring(0, springPhysics.snappy);
      }
    });

  // Separate tap gesture so taps aren't eaten by pan
  const tapGesture = Gesture.Tap()
    .enabled(stackIndex === 0 && !disabled)
    .onEnd(() => {
      if (!isExiting.value) {
        runOnJS(onTap)(draft);
      }
    });

  // Tap wins over pan for short touches
  const composed = Gesture.Race(panGesture, tapGesture);

  const animatedStyle = useAnimatedStyle(() => {
    const ep = entranceProgress.value; // entrance progress 0→1
    const cascadeScale = 1 - stackIndex * 0.05;
    const cascadeY = stackIndex * 12;

    if (stackIndex > 0) {
      // Cascade cards: slide up, settled into cascade offset. Full opacity
      // so the card background stays solid; dim via an overlay instead.
      const entranceY = interpolate(ep, [0, 1], [50, 0], Extrapolation.CLAMP);
      return {
        transform: [{ scale: cascadeScale }, { translateY: -cascadeY + entranceY }],
        zIndex: MAX_VISIBLE_STACK - stackIndex,
      };
    }

    const rotation = interpolate(
      translateX.value,
      [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
      [-8, 0, 8],
      Extrapolation.CLAMP,
    );

    const entranceY = interpolate(ep, [0, 1], [40, 0], Extrapolation.CLAMP);

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value + entranceY },
        { rotate: `${rotation}deg` },
      ],
      opacity: ep,
      zIndex: 10,
    };
  });

  // Dim the cascade cards without affecting the solid background
  const cascadeOverlayStyle = useAnimatedStyle(() => {
    if (stackIndex === 0) return { opacity: 0 };
    const dim = stackIndex * 0.15;
    return { opacity: dim };
  });

  const overlayStyle = useAnimatedStyle(() => {
    if (stackIndex > 0) return { opacity: 0 };

    const MAX_OVERLAY = 0.35;

    const opacity = interpolate(
      translateX.value,
      [-SCREEN_WIDTH / 3, -SWIPE_THRESHOLD * 0.5, 0, SWIPE_THRESHOLD * 0.5, SCREEN_WIDTH / 3],
      [MAX_OVERLAY, 0, 0, 0, MAX_OVERLAY],
      Extrapolation.CLAMP,
    );

    const opacityUp = interpolate(
      translateY.value,
      [-VERTICAL_THRESHOLD, -VERTICAL_THRESHOLD * 0.5],
      [MAX_OVERLAY, 0],
      Extrapolation.CLAMP,
    );

    const isLeft = translateX.value < -10;
    const isUp = translateY.value < -10;

    return {
      opacity: isUp ? opacityUp : opacity,
      backgroundColor: isUp
        ? theme.colours.swipe.up
        : isLeft
          ? theme.colours.swipe.left
          : theme.colours.swipe.right,
    };
  });

  const leftLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-SCREEN_WIDTH / 3, -SWIPE_THRESHOLD * 0.5],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const rightLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [SWIPE_THRESHOLD * 0.5, SCREEN_WIDTH / 3],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const upLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [-VERTICAL_THRESHOLD, -VERTICAL_THRESHOLD * 0.5],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const isTopCard = stackIndex === 0;

  return (
    <Animated.View style={[styles.cardWrapper, animatedStyle]}>
      <GestureDetector gesture={composed}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: theme.colours.surface.primary,
              borderColor: theme.colours.border.default,
              ...theme.shadows.md,
            },
          ]}>
          {/* ── Minimal chrome header (platform tag + revision) ── */}
          <View style={styles.platformTagRow}>
            <Tag
              label={draft.platform === 'linkedin' ? 'LinkedIn' : 'X'}
              colour={draft.platform === 'linkedin' ? theme.platform.linkedin : theme.platform.x}
              bgColour={draft.platform === 'linkedin' ? theme.platform.linkedinLight : theme.platform.xLight}
            />
            <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginLeft: 'auto' }]}>
              v{draft.revisionCount}
            </Text>
          </View>

          {/* Reply source-post context banner */}
          {draft.draftType === 'reply' && draft.sourcePostAuthor && (
            <View style={[styles.replyBanner, { backgroundColor: theme.colours.background.secondary }]}>
              <AvatarCircle
                letter={(draft.sourcePostAuthor.name || '?').charAt(0).toUpperCase() || '?'}
                size={20}
                bg={theme.colours.border.default}
                textColor={theme.colours.text.secondary}
              />
              <View style={{ flex: 1 }}>
                <Text style={[textStyles.caption, { color: theme.colours.text.primary, fontFamily: 'Outfit_600SemiBold', fontSize: 11 }]}>
                  Replying to {draft.sourcePostAuthor.name || 'Unknown'}
                </Text>
                {draft.sourcePostContent ? (
                  <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, fontSize: 10 }]} numberOfLines={1}>
                    {truncateBody(draft.sourcePostContent, 80)}
                  </Text>
                ) : null}
              </View>
            </View>
          )}

          {/* ── Native platform post card ── */}
          {draft.platform === 'linkedin' ? (
            <>
              {/* LinkedIn post layout */}
              <View style={{ flexDirection: 'row', marginBottom: 10 }}>
                <AvatarCircle
                  letter={avatarLetter}
                  size={44}
                  bg={theme.platform.linkedin}
                  textColor="#FFFFFF"
                />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={[textStyles.caption, { color: theme.colours.text.primary, fontFamily: 'Outfit_600SemiBold', fontSize: 14 }]}>
                    {name}
                  </Text>
                  {headline ? (
                    <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, fontSize: 11 }]}>
                      {headline}
                    </Text>
                  ) : null}
                  <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, fontSize: 11 }]}>
                    {relativeTime(draft.createdAt)} · Edited
                  </Text>
                </View>
              </View>

              {/* Body */}
              <Text
                style={[textStyles.body, { color: theme.colours.text.primary, lineHeight: 20, fontSize: 15, marginBottom: 12 }]}
                numberOfLines={6}>
                {truncateBody(draft.body, 360)}
              </Text>

              {/* LinkedIn engagement bar */}
              <View style={[styles.engagementBar, { borderTopColor: theme.colours.border.default }]}>
                <EngagementBar platform="linkedin" theme={theme} />
              </View>
            </>
          ) : (
            <>
              {/* X/Twitter post layout */}
              <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                <AvatarCircle
                  letter={avatarLetter}
                  size={40}
                  bg="#18181B"
                  textColor={theme.colours.text.inverse}
                />
                <View style={{ marginLeft: 10, flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 }}>
                  <Text style={[textStyles.caption, { color: theme.colours.text.primary, fontFamily: 'Outfit_700Bold', fontSize: 14 }]}>
                    {firstName}
                  </Text>
                  <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, fontSize: 13 }]}>
                    {handle}
                  </Text>
                  <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, fontSize: 13 }]}>
                    · {relativeTime(draft.createdAt)}
                  </Text>
                </View>
              </View>

              {/* Body */}
              <Text
                style={[textStyles.body, { color: theme.colours.text.primary, lineHeight: 22, fontSize: 16, marginBottom: 12 }]}
                numberOfLines={7}>
                {truncateBody(draft.body, limit)}
              </Text>

              {/* X engagement bar */}
              <View style={[styles.engagementBar, { borderTopColor: theme.colours.border.default }]}>
                <EngagementBar platform="x" theme={theme} />
              </View>
            </>
          )}

          {/* Character counter + thread badge footer */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              {draft.mediaUrl ? <ImageSquare size={14} color={theme.colours.text.tertiary} weight="fill" /> : null}
              {draft.threadCount && draft.threadCount > 1 ? (
                <View style={[styles.threadBadge, { borderColor: theme.brand.primary + '40' }]}>
                  <TextIndent size={10} color={theme.brand.primary} weight="fill" />
                  <Text style={[textStyles.caption, { color: theme.brand.primary, fontFamily: 'Outfit_600SemiBold', fontSize: 9 }]}>
                    {draft.threadCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <CharacterCounter current={draft.body.length} max={limit} />
          </View>
        </Animated.View>
      </GestureDetector>

      {/* Swipe direction overlay */}
      {isTopCard && (
        <Animated.View style={[styles.overlay, overlayStyle]} pointerEvents="none">
          <Animated.View style={[styles.overlayLabelWrap, rightLabelStyle]}>
            <Check size={32} color="#fff" weight="fill" />
          </Animated.View>
          <Animated.View style={[styles.overlayLabelWrap, leftLabelStyle]}>
            <X size={32} color="#fff" weight="fill" />
          </Animated.View>
          <Animated.View style={[styles.overlayLabelWrap, upLabelStyle]}>
            <ArrowsClockwise size={32} color="#fff" weight="fill" />
          </Animated.View>
        </Animated.View>
      )}

      {/* Cascade dimming overlay — dims the card beneath but keeps bg solid */}
      {stackIndex > 0 && (
        <Animated.View
          style={[styles.cascadeDimOverlay, cascadeOverlayStyle]}
          pointerEvents="box-none"
        />
      )}
    </Animated.View>
  );
}

export function SwipeStack({
  drafts,
  onApprove,
  onReject,
  onRefine,
  onTap,
  onEmpty,
  disabled = false,
}: SwipeStackProps) {
  const { theme } = useTheme();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const triggerMap = useRef<Map<string, TriggerExitFn>>(new Map());

  const handleDismissed = useCallback((id: string) => {
    try { LayoutAnimation.configureNext(LayoutAnimation.Presets.spring); } catch (_) {}
    setDismissed((prev) => new Set(prev).add(id));
    triggerMap.current.delete(id);
  }, []);

  const registerTrigger = useCallback((id: string, fn: TriggerExitFn | null) => {
    if (fn) {
      triggerMap.current.set(id, fn);
    } else {
      triggerMap.current.delete(id);
    }
  }, []);

  const visibleDrafts = useMemo(
    () => {
      const seen = new Set<string>();
      return drafts
        .filter((d) => d.status === 'new' && !dismissed.has(d.id))
        .filter((d) => {
          if (seen.has(d.id)) return false;
          seen.add(d.id);
          return true;
        })
        .slice(0, MAX_VISIBLE_STACK);
    },
    [drafts, dismissed],
  );

  // Button handlers — trigger exit animation on top card via ref map
  const handleButtonReject = useCallback(() => {
    if (disabled) return;
    const top = visibleDrafts[0];
    if (!top) return;
    const trigger = triggerMap.current.get(top.id);
    if (trigger) trigger('left');
  }, [visibleDrafts]);

  const handleButtonRefine = useCallback(() => {
    if (disabled) return;
    const top = visibleDrafts[0];
    if (!top) return;
    const trigger = triggerMap.current.get(top.id);
    if (trigger) trigger('up');
  }, [visibleDrafts]);

  const handleButtonApprove = useCallback(() => {
    if (disabled) return;
    const top = visibleDrafts[0];
    if (!top) return;
    const trigger = triggerMap.current.get(top.id);
    if (trigger) trigger('right');
  }, [visibleDrafts]);

  if (visibleDrafts.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.colours.background.primary }]}>
        <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>All caught up</Text>
        <Text style={[textStyles.body, { color: theme.colours.text.secondary }]}>
          No more drafts to review. Time to dump more thoughts.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.outerContainer}>
      {/* Card stack */}
      <View style={styles.stackContainer}>
        {visibleDrafts.map((draft, index) => (
          <SwipeCard
            key={draft.id}
            draft={draft}
            stackIndex={index}
            onApprove={onApprove}
            onReject={onReject}
            onRefine={onRefine}
            onTap={onTap}
            onDismissed={handleDismissed}
            registerTrigger={registerTrigger}
            disabled={disabled}
          />
        ))}
      </View>

      {/* Action buttons */}
      <View style={styles.actionRow}>
        <Pressable
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.colours.swipe?.left
                ? `${String(theme.colours.swipe.left)}18`
                : 'rgba(239,68,68,0.09)',
            },
          ]}
          onPress={handleButtonReject}>
          <XCircle
            size={32}
            color={theme.colours.swipe?.left || '#EF4444'}
            weight="fill"
          />
          <Text
            style={[
              textStyles.caption,
              {
                color: theme.colours.swipe?.left || '#EF4444',
                marginTop: 4,
                fontFamily: 'Outfit_600SemiBold',
              },
            ]}>
            Reject
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.colours.swipe?.up
                ? `${String(theme.colours.swipe.up)}18`
                : 'rgba(251,146,60,0.09)',
            },
          ]}
          onPress={handleButtonRefine}>
          <ArrowsClockwise
            size={32}
            color={theme.colours.swipe?.up || '#FB923C'}
            weight="fill"
          />
          <Text
            style={[
              textStyles.caption,
              {
                color: theme.colours.swipe?.up || '#FB923C',
                marginTop: 4,
                fontFamily: 'Outfit_600SemiBold',
              },
            ]}>
            Refine
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.colours.swipe?.right
                ? `${String(theme.colours.swipe.right)}18`
                : 'rgba(34,197,94,0.09)',
            },
          ]}
          onPress={handleButtonApprove}>
          <CheckCircle
            size={32}
            color={theme.colours.swipe?.right || '#22C55E'}
            weight="fill"
          />
          <Text
            style={[
              textStyles.caption,
              {
                color: theme.colours.swipe?.right || '#22C55E',
                marginTop: 4,
                fontFamily: 'Outfit_600SemiBold',
              },
            ]}>
            Approve
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
  },
  stackContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrapper: {
    position: 'absolute',
    width: SCREEN_WIDTH - spacing.lg * 2,
    maxHeight: 440,
  },
  card: {
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    padding: spacing.lg,
    minHeight: 200,
    overflow: 'hidden',
  },
  platformTagRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  engagementBar: {
    paddingTop: 8,
    borderTopWidth: 1,
  },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  threadBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(99,102,241,0.08)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: borderRadius['2xl'],
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayLabelWrap: {
    position: 'absolute',
  },
  cascadeDimOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    borderRadius: borderRadius['2xl'],
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
    gap: spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xl,
    paddingVertical: spacing.lg,
    paddingBottom: spacing.xl,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    height: 72,
    borderRadius: borderRadius.xl,
  },
});
