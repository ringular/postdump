import React from 'react';
import {
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useTheme } from '@/theme';
import { spacing, borderRadius, textStyles } from '@/theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  leftIcon,
  rightIcon,
}: ButtonProps) {
  const { theme } = useTheme();

  const variantStyles = React.useMemo(() => {
    const base: ViewStyle = {
      borderRadius: borderRadius.md,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.xs,
    };

    const sizeStyles: Record<ButtonSize, ViewStyle> = {
      sm: { paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
      md: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
      lg: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
    };

    const variantStyleMap: Record<ButtonVariant, ViewStyle> = {
      primary: {
        backgroundColor: theme.brand.primary,
      },
      secondary: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: theme.colours.border.default,
      },
      ghost: {
        backgroundColor: 'transparent',
      },
      danger: {
        backgroundColor: theme.colours.swipe.left,
      },
    };

    return { ...base, ...sizeStyles[size], ...variantStyleMap[variant] };
  }, [theme, variant, size]);

  const textColor = React.useMemo(() => {
    if (variant === 'secondary' || variant === 'ghost') {
      return theme.colours.text.primary;
    }
    if (variant === 'danger') {
      return theme.colours.text.inverse;
    }
    return theme.colours.text.inverse;
  }, [theme, variant]);

  return (
    <TouchableOpacity
      style={[variantStyles, disabled && { opacity: 0.5 }, style]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {leftIcon}
          <Text
            style={[
              textStyles.label,
              { color: textColor },
              textStyle,
            ]}>
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </TouchableOpacity>
  );
}

export default Button;
