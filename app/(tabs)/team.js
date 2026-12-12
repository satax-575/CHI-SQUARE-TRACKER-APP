import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FormErrorBanner } from '../../components/FormErrorBanner';
import { LoadingState } from '../../components/LoadingState';
import { colors, radii, spacing } from '../../constants/colors';
import { listTeamOverview } from '../../services/teamService';
import { formatRelativeTime } from '../../src/utils/date';

function TeamMemberCard({ member }) {
  const openCount = Number(member.open_issue_count || 0);
  const openLabel = `${openCount} open ${openCount === 1 ? 'issue' : 'issues'}`;
  const lastUpdateLabel = member.last_update_at
    ? `Updated ${formatRelativeTime(member.last_update_at)}`
    : 'No updates yet';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.name}>{member.full_name}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {member.role === 'admin' ? 'Admin' : 'Member'}
          </Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{openLabel}</Text>
        <Text style={styles.metaText}>{lastUpdateLabel}</Text>
      </View>
    </View>
  );
}

export default function TeamScreen() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listTeamOverview()
        .then((data) => {
          if (!active) return;
          setMembers(data);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err.message || 'Unable to load team overview.');
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }, [])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const data = await listTeamOverview();
      setMembers(data);
    } catch (err) {
      setError(err.message || 'Unable to refresh team overview.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listTeamOverview();
      setMembers(data);
    } catch (err) {
      setError(err.message || 'Unable to load team overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading && members.length === 0) {
    return <LoadingState message="Loading team..." />;
  }

  if (error && members.length === 0) {
    return (
      <ErrorState
        title="Could not load team"
        message={error}
        onRetry={handleRetry}
      />
    );
  }

  return (
    <View style={styles.container}>
      {error && members.length > 0 ? (
        <View style={styles.bannerWrap}>
          <FormErrorBanner message={error} onRetry={handleRefresh} />
        </View>
      ) : null}

      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <TeamMemberCard member={item} />}
        contentContainerStyle={
          members.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListEmptyComponent={
          <EmptyState
            title="No active team members"
            message="Active team members will appear here."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  bannerWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  separator: {
    height: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  roleBadge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metaText: {
    fontSize: 13,
    color: colors.textMuted,
  },
});
