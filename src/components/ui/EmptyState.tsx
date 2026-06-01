/**
 * EmptyState — Premium zero-data states.
 *
 * No emojis. Uses Phosphor icons (SVG) for intentional, consistent illustration.
 * Follows design-taste-frontend: "Empty states should feel like part of the app,
 * not an afterthought."
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, textStyles, spacing } from '@/theme';
import { DoubleBezelCard } from './DoubleBezelCard';
import { TactilePress } from './TactilePress';

export interface EmptyStateProps {
  icon?: React.ReactNode;         // Pass a Phosphor icon component
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'default' | 'compact' | 'card';
}

export function EmptyState({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
  variant = 'default',
}: EmptyStateProps) {
  const { theme } = useTheme();

  const content = (
    <>
      {icon && (
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: theme.colours.surface.tertiary,
              borderColor: theme.colours.border.hairline,
            },
          ]}>
          {icon}
        </View>
      )}
      <Text
        style={[
          textStyles.h5,
          {
            color: theme.colours.text.secondary,
            marginTop: spacing.md,
            textAlign: 'center',
          },
        ]}>
        {title}
      </Text>
      {subtitle && (
        <Text
          style={[
            textStyles.bodySm,
            {
              color: theme.colours.text.tertiary,
              textAlign: 'center',
              marginTop: spacing.xs,
              maxWidth: 280,
            },
          ]}>
          {subtitle}
        </Text>
      )}
      {actionLabel && onAction && (
        <View style={{ marginTop: spacing.lg }}>
          <TactilePress onPress={onAction}>
            <View
              style={[
                styles.actionPill,
                {
                  backgroundColor: theme.brand.coral,
                },
              ]}>
              <Text style={[textStyles.label, { color: '#FFFFFF' }]}>
                {actionLabel}
              </Text>
            </View>
          </TactilePress>
        </View>
      )}
    </>
  );

  if (variant === 'card') {
    return (
      <DoubleBezelCard size="md" style={styles.cardWrap} withShadow={false}>
        <View style={styles.container}>{content}</View>
      </DoubleBezelCard>
    );
  }

  return (
    <View
      style={[
        styles.container,
        variant === 'compact' && styles.compact,
      ]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  compact: {
    paddingVertical: spacing.md,
  },
  cardWrap: {
    marginHorizontal: spacing.lg,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  actionPill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 24,
  },
});
