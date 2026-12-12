import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/colors';
import { ISSUE_CATEGORIES } from '../constants/status';
import { formatRelativeTime } from '../src/utils/date';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

const CATEGORY_LABELS = Object.fromEntries(
  ISSUE_CATEGORIES.map((item) => [item.value, item.label])
);

export function IssueCard({ issue, onPress }) {
  const categoryLabel = CATEGORY_LABELS[issue.category] || issue.category;

  const content = (
    <>
      <Text style={styles.title}>{issue.title}</Text>

      <View style={styles.badgesRow}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{categoryLabel}</Text>
        </View>
        <PriorityBadge priority={issue.priority} />
        <StatusBadge status={issue.status} />
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{issue.reporter_name}</Text>
        <Text style={styles.metaText}>{formatRelativeTime(issue.created_at)}</Text>
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={styles.card}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  pressed: {
    backgroundColor: colors.surfaceMuted,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 22,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
  },
  categoryBadge: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metaText: {
    fontSize: 13,
    color: colors.textMuted,
  },
});
