import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/colors';

const STATUS_STYLE_MAP = {
  in_progress: { label: 'In Progress', bg: colors.infoBg, text: colors.info },
  completed: { label: 'Completed', bg: colors.successBg, text: colors.success },
  blocked: { label: 'Blocked', bg: colors.dangerBg, text: colors.danger },
  open: { label: 'Open', bg: colors.warningBg, text: colors.warning },
  resolved: { label: 'Resolved', bg: colors.successBg, text: colors.success },
};

export function StatusBadge({ status }) {
  const config = STATUS_STYLE_MAP[status] || {
    label: status || 'Unknown',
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
