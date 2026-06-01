/**
 * NativePostCard — Premium card with Double-Bezel shell and TactilePress.
 *
 * Phase B upgrades:
 *   - DoubleBezelCard outer shell (machined hardware feel)
 *   - TactilePress on body (spring-scale, not opacity fade)
 *   - Staggered entrance animation via Reanimated
 *   - No pure black shadows — semantic shadow tokens
 *   - No emojis, no Inter, proper Outfit font weights
 */

import React, { useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme, textStyles, spacing, borderRadius, springPhysics, brand } from '@/theme';
import { LinkedInLogo } from '@/components/icons/LinkedInLogo';
import { XLogo } from '@/components/icons/XLogo';
import { DoubleBezelCard } from './DoubleBezelCard';
import { TactilePress } from './TactilePress';
import { formatRelativeTime } from '@/utils/date';

type Platform = 'linkedin' | 'x' | 'reddit' | string;

interface NativePostCardProps {
  authorName: string;
  handle: string;
  avatarColor: string;
  body: string;
  platform: Platform;
  postedAt: string;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  isReplying?: boolean;
  replyingToAuthor?: string;
  onPressBody?: () => void;
  index?: number;            // for stagger entrance
  onDismiss?: () => void;
}

// ─── Stagger config ─────────────────────────────────────────────
const STAGGER_MS = 60;
const ENTER_SPRING = springPhysics.gentle;

export const NativePostCard: React.FC<NativePostCardProps> = ({
  authorName,
  handle,
  avatarColor,
  body,
  platform,
  postedAt,
  headerRight,
  footer,
  isReplying,
  replyingToAuthor,
  onPressBody,
  index = 0,
  onDismiss,
}) => {
  const { theme } = useTheme();
  const isLinkedIn = platform === 'linkedin';
  const isX = platform === 'x' || platform === 'twitter';
  const isReddit = platform === 'reddit';
  const dateText = formatRelativeTime(postedAt);

  // Staggered entrance
  const enterProgress = useSharedValue(0);
  React.useEffect(() => {
    enterProgress.value = withDelay(
      index * STAGGER_MS,
      withSpring(1, ENTER_SPRING)
    );
  }, [index]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: enterProgress.value,
    transform: [{ translateY: (1 - enterProgress.value) * 12 }],
  }));

  return (
    <Animated.View style={[animatedStyle, { marginBottom: spacing.lg }]}>
      <DoubleBezelCard size="md" shadowLevel="sm" AnimatedComponent={false}>
        {/* Reply indicator */}
        {isReplying && replyingToAuthor && (
          <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginBottom: spacing.xs }]}>
            Replying to {replyingToAuthor}
          </Text>
        )}

        {/* Author row */}
        <View style={styles.authorRow}>
          <AvatarInitial name={authorName} color={avatarColor} />
          <View style={styles.nameColumn}>
            <View style={styles.nameRow}>
              <Text style={[textStyles.body, { color: theme.colours.text.primary, fontFamily: theme.typography.family.bodySemi }]} numberOfLines={1}>
                {authorName}
              </Text>
              {isX && <XLogo size={12} color={theme.colours.text.secondary} />}
              {isLinkedIn && <LinkedInLogo size={12} color={theme.platform.linkedin} />}
              {isReddit && (
                <Text style={[textStyles.micro, { color: theme.platform.reddit }]}>reddit</Text>
              )}
            </View>
            <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]} numberOfLines={1}>
              {handle} · {dateText}
            </Text>
          </View>
          {headerRight && <View style={styles.headerRight}>{headerRight}</View>}
        </View>

        {/* Body — TactilePress */}
        {onPressBody ? (
          <TactilePress onPress={onPressBody} style={styles.bodyPress} activeScale={0.985}>
            <Text style={[styles.bodyText, { color: theme.colours.text.primary }]}>
              {body}
            </Text>
          </TactilePress>
        ) : (
          <Text style={[styles.bodyText, { color: theme.colours.text.primary }]}>
            {body}
          </Text>
        )}

        {/* Footer */}
        {footer && <View style={styles.footer}>{footer}</View>}
      </DoubleBezelCard>
    </Animated.View>
  );
};

/* ─── Avatar ─── */
function AvatarInitial({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  const initial = name.charAt(0).toUpperCase();
  const words = name.split(' ');
  const second = words.length > 1 ? words[words.length - 1].charAt(0).toUpperCase() : '';
  return (
    <View
      style={[
        styles.avatar,
        {
          backgroundColor: color,
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}>
      <Text style={[textStyles.labelLg, { color: '#fff', fontFamily: 'Outfit_700Bold', fontSize: size * 0.38 }]}>
        {initial}{second}
      </Text>
    </View>
  );
}

/* ─── Draft Card Variant ─── */
interface NativeDraftCardProps extends Omit<NativePostCardProps, 'handle' | 'postedAt' | 'headerRight'> {
  createdAt: string;
  revisionCount: number;
  status: string;
  riskScore?: number;
  riskFlags?: string[];
  onEdit?: () => void;
  onPost?: () => void;
  onDelete?: () => void;
}

export const NativeDraftCard: React.FC<NativeDraftCardProps> = ({
  authorName,
  avatarColor,
  body,
  platform,
  createdAt,
  revisionCount,
  status,
  riskScore = 0,
  riskFlags = [],
  isReplying,
  replyingToAuthor,
  onEdit,
  onPost,
  onDelete,
  index = 0,
}) => {
  const { theme } = useTheme();
  const dateText = formatRelativeTime(createdAt);
  const isLinkedIn = platform === 'linkedin';
  const isX = platform === 'x' || platform === 'twitter';

  const enterProgress = useSharedValue(0);
  React.useEffect(() => {
    enterProgress.value = withDelay(index * STAGGER_MS, withSpring(1, ENTER_SPRING));
  }, [index]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: enterProgress.value,
    transform: [{ translateY: (1 - enterProgress.value) * 12 }],
  }));

  const handleDelete = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onDelete?.();
  }, [onDelete]);

  const handlePost = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onPost?.();
  }, [onPost]);

  return (
    <Animated.View style={[animatedStyle, { marginBottom: spacing.lg }]}>
      <DoubleBezelCard size="md" shadowLevel="sm">
        {/* Reply indicator */}
        {isReplying && replyingToAuthor && (
          <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginBottom: spacing.xs }]}>
            Replying to {replyingToAuthor}
          </Text>
        )}

        {/* Author row */}
        <View style={styles.authorRow}>
          <AvatarInitial name={authorName} color={avatarColor} />
          <View style={styles.nameColumn}>
            <View style={styles.nameRow}>
              <Text style={[textStyles.body, { color: theme.colours.text.primary, fontFamily: theme.typography.family.bodySemi }]} numberOfLines={1}>
                {authorName}
              </Text>
              {isX && <XLogo size={12} color={theme.colours.text.secondary} />}
              {isLinkedIn && <LinkedInLogo size={12} color={theme.platform.linkedin} />}
            </View>
            <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]} numberOfLines={1}>
              Draft · {dateText} · {revisionCount} revision{revisionCount === 1 ? '' : 's'}
            </Text>
          </View>
          <StatusBadge status={status} />
          {riskScore > 15 && <RiskBadge score={riskScore} flags={riskFlags} />}
        </View>

        {/* Body */}
        <Text style={[styles.bodyText, { color: theme.colours.text.primary }]}>{body}</Text>

        {/* Draft Actions — TactilePress */}
        <View style={styles.draftActions}>
          <TactileAction label="Edit" variant="secondary" onPress={onEdit} />
          <TactileAction label="Post" variant="primary" onPress={handlePost} />
          <TactileAction label="Discard" variant="destructive" onPress={handleDelete} />
        </View>
      </DoubleBezelCard>
    </Animated.View>
  );
};

/* ─── Status Badge ─── */
function StatusBadge({ status }: { status: string }) {
  const { theme } = useTheme();
  let bg = theme.colours.text.tertiary + '18';
  let fg = theme.colours.text.tertiary;
  if (status === 'ready' || status === 'approved' || status === 'posted') {
    bg = theme.colours.text.success + '18';
    fg = theme.colours.text.success;
  } else if (status === 'review' || status === 'new') {
    bg = brand.coral + '18';
    fg = brand.coral;
  } else if (status === 'rejected' || status === 'refining') {
    bg = theme.colours.text.error + '18';
    fg = theme.colours.text.error;
  }
  return (
    <View style={[styles.statusBadge, { backgroundColor: bg }]}>
      <Text style={[textStyles.caption, { color: fg, textTransform: 'capitalize', fontFamily: theme.typography.family.bodySemi }]}>
        {status}
      </Text>
    </View>
  );
}

/* ─── Risk Badge ─── */
function RiskBadge({ score, flags }: { score: number; flags: string[] }) {
  const { theme } = useTheme();
  const level = score > 60 ? 'high' : score > 30 ? 'medium' : 'low';
  const colors = {
    high: { bg: theme.colours.text.error + '18', fg: theme.colours.text.error },
    medium: { bg: theme.colours.text.warning + '18', fg: theme.colours.text.warning },
    low: { bg: theme.colours.text.warning + '12', fg: theme.colours.text.warning },
  };
  const c = colors[level];
  const label = flags.length > 0 ? flags[0].replace(/-/g, ' ') : `${score}`;

  return (
    <View style={[styles.riskBadge, { backgroundColor: c.bg }]}>
      <Text style={[textStyles.caption, { color: c.fg, fontFamily: theme.typography.family.bodySemi, textTransform: 'capitalize' }]}>
        {score > 60 ? '⚠ ' : ''}{label}
      </Text>
    </View>
  );
}

/* ─── Tactile Action Button ─── */
function TactileAction({
  label,
  onPress,
  variant = 'secondary',
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'destructive';
}) {
  const { theme } = useTheme();
  const bgColor =
    variant === 'primary'
      ? brand.coral
      : variant === 'destructive'
        ? theme.colours.text.error + '18'
        : theme.colours.surface.tertiary;
  const textColor =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'destructive'
        ? theme.colours.text.error
        : theme.colours.text.primary;

  return (
    <TactilePress onPress={onPress} activeScale={0.95} hapticType="impact">
      <View style={[styles.actionBtn, { backgroundColor: bgColor }]}>
        <Text style={[textStyles.bodySm, { color: textColor, fontFamily: theme.typography.family.bodySemi }]}>
          {label}
        </Text>
      </View>
    </TactilePress>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  nameColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerRight: {
    marginLeft: spacing.sm,
  },
  bodyPress: {
    marginTop: spacing.xs,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'Outfit_400Regular',
  },
  footer: {
    marginTop: spacing.md,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  riskBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    marginLeft: spacing.xs,
  },
  draftActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    justifyContent: 'flex-start',
  },
  actionBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
});
