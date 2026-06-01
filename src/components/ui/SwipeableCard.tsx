import React, { useCallback, useRef } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Trash, PaperPlaneRight, Sparkle } from 'phosphor-react-native';

const SCREEN_W = Dimensions.get('window').width;
const SCREEN_H = Dimensions.get('window').height;
const X_THRESHOLD = SCREEN_W * 0.28;
const Y_THRESHOLD = 100;
const EXIT_DURATION = 280;
const SNAP_DURATION = 220;

interface SwipeableCardProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  bgDelete?: string;
  bgPost?: string;
  bgRefine?: string;
}

/**
 * SwipeableCard with three directional gestures:
 *   ← Left  = Delete  (trash icon)
 *   → Right = Post    (paper plane icon)
 *   ↑ Up    = Refine  (sparkle icon)
 *
 * Pan determines the dominant axis early. Once locked to an axis,
 * only that direction's underlay and exit logic fire.
 */
export function SwipeableCard({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  bgDelete = '#ef4444',
  bgPost = '#22c55e',
  bgRefine = '#8b5cf6',
}: SwipeableCardProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const cardHeight = useSharedValue(-1);
  const isExiting = useSharedValue(false);

  // Tracks which axis the gesture committed to; null = not yet decided
  const axisRef = useRef<'x' | 'y' | null>(null);

  // ── spring-progress helpers ──────────────────────────────────

  const xProgress = useSharedValue(0);
  const yProgress = useSharedValue(0);

  const triggerHaptic = useCallback((type: 'success' | 'medium' | 'light') => {
    if (type === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (type === 'medium') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  // ── finish callbacks ─────────────────────────────────────────

  const finish = useCallback(
    (direction: 'left' | 'right' | 'up') => {
      if (direction === 'left') {
        triggerHaptic('medium');
        onSwipeLeft?.();
      } else if (direction === 'right') {
        triggerHaptic('success');
        onSwipeRight?.();
      } else {
        triggerHaptic('light');
        onSwipeUp?.();
      }
    },
    [onSwipeLeft, onSwipeRight, onSwipeUp, triggerHaptic],
  );

  // ── gesture ──────────────────────────────────────────────────

  const gesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-15, 15])
    .onBegin(() => {
      axisRef.current = null;
    })
    .onUpdate((event) => {
      if (isExiting.value) return;

      // Decide axis on first significant movement
      if (axisRef.current === null) {
        const absX = Math.abs(event.translationX);
        const absY = Math.abs(event.translationY);
        // Require at least 8px of movement before committing
        if (absX > 8 || absY > 8) {
          axisRef.current = absX >= absY ? 'x' : 'y';
        }
      }

      if (axisRef.current === 'x') {
        translateX.value = event.translationX;
        translateY.value = 0;
      } else if (axisRef.current === 'y') {
        // Only allow upward (negative Y)
        translateY.value = Math.min(0, event.translationY);
        translateX.value = 0;
      }
    })
    .onEnd((event) => {
      if (isExiting.value) return;

      const lockedToX = axisRef.current === 'x';
      const lockedToY = axisRef.current === 'y';

      // ── horizontal exit ──
      if (lockedToX) {
        if (event.translationX > X_THRESHOLD) {
          isExiting.value = true;
          translateX.value = withTiming(SCREEN_W, { duration: EXIT_DURATION }, () => {
            runOnJS(finish)('right');
            cardHeight.value = withTiming(0, { duration: 200 });
          });
        } else if (event.translationX < -X_THRESHOLD) {
          isExiting.value = true;
          translateX.value = withTiming(-SCREEN_W, { duration: EXIT_DURATION }, () => {
            runOnJS(finish)('left');
            cardHeight.value = withTiming(0, { duration: 200 });
          });
        } else {
          translateX.value = withTiming(0, { duration: SNAP_DURATION });
        }
      }

      // ── vertical exit (up only) ──
      if (lockedToY) {
        if (Math.abs(event.translationY) > Y_THRESHOLD) {
          isExiting.value = true;
          translateY.value = withTiming(-SCREEN_H * 0.5, { duration: EXIT_DURATION }, () => {
            runOnJS(finish)('up');
            cardHeight.value = withTiming(0, { duration: 200 });
          });
        } else {
          translateY.value = withTiming(0, { duration: SNAP_DURATION });
        }
      }

      // ── no clear axis ──
      if (!lockedToX && !lockedToY) {
        translateX.value = withTiming(0, { duration: SNAP_DURATION });
        translateY.value = withTiming(0, { duration: SNAP_DURATION });
      }
    });

  // ── animated styles ──────────────────────────────────────────

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
    height: cardHeight.value < 0 ? undefined : cardHeight.value,
    overflow: 'hidden' as const,
  }));

  // Left (delete) underlay — visible when swiping left
  const leftStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(translateX.value),
      [0, X_THRESHOLD * 0.5],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  // Right (post) underlay — visible when swiping right
  const rightStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, X_THRESHOLD * 0.5],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  // Up (refine) underlay — visible when swiping up
  const upStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(translateY.value),
      [0, Y_THRESHOLD * 0.5],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  return (
    <View style={styles.container}>
      {/* ─── Background underlays ─── */}
      <View style={StyleSheet.absoluteFill}>
        {/* ← Left = Delete */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.underlay,
            {
              backgroundColor: bgDelete,
              justifyContent: 'center',
              alignItems: 'flex-end',
              paddingRight: 24,
            },
            leftStyle,
          ]}>
          <Trash size={28} color="#fff" weight="fill" />
        </Animated.View>

        {/* → Right = Post */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.underlay,
            {
              backgroundColor: bgPost,
              justifyContent: 'center',
              alignItems: 'flex-start',
              paddingLeft: 24,
            },
            rightStyle,
          ]}>
          <PaperPlaneRight size={28} color="#fff" weight="fill" />
        </Animated.View>

        {/* ↑ Up = Refine */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.underlay,
            {
              backgroundColor: bgRefine,
              justifyContent: 'flex-start',
              alignItems: 'center',
              paddingTop: 16,
            },
            upStyle,
          ]}>
          <Sparkle size={28} color="#fff" weight="fill" />
          <Text style={styles.underlayLabel}>Refine</Text>
        </Animated.View>
      </View>

      {/* ─── Foreground card ─── */}
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.card, cardStyle]}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginBottom: 12,
  },
  card: {
    width: '100%',
    borderRadius: 14,
  },
  underlay: {
    borderRadius: 14,
  },
  underlayLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
