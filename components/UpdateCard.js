import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/colors';
import { formatRelativeTime } from '../src/utils/date';
import { StatusBadge } from './StatusBadge';

export function UpdateCard({ update, canEdit = false, canDelete = false, onEdit, onDelete }) {
  const showActions = canEdit || canDelete;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.authorBlock}>
          <Text style={styles.authorName}>{update.author_name}</Text>
          <Text style={styles.timestamp}>{formatRelativeTime(update.created_at)}</Text>
        </View>
        <StatusBadge status={update.status} />
      </View>

      <Text style={styles.projectName}>{update.project_name}</Text>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Working on</Text>
        <Text style={styles.bodyText}>{update.working_on}</Text>
      </View>

      {update.completed_text ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Completed</Text>
          <Text style={styles.bodyText}>{update.completed_text}</Text>
        </View>
      ) : null}

      {update.blocker_text ? (
        <View style={styles.blockerBox}>
          <Text style={styles.blockerLabel}>Blocker</Text>
          <Text style={styles.blockerText}>{update.blocker_text}</Text>
        </View>
      ) : null}

      {showActions ? (
        <View style={styles.actionsRow}>
          {canEdit ? (
            <Pressable
              accessibilityRole="button"
              onPress={onEdit}
              style={({ pressed }) => [styles.actionButton, pressed && styles.actionPressed]}
            >
              <Text style={styles.editLabel}>Edit</Text>
            </Pressable>
          ) : null}
          {canDelete ? (
            <Pressable
              accessibilityRole="button"
              onPress={onDelete}
              style={({ pressed }) => [styles.actionButton, pressed && styles.actionPressed]}
            >
              <Text style={styles.deleteLabel}>Delete</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  authorBlock: {
    flex: 1,
    gap: 2,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  timestamp: {
    fontSize: 12,
    color: colors.textMuted,
  },
  projectName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  section: {
    gap: 2,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  bodyText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 21,
  },
  blockerBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: '#FECDCA',
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: 2,
  },
  blockerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  blockerText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  actionButton: {
    minHeight: 44,
    minWidth: 64,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  editLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
  deleteLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.danger,
  },
});
