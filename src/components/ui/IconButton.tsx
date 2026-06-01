import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { useTheme, spacing, borderRadius } from '@/theme';

export interface IconButtonProps {
  icon: string;
  onPress: () => void;
  size?: 'sm' | 'md' | 'lg';
  colour?: string;
  bgColour?: string;
  disabled?: boolean;
}

export function IconButton({ icon, onPress, size = 'md', colour, bgColour, disabled }: IconButtonProps) {
  const { theme } = useTheme();
  const sizeMap = {
    sm: { width: 32, height: 32, fontSize: 14 },
    md: { width: 44, height: 44, fontSize: 18 },
    lg: { width: 56, height: 56, fontSize: 24 },
  };
  const s = sizeMap[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.btn,
        {
          width: s.width,
          height: s.height,
          borderRadius: s.width / 2,
          backgroundColor: bgColour || theme.colours.surface.secondary,
        },
        disabled && { opacity: 0.4 },
      ]}>
      <Text style={{ fontSize: s.fontSize, color: colour || theme.colours.text.primary }}>{icon}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
