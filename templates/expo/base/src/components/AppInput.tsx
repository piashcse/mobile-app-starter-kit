import React, { useState } from 'react';
import {
  TextInput,
  View,
  Text,
  StyleProp,
  ViewStyle,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { makeStyles } from '../theme';
import { typography } from '../theme/typography';
import { borderRadius, spacing } from '../theme/spacing';

interface AppInputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  error?: string;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  style?: StyleProp<ViewStyle>;
  multiline?: boolean;
  numberOfLines?: number;
  editable?: boolean;
  icon?: React.ReactNode;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  error,
  keyboardType = 'default',
  autoCapitalize = 'none',
  style,
  multiline = false,
  numberOfLines = 1,
  editable = true,
  icon,
  showPasswordLabel = '',
  hidePasswordLabel = '',
}) => {
  const styles = useStyles();
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const toggleLabel = isPasswordVisible ? hidePasswordLabel : showPasswordLabel;

  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputFocused,
          error && styles.inputError,
          !editable && styles.inputDisabled,
        ]}
      >
        {icon && (
          <View style={styles.iconContainer} importantForAccessibility="no">
            {icon}
          </View>
        )}
        <TextInput
          style={[styles.input, multiline && styles.multiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={styles.placeholder.color}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          accessibilityLabel={label}
          accessibilityHint={error}
        />
        {secureTextEntry && (
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            style={styles.toggleButton}
            accessibilityRole="button"
            accessibilityState={{ expanded: isPasswordVisible }}
            accessibilityLabel={toggleLabel || undefined}
          >
            <Text style={styles.toggleText}>
              {toggleLabel || (isPasswordVisible ? '🙈' : '👁')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      {error && (
        <Text style={styles.errorText} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
};

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: { marginBottom: spacing.md },
    label: {
      ...typography.label,
      color: colors.textSecondary,
      marginBottom: spacing.xs,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
    },
    inputFocused: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceLight + '20',
    },
    inputError: { borderColor: colors.error },
    inputDisabled: { opacity: 0.6 },
    iconContainer: { marginRight: spacing.sm },
    input: {
      flex: 1,
      ...typography.body,
      color: colors.textPrimary,
      paddingVertical: spacing.md - 2,
      minHeight: 48,
    },
    placeholder: { color: colors.textMuted },
    multiline: { minHeight: 100, textAlignVertical: 'top' },
    toggleButton: {
      paddingLeft: spacing.sm,
      minWidth: 48,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toggleText: {
      ...typography.caption,
      color: colors.primary,
      fontWeight: '600',
    },
    errorText: {
      ...typography.caption,
      color: colors.error,
      marginTop: spacing.xs,
    },
  })
);
