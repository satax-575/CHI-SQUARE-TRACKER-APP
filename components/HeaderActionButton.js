import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radii, spacing } from '../constants/colors';

export function HeaderActionButton({ title, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: {
    backgroundColor: colors.accentPressed,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.onAccent,
  },
});
