import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/colors';

const PRIORITY_STYLE_MAP = {
  low: { label: 'Low', bg: colors.surfaceMuted, text: colors.textMuted },
  medium: { label: 'Medium', bg: colors.warningBg, text: colors.warning },
  high: { label: 'High', bg: colors.dangerBg, text: colors.danger },
};

export function PriorityBadge({ priority }) {
  const config = PRIORITY_STYLE_MAP[priority] || {
    label: priority || 'Medium',
    bg: colors.surfaceMuted,
    text: colors.textMuted,
  };

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.label, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
