import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { useTheme, spacing } from '@/theme';

interface SliderProps {
  label: string;
  leftLabel: string;
  rightLabel: string;
  value: number; // 0-100
  onValueChange: (value: number) => void;
  style?: ViewStyle;
}

export function Slider({ label, leftLabel, rightLabel, value, onValueChange, style }: SliderProps) {
  const { theme } = useTheme();

  const handlePress = (event: any) => {
    const { locationX } = event.nativeEvent;
    // We need to know the width of the track to compute the percentage.
    // For simplicity, we use a ref-based approach or estimate.
    // Here we’ll use onLayout to measure the track.
  };

  const [trackWidth, setTrackWidth] = React.useState(0);

  const handleTrackPress = (evt: any) => {
    const { locationX } = evt.nativeEvent;
    const pct = Math.max(0, Math.min(100, (locationX / trackWidth) * 100));
    onValueChange(Math.round(pct));
  };

  return (
    <View style={[styles.container, style]}>
      <Text style={[styles.label, { color: theme.colours.text.primary }]}>
        {label}
      </Text>
      <Pressable
        onPress={handleTrackPress}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        style={[
          styles.track,
          { backgroundColor: theme.colours.surface.tertiary },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${value}%`,
              backgroundColor: theme.brand.primary,
            },
          ]}
        />
        <View
          style={[
            styles.thumb,
            {
              left: `${value}%`,
              marginLeft: -10,
              backgroundColor: theme.colours.background.elevated,
              borderColor: theme.brand.primary,
            },
          ]}
        />
      </Pressable>
      <View style={styles.labelsRow}>
        <Text style={[styles.endLabel, { color: theme.colours.text.tertiary }]}>
          {leftLabel}
        </Text>
        <Text style={[styles.endLabel, { color: theme.colours.text.tertiary }]}>
          {rightLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Outfit_500Medium',
    marginBottom: spacing.sm,
  },
  track: {
    height: 8,
    borderRadius: 4,
    justifyContent: 'center',
  },
  fill: {
    height: 8,
    borderRadius: 4,
    position: 'absolute',
    left: 0,
  },
  thumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  endLabel: {
    fontSize: 12,
  },
});
