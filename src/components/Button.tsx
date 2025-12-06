import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { haptic } from '../libs/haptics';
import { colors, gradients } from '../theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'outline';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  const buttonStyles = [
    styles.button,
    styles[`button_${variant}`],
    styles[`button_${size}`],
    disabled && styles.button_disabled,
    style,
  ];

  const textStyles = [
    styles.text,
    styles[`text_${size}`],
    disabled && styles.text_disabled,
    textStyle,
  ];

  const handlePress = () => {
    haptic.buttonPress();
    onPress();
  };

  const getGradientColors = () => {
    switch (variant) {
      case 'primary':
        return gradients.primary;
      case 'success':
        return [colors.success, '#059669'];
      case 'danger':
        return [colors.error, '#dc2626'];
      case 'secondary':
        return gradients.brown;
      default:
        return gradients.primary;
    }
  };

  if (disabled) {
    return (
      <TouchableOpacity
        style={[buttonStyles, { backgroundColor: colors.neutral[300] }]}
        onPress={handlePress}
        disabled={true}
        activeOpacity={0.7}
      >
        <Text style={textStyles}>{title}</Text>
      </TouchableOpacity>
    );
  }

  // Outline variant
  if (variant === 'outline') {
    return (
      <TouchableOpacity
        style={[
          styles.button,
          styles[`button_${size}`],
          styles.outlineButton,
          style,
        ]}
        onPress={handlePress}
        disabled={disabled || loading}
        activeOpacity={0.7}
      >
        {loading ? (
          <ActivityIndicator color={colors.primary[600]} />
        ) : (
          <Text style={[textStyles, styles.outlineText]}>{title}</Text>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.button, styles[`button_${size}`], style]}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      <LinearGradient
        colors={getGradientColors()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, styles[`button_${size}`]]}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={textStyles}>{title}</Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 0,
  },
  gradient: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  button_small: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  button_medium: {
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  button_large: {
    paddingHorizontal: 28,
    paddingVertical: 18,
  },
  text: {
    color: '#fff',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  text_small: {
    fontSize: 14,
  },
  text_medium: {
    fontSize: 16,
  },
  text_large: {
    fontSize: 18,
  },
  text_disabled: {
    color: colors.neutral[500],
  },
  outlineButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowOpacity: 0.1,
  },
  outlineText: {
    color: '#fff',
    fontWeight: '600',
  },
});
