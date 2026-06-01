import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';

export interface SnackbarProps {
  message: string;
  visible: boolean;
  duration?: number;
  onDismiss?: () => void;
  type?: 'success' | 'error' | 'info';
}

export function Snackbar({ message, visible, duration = 2500, onDismiss, type = 'info' }: SnackbarProps) {
  const { theme } = useTheme();
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      const timer = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
          onDismiss?.();
        });
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [visible, duration, onDismiss]);

  const bgMap = {
    success: theme.colours.swipe.right,
    error: theme.colours.swipe.left,
    info: theme.colours.surface.tertiary,
  };

  const textMap = {
    success: theme.colours.text.inverse,
    error: theme.colours.text.inverse,
    info: theme.colours.text.primary,
  };

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, { opacity, backgroundColor: bgMap[type] }]}>
      <Text style={[textStyles.bodySm, { color: textMap[type] }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 100,
    left: spacing.lg,
    right: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    zIndex: 100,
  },
});
