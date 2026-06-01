import React from 'react';
import { TextInput, View, Text, StyleSheet, type TextInputProps } from 'react-native';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';

export interface TextAreaProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: any;
  minHeight?: number;
}

export function TextArea({ label, error, containerStyle, style, minHeight = 120, ...rest }: TextAreaProps) {
  const { theme } = useTheme();
  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[textStyles.label, { color: theme.colours.text.secondary, marginBottom: spacing.xs }]}>
          {label}
        </Text>
      )}
      <TextInput
        multiline
        textAlignVertical="top"
        style={[
          styles.input,
          {
            backgroundColor: theme.colours.surface.secondary,
            color: theme.colours.text.primary,
            borderColor: error ? theme.colours.border.error : theme.colours.border.default,
            minHeight,
          },
          style,
        ]}
        placeholderTextColor={theme.colours.text.tertiary}
        {...rest}
      />
      {error && (
        <Text style={[textStyles.caption, { color: theme.colours.text.error, marginTop: spacing.xs }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  input: {
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    borderWidth: 1,
    lineHeight: 22,
  },
});
