/**
 * TactilePress — Spring-physics pressable with built-in haptics.
 *
 * Per design-taste-frontend: "Opacity transitions are amateur.
 * Real products scale elements on press (0.96–0.98) with a spring back."
 */

import React, { useCallback } from 'react';
import { StyleProp, ViewStyle, Pressable, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { springPhysics } from '@/theme';

interface TactilePressProps {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  activeScale?: number;           // 0.96–0.98 recommended
  hapticStyle?: Haptics.ImpactFeedbackStyle;
  hapticType?: 'impact' | 'notification' | 'selection';
  springConfig?: { type?: 'spring'; stiffness?: number; damping?: number; mass?: number };
  hitSlop?: number;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link' | 'none';
}

const AnimatedView = Animated.createAnimatedComponent(View);

export function TactilePress({
  children,
  onPress,
  onLongPress,
  disabled = false,
  style,
  activeScale = 0.97,
  hapticStyle = Haptics.ImpactFeedbackStyle.Light,
  hapticType = 'impact',
  springConfig = springPhysics.snappy,
  hitSlop = 8,
  accessibilityLabel,
  accessibilityRole = 'button',
}: TactilePressProps) {
  const scale = useSharedValue(1);

  const triggerHaptic = useCallback(() => {
    if (disabled) return;
    switch (hapticType) {
      case 'impact':
        Haptics.impactAsync(hapticStyle);
        break;
      case 'notification':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'selection':
        Haptics.selectionAsync();
        break;
    }
  }, [disabled, hapticStyle, hapticType]);

  const animateIn = () => {
    scale.value = withSpring(activeScale, springConfig);
  };

  const animateOut = () => {
    scale.value = withSpring(1, springConfig);
  };

  const handlePress = () => {
    triggerHaptic();
    onPress?.();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={animateIn}
      onPressOut={animateOut}
      onPress={handlePress}
      onLongPress={onLongPress}
      disabled={disabled}
      hitSlop={hitSlop}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled }}
      style={[style]}>
      <AnimatedView style={animatedStyle}>
        {children}
      </AnimatedView>
    </Pressable>
  );
}
